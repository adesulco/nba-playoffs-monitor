/**
 * api/_lib/pickem/live-autosync.js — Self-Healing Live Score & Settlement Engine.
 *
 * Costs 0 extra Vercel serverless function slots (dispatched via `api/pickem.js`
 * `?_action=sync-live` and invoked lazily with a 3-minute per-league cooldown
 * by `list-fixtures` whenever past-kickoff non-final fixtures exist).
 *
 * Guarantees:
 *   1. In-progress matches in `public.fixtures` reflect real ESPN scores (`status = 'live'`).
 *   2. Finished matches flip to `status = 'final'` and run `pickem_score_fixture`
 *      within minutes of the final whistle — eliminating multi-hour cron gaps.
 */

import { getSupabaseAdmin } from '../supabaseAdmin.js';
import { isAdminRequest } from '../adminToken.js';
import { COMPETITIONS } from '../../../src/pickem/competitions.js';

const COOLDOWN_MS = 3 * 60 * 1000;
const lastSyncByLeague = new Map();

const NBA_OVERRIDES = {
  SA: 'SAS',
  NY: 'NYK',
  NO: 'NOP',
  GS: 'GSW',
  WSH: 'WAS',
  UTAH: 'UTA',
};

function yyyymmdd(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function buildEspnScoreboardUrl(comp, fromMs, toMs) {
  const feed = comp?.feed;
  if (!feed || feed.provider !== 'espn' || !feed.code) return null;
  const dates = `${yyyymmdd(fromMs)}-${yyyymmdd(toMs)}`;
  if (comp.sportKey === 'basket' || comp.sport === 'nba') {
    return `https://site.api.espn.com/apis/site/v2/sports/basketball/${feed.code}/scoreboard?dates=${dates}&limit=200`;
  }
  if (comp.sportKey === 'bola' || comp.sport === 'football' || comp.sport === 'fifa_wc') {
    return `https://site.api.espn.com/apis/site/v2/sports/soccer/${feed.code}/scoreboard?dates=${dates}&limit=200`;
  }
  return null;
}

function mapTricode(rawAbbr, comp) {
  const up = String(rawAbbr || '').trim().toUpperCase();
  const overrides = {
    ...(comp.sportKey === 'basket' ? NBA_OVERRIDES : {}),
    ...(comp?.feed?.tricodeOverrides || {}),
  };
  return overrides[up] || up;
}

function computeOutcome(homeComp, awayComp, homeScore, awayScore, isKnockout) {
  if (homeScore > awayScore) return 'H';
  if (awayScore > homeScore) return 'A';
  if (!isKnockout) return 'D';
  // Knockout tiebreaker: check ESPN winner flag or shootoutScore
  if (homeComp?.winner === true) return 'H';
  if (awayComp?.winner === true) return 'A';
  const hPen = Number(homeComp?.shootoutScore ?? 0);
  const aPen = Number(awayComp?.shootoutScore ?? 0);
  if (hPen > aPen) return 'H';
  if (aPen > hPen) return 'A';
  return 'D';
}

export async function syncLiveFixturesForLeague(admin, leagueKey, { force = false } = {}) {
  const comp = COMPETITIONS[leagueKey];
  if (!comp || comp.feed?.provider !== 'espn') {
    return { league: leagueKey, skipped: 'non_espn_or_unknown' };
  }

  const nowMs = Date.now();
  const prev = lastSyncByLeague.get(leagueKey) || 0;
  if (!force && nowMs - prev < COOLDOWN_MS) {
    return { league: leagueKey, skipped: 'cooldown' };
  }
  lastSyncByLeague.set(leagueKey, nowMs);

  const lookbackIso = new Date(nowMs - 4 * 86_400_000).toISOString();
  const lookaheadIso = new Date(nowMs + 12 * 3_600_000).toISOString();

  const { data: candidates, error: qErr } = await admin
    .from('fixtures')
    .select('id, stage, home_team, away_team, kickoff_at, status, home_score, away_score')
    .eq('league', leagueKey)
    .neq('status', 'final')
    .gte('kickoff_at', lookbackIso)
    .lte('kickoff_at', lookaheadIso)
    .limit(120);

  if (qErr) return { league: leagueKey, error: qErr.message };
  if (!candidates || candidates.length === 0) {
    return { league: leagueKey, checked: 0, updatedLive: 0, finalized: 0 };
  }

  const url = buildEspnScoreboardUrl(comp, nowMs - 4 * 86_400_000, nowMs + 86_400_000);
  if (!url) return { league: leagueKey, skipped: 'unsupported_sport' };

  const resp = await fetch(url, { headers: { accept: 'application/json' } });
  if (!resp.ok) return { league: leagueKey, error: `espn_http_${resp.status}` };
  const payload = await resp.json();
  const events = Array.isArray(payload?.events) ? payload.events : [];

  const espnParsed = [];
  for (const ev of events) {
    const c0 = ev?.competitions?.[0];
    const competitors = Array.isArray(c0?.competitors) ? c0.competitors : [];
    const h = competitors.find((x) => x.homeAway === 'home') || competitors[0];
    const a = competitors.find((x) => x.homeAway === 'away') || competitors[1];
    if (!h || !a) continue;
    const koMs = new Date(c0?.date || ev?.date || 0).getTime();
    if (!Number.isFinite(koMs)) continue;

    const state = ev?.status?.type?.state || c0?.status?.type?.state || 'pre';
    if (state !== 'in' && state !== 'post') continue;

    const hScore = Number.parseInt(String(h.score ?? ''), 10);
    const aScore = Number.parseInt(String(a.score ?? ''), 10);
    if (!Number.isFinite(hScore) || !Number.isFinite(aScore)) continue;

    espnParsed.push({
      homeCode: mapTricode(h.team?.abbreviation, comp),
      awayCode: mapTricode(a.team?.abbreviation, comp),
      koMs,
      state,
      hScore,
      aScore,
      homeComp: h,
      awayComp: a,
    });
  }

  let updatedLive = 0;
  let finalized = 0;
  const isTournament = comp.structure !== 'league';

  for (const row of candidates) {
    const rowKoMs = new Date(row.kickoff_at).getTime();
    const match = espnParsed.find(
      (e) =>
        e.homeCode === row.home_team &&
        e.awayCode === row.away_team &&
        Math.abs(e.koMs - rowKoMs) <= 36 * 3_600_000
    );
    if (!match) continue;

    if (match.state === 'in') {
      if (row.status !== 'live' || row.home_score !== match.hScore || row.away_score !== match.aScore) {
        const { error: upErr } = await admin
          .from('fixtures')
          .update({
            status: 'live',
            home_score: match.hScore,
            away_score: match.aScore,
            updated_at: new Date().toISOString(),
          })
          .eq('id', row.id);
        if (!upErr) updatedLive++;
      }
    } else if (match.state === 'post') {
      const isKoStage = isTournament && row.stage && row.stage !== 'group' && row.stage !== 'regular';
      const outcome = computeOutcome(match.homeComp, match.awayComp, match.hScore, match.aScore, isKoStage);
      const { error: finErr } = await admin
        .from('fixtures')
        .update({
          status: 'final',
          home_score: match.hScore,
          away_score: match.aScore,
          outcome,
          finalized_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);
      if (!finErr) {
        finalized++;
        // Settle player predictions immediately (idempotent RPC)
        await admin.rpc('pickem_score_fixture', { p_fixture_id: row.id }).catch(() => {});
      }
    }
  }

  return {
    league: leagueKey,
    checked: candidates.length,
    updatedLive,
    finalized,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const isAdmin = isAdminRequest(req);
  const requestedLeague = String(req.query?.competition || req.body?.competition || '').trim();
  const force = isAdmin && (req.query?.force === '1' || req.body?.force === true || req.method === 'POST');

  const admin = getSupabaseAdmin();
  const targetLeagues = requestedLeague
    ? [requestedLeague]
    : Object.keys(COMPETITIONS).filter(
        (k) => COMPETITIONS[k].feed?.provider === 'espn' && COMPETITIONS[k].feed?.status === 'live'
      );

  const results = [];
  for (const lk of targetLeagues) {
    try {
      const r = await syncLiveFixturesForLeague(admin, lk, { force });
      results.push(r);
    } catch (err) {
      results.push({ league: lk, error: String(err?.message || err) });
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ok: true,
    syncedAt: new Date().toISOString(),
    results,
  });
}
