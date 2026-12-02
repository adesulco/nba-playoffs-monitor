import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import { PLAYOFF_COMPETITION_ORDER } from '../_lib/pickem/registry.js';
import {
  findDuePlayoffLockReminders,
  buildTopiPekanNotifications,
} from '../_lib/pickem/playoff-lock-reminders.js';

/**
 * NBA close-game push scanner — runs every 2 minutes during playoff days
 * via vercel.json crons. Sends a OneSignal push when any live game is in
 * Q4 with <2:00 left AND a margin of ≤5 points.
 *
 * Dedupe strategy:
 *   Each (gameId, bucket) combo is written to push_log with a UNIQUE
 *   constraint. The bucket key is "minute-margin" (e.g. "q4-01:47-3"),
 *   so if the same game stays close for 90 seconds we only fire once.
 *   Buckets roll every ~30s of game clock so a second call-to-action
 *   can fire if the score swings past the margin threshold and back.
 *
 * Rate discipline:
 *   - One cron call every 2 minutes is 30 invocations/hour, well inside
 *     Vercel's Hobby cron budget.
 *   - OneSignal REST limit is 600 notif/min on free tier — we send at
 *     most one per close game per cron tick (≤3 concurrent NBA games
 *     during playoffs), so we're nowhere near that.
 *   - Upstream ESPN is unauthenticated + cached at their edge; each
 *     cron tick is ~1 request.
 *
 * Auth:
 *   Vercel Cron calls add the `authorization: Bearer <CRON_SECRET>` header
 *   automatically per their docs (v2 crons). We reject anything without
 *   the right token so a leaked URL can't abuse the scanner.
 */

const ESPN_SCOREBOARD = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard';
const ONESIGNAL_API = 'https://api.onesignal.com/notifications?c=push';

// Tunables — keep conservative so the notification stays valuable.
const MARGIN_THRESHOLD = 5;     // points
const MINUTES_THRESHOLD = 2;    // minutes remaining in Q4
const MIN_PERIOD = 4;           // only Q4 or OT (ESPN: period >=4)

export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
  // ─── Auth ────────────────────────────────────────────────────────────
  // Vercel crons send the Authorization header automatically.
  const auth = req.headers?.authorization || '';
  const expected = `Bearer ${process.env.CRON_SECRET || ''}`;
  if (!process.env.CRON_SECRET) {
    return res.status(500).json({ error: 'CRON_SECRET env missing' });
  }
  if (auth !== expected) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  // ─── 1. Playoff 60-Minute Lock Reminders (brackets + scheduled matches) ─
  let sb = null;
  const lockReport = { due: 0, sent: 0, skippedDupe: 0, results: [] };
  try {
    sb = getSupabaseAdmin();
    const nowMs = Date.now();
    const windowStartIso = new Date(nowMs + 5 * 60_000).toISOString();
    const windowEndIso = new Date(nowMs + 65 * 60_000).toISOString();

    const { data: upcomingFx } = await sb
      .from('fixtures')
      .select('id, league, stage, matchday, home_team, away_team, kickoff_at, lock_at, status')
      .in('league', PLAYOFF_COMPETITION_ORDER)
      .eq('status', 'scheduled')
      .gte('lock_at', windowStartIso)
      .lte('lock_at', windowEndIso)
      .limit(50);

    const reminders = findDuePlayoffLockReminders({
      nowMs,
      upcomingFixtures: upcomingFx || [],
    });
    lockReport.due = reminders.length;

    for (const rem of reminders) {
      const { error: logErr } = await sb.from('push_log').insert({
        channel: rem.channel,
        game_id: rem.game_id,
        bucket: rem.bucket,
        payload: {
          kind: rem.kind,
          competition: rem.competition,
          lock_at: rem.lock_at,
        },
      });
      if (logErr) {
        if (logErr.code === '23505' || /duplicate key/i.test(logErr.message || '')) {
          lockReport.skippedDupe++;
          lockReport.results.push({ id: rem.game_id, status: 'skipped_dupe' });
          continue;
        }
        lockReport.results.push({ id: rem.game_id, status: 'log_error', err: logErr.message });
        continue;
      }

      const ok = await sendOneSignal({
        headings: { id: rem.heading_id, en: rem.heading_en },
        contents: { id: rem.content_id, en: rem.content_en },
        url: rem.url,
        filterTag: { key: 'playoff_lock', relation: '=', value: 'on' },
        topic: 'playoff-lock',
        ttl: 3600,
      });
      if (ok) lockReport.sent++;
      lockReport.results.push({ id: rem.game_id, status: ok ? 'sent' : 'send_fail' });
    }
  } catch (e) {
    lockReport.error = String(e?.message || e);
  }

  // ─── 1b. Automated Post-Matchday Topi Pekan Winner Notifications ────
  const topiReport = { due: 0, sent: 0, skippedDupe: 0, results: [] };
  try {
    if (!sb) sb = getSupabaseAdmin();
    const since24hIso = new Date(Date.now() - 24 * 3600_000).toISOString();
    const { data: recentFinals } = await sb
      .from('fixtures')
      .select('league')
      .in('league', PLAYOFF_COMPETITION_ORDER)
      .eq('status', 'final')
      .gte('finalized_at', since24hIso)
      .limit(50);

    const activeComps = [...new Set((recentFinals || []).map((f) => f.league).filter(Boolean))];
    if (activeComps.length > 0) {
      const [{ data: activeLeagues }, { data: allFx }] = await Promise.all([
        sb
          .from('leagues')
          .select('id, name, invite_code, competition')
          .in('competition', activeComps)
          .limit(200),
        sb
          .from('fixtures')
          .select('id, league, matchday, status, home_score, away_score')
          .in('league', activeComps)
          .limit(1000),
      ]);

      const leagueIds = (activeLeagues || []).map((l) => l.id);
      if (leagueIds.length > 0) {
        const { data: lmRows } = await sb
          .from('league_members')
          .select('league_id, user_id, status')
          .in('league_id', leagueIds);

        const membersByLeague = new Map();
        const allUserIds = new Set();
        for (const m of lmRows || []) {
          if (m.status !== 'active') continue;
          if (!membersByLeague.has(m.league_id)) membersByLeague.set(m.league_id, []);
          membersByLeague.get(m.league_id).push(m.user_id);
          allUserIds.add(m.user_id);
        }

        if (allUserIds.size > 0) {
          const userIdList = [...allUserIds];
          const [{ data: predRows }, { data: profRows }] = await Promise.all([
            sb
              .from('predictions')
              .select('user_id, fixture_id, league, matchday, picked_home, picked_away, awarded_points, created_at')
              .in('league', activeComps)
              .in('user_id', userIdList)
              .limit(5000),
            sb
              .from('profiles')
              .select('id, nickname')
              .in('id', userIdList),
          ]);

          const fixturesByComp = new Map();
          for (const fx of allFx || []) {
            if (!fixturesByComp.has(fx.league)) fixturesByComp.set(fx.league, []);
            fixturesByComp.get(fx.league).push(fx);
          }
          const predictionsByComp = new Map();
          for (const pr of predRows || []) {
            if (!predictionsByComp.has(pr.league)) predictionsByComp.set(pr.league, []);
            predictionsByComp.get(pr.league).push(pr);
          }
          const nicknameById = new Map((profRows || []).map((p) => [p.id, p.nickname]));

          const capPushes = buildTopiPekanNotifications({
            leagues: activeLeagues || [],
            membersByLeague,
            fixturesByComp,
            predictionsByComp,
            nicknameById,
          });
          topiReport.due = capPushes.length;

          for (const item of capPushes) {
            const { error: logErr } = await sb.from('push_log').insert({
              channel: item.channel,
              game_id: item.game_id,
              bucket: item.bucket,
              payload: {
                competition: item.competition,
                league_id: item.league_id,
                matchday: item.matchday,
                points: item.points,
                winners: item.winner_names,
              },
            });
            if (logErr) {
              if (logErr.code === '23505' || /duplicate key/i.test(logErr.message || '')) {
                topiReport.skippedDupe++;
                topiReport.results.push({ id: item.game_id, status: 'skipped_dupe' });
                continue;
              }
              topiReport.results.push({ id: item.game_id, status: 'log_error', err: logErr.message });
              continue;
            }

            const ok = await sendOneSignal({
              headings: { id: item.heading_id, en: item.heading_en },
              contents: { id: item.content_id, en: item.content_en },
              url: item.url,
              filterTag: { key: 'playoff_lock', relation: '=', value: 'on' },
              topic: 'topi-pekan',
              ttl: 21600,
            });
            if (ok) topiReport.sent++;
            topiReport.results.push({ id: item.game_id, status: ok ? 'sent' : 'send_fail' });
          }
        }
      }
    }
  } catch (e) {
    topiReport.error = String(e?.message || e);
  }

  // ─── 2. Fetch live NBA scoreboard ───────────────────────────────────
  let events = [];
  try {
    // No custom user-agent: ESPN answers 403 to 'gibol.co-cron/1' (that is why
    // the scanner was disabled on 2026-08-13); the football cron sends none.
    const r = await fetch(ESPN_SCOREBOARD, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error(`ESPN ${r.status}`);
    const data = await r.json();
    events = data?.events || [];
  } catch (e) {
    return res.status(200).json({
      espn_error: String(e?.message || e),
      scanned: 0,
      close: 0,
      sent: 0,
      skippedDupe: 0,
      playoffLocks: lockReport,
      topiPekan: topiReport,
    });
  }

  // ─── Filter to in-progress games meeting close-game criteria ────────
  const candidates = events.flatMap((ev) => {
    const c = ev.competitions?.[0];
    const status = c?.status?.type;
    if (!status || status.state !== 'in') return [];
    const period = status.period || 0;
    if (period < MIN_PERIOD) return [];

    const clock = status.displayClock || '';
    const minutes = clock.split(':')[0] ? parseInt(clock.split(':')[0], 10) : 99;
    if (minutes > MINUTES_THRESHOLD) return [];

    const comps = c?.competitors || [];
    const home = comps.find((x) => x.homeAway === 'home');
    const away = comps.find((x) => x.homeAway === 'away');
    if (!home || !away) return [];

    const homeScore = parseInt(home.score || 0, 10);
    const awayScore = parseInt(away.score || 0, 10);
    const margin = Math.abs(homeScore - awayScore);
    if (margin > MARGIN_THRESHOLD) return [];

    return [{
      id: ev.id,
      shortName: ev.shortName, // "LAL @ HOU"
      homeAbbr: home.team?.abbreviation,
      awayAbbr: away.team?.abbreviation,
      homeScore, awayScore, margin,
      clock, period,
    }];
  });

  // Cheap-exit: nothing matches, bail. Most cron ticks end here outside
  // of a live close-game window.
  if (candidates.length === 0) {
    return res.status(200).json({
      scanned: events.length,
      close: 0,
      sent: 0,
      skippedDupe: 0,
      playoffLocks: lockReport,
      topiPekan: topiReport,
    });
  }

  // ─── Supabase dedupe ────────────────────────────────────────────────
  if (!sb) {
    try {
      sb = getSupabaseAdmin();
    } catch (e) {
      return res.status(500).json({ error: 'supabase_init', detail: String(e?.message || e) });
    }
  }

  let sent = 0;
  let skippedDupe = 0;
  const results = [];

  for (const g of candidates) {
    // Bucket roughly every 30s of game clock so a tight back-and-forth
    // game can fire a second push if the margin opens + re-closes.
    const [mm, ss] = g.clock.split(':');
    const halfMinute = parseInt(ss, 10) >= 30 ? '30' : '00';
    const bucket = `q${g.period}-${mm}:${halfMinute}-m${g.margin}`;

    // UNIQUE (game_id, bucket) enforces dedupe. Insert-first, catch the
    // 23505 unique_violation to skip.
    const { error: insertErr } = await sb
      .from('push_log')
      .insert({
        channel: 'nba_close',
        game_id: g.id,
        bucket,
        payload: {
          short: g.shortName,
          home: g.homeAbbr, away: g.awayAbbr,
          homeScore: g.homeScore, awayScore: g.awayScore,
          margin: g.margin, clock: g.clock,
        },
      });

    if (insertErr) {
      // 23505 = unique violation → already notified this bucket
      if (insertErr.code === '23505' || /duplicate key/i.test(insertErr.message || '')) {
        skippedDupe++;
        results.push({ game: g.id, status: 'skipped_dupe', bucket });
        continue;
      }
      results.push({ game: g.id, status: 'log_error', err: insertErr.message });
      continue;
    }

    // ─── Send the push ────────────────────────────────────────────────
    const leader = g.homeScore > g.awayScore ? g.homeAbbr : g.awayAbbr;
    const trail = g.homeScore > g.awayScore ? g.awayAbbr : g.homeAbbr;
    const leaderScore = Math.max(g.homeScore, g.awayScore);
    const trailScore = Math.min(g.homeScore, g.awayScore);

    const heading = `🏀 Close game · Q${g.period} ${g.clock}`;
    const content = `${leader} ${leaderScore} — ${trailScore} ${trail} · margin ${g.margin}`;

    const ok = await sendOneSignal({
      headings: { en: heading, id: heading },
      contents: { en: content, id: content },
      url: `https://www.gibol.co/nba-playoff-2026?game=${g.id}`,
      filterTag: { key: 'nba_close', relation: '=', value: 'on' },
      ttl: 180, // don't deliver anything older than 3 min — the moment is gone
    });

    if (ok) sent++;
    results.push({ game: g.id, status: ok ? 'sent' : 'send_fail', bucket });
  }

  return res.status(200).json({
    scanned: events.length,
    close: candidates.length,
    sent,
    skippedDupe,
    results,
    playoffLocks: lockReport,
  });
}

// ─── OneSignal REST call ──────────────────────────────────────────────
async function sendOneSignal({ headings, contents, url, filterTag, ttl, topic = 'nba-close' }) {
  const appId = process.env.VITE_ONESIGNAL_APP_ID || process.env.ONESIGNAL_APP_ID;
  const apiKey = process.env.ONESIGNAL_REST_API_KEY;
  if (!appId || !apiKey) return false;

  try {
    const r = await fetch(ONESIGNAL_API, {
      method: 'POST',
      headers: {
        // v16 REST keys use the "Key <value>" auth form (per
        // https://documentation.onesignal.com/reference/create-notification).
        // Legacy REST keys work with "Basic <value>"; both formats are
        // accepted by OneSignal's ingestion.
        Authorization: `Key ${apiKey}`,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        app_id: appId,
        headings, contents, url, ttl,
        filters: [
          { field: 'tag', key: filterTag.key, relation: filterTag.relation, value: filterTag.value },
        ],
        web_push_topic: topic,
        chrome_web_image: 'https://www.gibol.co/gibol-logo-512.png',
        chrome_web_icon: 'https://www.gibol.co/gibol-logo-512.png',
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
