/**
 * Playoff 60-Minute Lock Reminder & Post-Matchday Topi Pekan Push Planner
 * (v0.92.0 + Wave A5 APAC Regional Retention).
 *
 * Pure functions called by `/api/cron/nba-close-game-scan` (0 extra Vercel
 * functions) so every Playoff tentpole in `PLAYOFF_COMPETITION_ORDER` gets:
 *   1. A 60-minute Bracket Lock alert (`<comp>:bracket`, bucket `60m`) with
 *      exact `WIB · SGT · AEST/AEDT` regional lock clocks.
 *   2. A 60-minute Matchday / Series Lock alert (`<comp>:md<N>:<stage>`,
 *      bucket `60m`) localized in `WIB · SGT · AEST/AEDT`.
 *   3. Automated post-matchday `Topi Pekan` (`🧢` Yellow Cap) winner alerts
 *      per active Grup (`channel: 'topi_pekan'`, `<leagueId>:md<N>`, bucket `awarded`).
 *
 * Deduplication is enforced by `public.push_log` UNIQUE(channel, game_id, bucket).
 */

import { PLAYOFF_COMPETITIONS, PLAYOFF_COMPETITION_ORDER } from './registry.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';
import { formatMatchTime } from '../../../src/lib/timezone.js';
import { computeGrupRoundAwards } from './superbru-awards.js';

export const DEFAULT_MIN_LEAD_MIN = 5;
export const DEFAULT_MAX_LEAD_MIN = 65;

/**
 * Format an exact ISO lock timestamp across Indonesia (`WIB`), Singapore (`SGT`),
 * and Eastern Australia (`AEST` / `AEDT` DST-accurate at `isoDate`).
 */
export function formatRegionalPushClock(isoDate) {
  if (!isoDate) return '';
  const wib = formatMatchTime(isoDate, 'en', 'Asia/Jakarta');
  const sgt = formatMatchTime(isoDate, 'en', 'Asia/Singapore');
  const au = formatMatchTime(isoDate, 'en', 'Australia/Sydney');
  return [wib, sgt, au].filter(Boolean).join(' · ');
}

/**
 * Return all Playoff bracket and match-lock reminders due within
 * `[windowMin, windowMax]` minutes of `nowMs`.
 */
export function findDuePlayoffLockReminders({
  nowMs = Date.now(),
  upcomingFixtures = [],
  windowMin = DEFAULT_MIN_LEAD_MIN,
  windowMax = DEFAULT_MAX_LEAD_MIN,
} = {}) {
  const minMs = windowMin * 60_000;
  const maxMs = windowMax * 60_000;
  const due = [];

  // 1. Bracket lock reminders for every Playoff competition with a topology
  for (const key of PLAYOFF_COMPETITION_ORDER) {
    const comp = PLAYOFF_COMPETITIONS[key];
    if (!comp?.features?.bracket) continue;
    const topo = getTopology(key);
    const lockIso = topo?.lockAt || comp.window?.closesAt;
    if (!lockIso) continue;
    const lockMs = Date.parse(lockIso);
    if (!Number.isFinite(lockMs)) continue;
    const delta = lockMs - nowMs;
    if (delta < minMs || delta > maxMs) continue;

    const minsLeft = Math.max(1, Math.round(delta / 60_000));
    const labelId = comp.labelShort?.id || comp.label?.id || key;
    const labelEn = comp.labelShort?.en || comp.label?.en || key;
    const regionalClock = formatRegionalPushClock(lockIso);
    due.push({
      kind: 'bracket',
      channel: 'playoff_lock',
      game_id: `${key}:bracket`,
      bucket: '60m',
      competition: key,
      regional_clock: regionalClock,
      url: `https://www.gibol.co/bagan/${encodeURIComponent(key)}`,
      heading_id: `⏰ ${minsLeft} menit lagi kunci bagan ${labelId}`,
      heading_en: `⏰ ${minsLeft}m until ${labelEn} bracket locks`,
      content_id: `Kunci bagan ${labelId} kamu (${regionalClock}) sebelum babak dimulai — biar poin grup nggak ketinggalan.`,
      content_en: `Lock your ${labelEn} bracket (${regionalClock}) before tip-off so your grup points count.`,
      lock_at: lockIso,
    });
  }

  // 2. Match / series lock reminders grouped by (league, matchday, stage)
  const playoffSet = new Set(PLAYOFF_COMPETITION_ORDER);
  const grouped = new Map();
  for (const fx of upcomingFixtures || []) {
    if (!fx || !playoffSet.has(fx.league)) continue;
    const lockIso = fx.lock_at || fx.kickoff_at;
    if (!lockIso) continue;
    const lockMs = Date.parse(lockIso);
    if (!Number.isFinite(lockMs)) continue;
    const delta = lockMs - nowMs;
    if (delta < minMs || delta > maxMs) continue;

    const md = fx.matchday ?? 0;
    const stg = String(fx.stage || 'KO').toUpperCase();
    const gKey = `${fx.league}:md${md}:${stg}`;
    const existing = grouped.get(gKey);
    if (!existing) {
      grouped.set(gKey, {
        league: fx.league,
        matchday: md,
        stage: stg,
        earliestMs: lockMs,
        earliestIso: lockIso,
        fixtures: [fx],
      });
    } else {
      existing.fixtures.push(fx);
      if (lockMs < existing.earliestMs) {
        existing.earliestMs = lockMs;
        existing.earliestIso = lockIso;
      }
    }
  }

  for (const [gKey, grp] of grouped.entries()) {
    const comp = PLAYOFF_COMPETITIONS[grp.league];
    const labelId = comp?.labelShort?.id || grp.league;
    const labelEn = comp?.labelShort?.en || grp.league;
    const minsLeft = Math.max(1, Math.round((grp.earliestMs - nowMs) / 60_000));
    const first = grp.fixtures[0];
    const count = grp.fixtures.length;
    const regionalClock = formatRegionalPushClock(grp.earliestIso);
    const matchDesc =
      count === 1
        ? `${first.home_team} vs ${first.away_team}`
        : `${first.home_team} vs ${first.away_team} + ${count - 1} laga lain`;
    const matchDescEn =
      count === 1
        ? `${first.home_team} vs ${first.away_team}`
        : `${first.home_team} vs ${first.away_team} + ${count - 1} more`;

    due.push({
      kind: 'match',
      channel: 'playoff_lock',
      game_id: gKey,
      bucket: '60m',
      competition: grp.league,
      regional_clock: regionalClock,
      url: `https://www.gibol.co/?c=${encodeURIComponent(grp.league)}`,
      heading_id: `⏰ ${minsLeft} menit lagi kunci laga ${labelId}`,
      heading_en: `⏰ ${minsLeft}m until ${labelEn} match lock`,
      content_id: `${matchDesc} (${regionalClock}). Jangan lupa kunci tebakan & ★ Jagoan kamu!`,
      content_en: `${matchDescEn} (${regionalClock}). Lock your picks & ★ Jagoan before kickoff!`,
      lock_at: grp.earliestIso,
    });
  }

  return due;
}

/**
 * Pure planner for automated post-matchday `Topi Pekan` (`🧢`) winner pushes.
 * Evaluates completed matchdays per Grup and produces deduplicated push payloads.
 */
export function buildTopiPekanNotifications({
  leagues = [],
  membersByLeague = new Map(),
  fixturesByComp = new Map(),
  predictionsByComp = new Map(),
  nicknameById = new Map(),
} = {}) {
  const out = [];
  for (const league of leagues || []) {
    if (!league?.id || !league?.competition || !league?.invite_code) continue;
    const memberIds = membersByLeague.get(league.id) || [];
    if (memberIds.length < 2) continue;
    const fixtures = fixturesByComp.get(league.competition) || [];
    const predictions = predictionsByComp.get(league.competition) || [];
    if (!fixtures.length || !predictions.length) continue;

    const awards = computeGrupRoundAwards(predictions, fixtures, memberIds);
    const cap = awards.latest_round_cap;
    if (!cap || !Array.isArray(cap.user_ids) || cap.user_ids.length === 0) continue;

    const winnerNames = cap.user_ids.map(
      (uid) => nicknameById.get(uid) || `Pemain ${String(uid).slice(0, 4)}`
    );
    const winnerText = winnerNames.join(' & ');
    out.push({
      kind: 'topi_pekan',
      channel: 'topi_pekan',
      game_id: `${league.id}:md${cap.matchday}`,
      bucket: 'awarded',
      competition: league.competition,
      league_id: league.id,
      matchday: cap.matchday,
      points: cap.points,
      winner_names: winnerNames,
      url: `https://www.gibol.co/grup/${encodeURIComponent(league.invite_code)}`,
      heading_id: `🧢 Topi Pekan ${cap.matchday} · ${league.name}`,
      heading_en: `🧢 Round ${cap.matchday} Yellow Cap · ${league.name}`,
      content_id: `${winnerText} meraih Topi Pekan (${cap.points} poin)! Cek klasemen & bagikan rekap grup kamu.`,
      content_en: `${winnerText} won the Round ${cap.matchday} Yellow Cap (${cap.points} pts)! Check your grup standings.`,
    });
  }
  return out;
}
