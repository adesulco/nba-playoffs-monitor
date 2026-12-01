/**
 * Playoff 60-Minute Lock Reminder Planner (v0.92.0).
 *
 * Pure function called by `/api/cron/nba-close-game-scan` (0 extra Vercel
 * functions) so every Playoff tentpole in `PLAYOFF_COMPETITION_ORDER` gets:
 *   1. A 60-minute Bracket Lock alert (`<comp>:bracket`, bucket `60m`)
 *   2. A 60-minute Matchday / Series Lock alert (`<comp>:md<N>:<stage>`,
 *      bucket `60m`, grouped per competition window so a 4-match UCL night
 *      sends ONE crisp push instead of 4).
 *
 * Deduplication is enforced by `public.push_log` UNIQUE(channel, game_id, bucket).
 */

import { PLAYOFF_COMPETITIONS, PLAYOFF_COMPETITION_ORDER } from './registry.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';

export const DEFAULT_MIN_LEAD_MIN = 5;
export const DEFAULT_MAX_LEAD_MIN = 65;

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
    due.push({
      kind: 'bracket',
      channel: 'playoff_lock',
      game_id: `${key}:bracket`,
      bucket: '60m',
      competition: key,
      url: `https://www.gibol.co/bagan/${encodeURIComponent(key)}`,
      heading_id: `⏰ ${minsLeft} menit lagi kunci bagan ${labelId}`,
      heading_en: `⏰ ${minsLeft}m until ${labelEn} bracket locks`,
      content_id: `Kunci bagan ${labelId} kamu sebelum babak dimulai — biar poin grup nggak ketinggalan.`,
      content_en: `Lock your ${labelEn} bracket before tip-off so your grup points count.`,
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
      url: `https://www.gibol.co/?c=${encodeURIComponent(grp.league)}`,
      heading_id: `⏰ ${minsLeft} menit lagi kunci laga ${labelId}`,
      heading_en: `⏰ ${minsLeft}m until ${labelEn} match lock`,
      content_id: `${matchDesc}. Jangan lupa kunci tebakan & ★ Jagoan kamu!`,
      content_en: `${matchDescEn}. Lock your picks & ★ Jagoan before kickoff!`,
      lock_at: grp.earliestIso,
    });
  }

  return due;
}
