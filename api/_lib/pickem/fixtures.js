/**
 * GET /api/pickem?_action=list-fixtures
 *
 * Lists fixtures for a Pick'em competition. Public — no auth required;
 * the fixtures table has an anon-read RLS policy.
 *
 * Query params:
 *   league      required — competition key ('WC2026', 'EPL', …)
 *   season      optional — defaults to all seasons for that league
 *   matchday    optional — int; restricts to one matchday
 *   status      optional — 'scheduled' | 'live' | 'final' (single value)
 *   after_iso   optional — ISO timestamp; only fixtures with kickoff_at >= this
 *   limit       optional — default 200, max 500
 *
 * Response:
 *   { ok: true, fixtures: [...] }
 *
 * Errors map to JSON { error: '...' } with appropriate HTTP status.
 */

import { getSupabaseAdmin } from '../supabaseAdmin.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';
import { syncLiveFixturesForLeague } from './live-autosync.js';

function applyTopologyTeamNames(rows, league) {
  const topology = getTopology(league);
  if (!topology?.teams || !Array.isArray(rows)) return rows || [];
  return rows.map((r) => {
    const hMeta = topology.teams[r.home_team];
    const aMeta = topology.teams[r.away_team];
    if (!hMeta && !aMeta) return r;
    return {
      ...r,
      home: hMeta ? { ...(r.home || {}), tricode: r.home_team, name: hMeta.name, city: hMeta.name, league } : r.home,
      away: aMeta ? { ...(r.away || {}), tricode: r.away_team, name: aMeta.name, city: aMeta.name, league } : r.away,
    };
  });
}

const MAX_LIMIT = 500;
const DEFAULT_LIMIT = 200;

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const league = String(req.query?.league || '').trim();
  if (!league) return res.status(400).json({ error: 'league required' });

  const season = String(req.query?.season || '').trim() || null;
  const matchdayRaw = req.query?.matchday;
  const matchday = matchdayRaw != null && matchdayRaw !== '' ? Number(matchdayRaw) : null;
  if (matchday != null && !Number.isInteger(matchday)) {
    return res.status(400).json({ error: 'matchday must be int' });
  }

  const status = String(req.query?.status || '').trim() || null;
  if (status && !['scheduled', 'live', 'final', 'postponed'].includes(status)) {
    return res.status(400).json({ error: "status must be 'scheduled'|'live'|'final'|'postponed'" });
  }

  const afterIso = String(req.query?.after_iso || '').trim() || null;
  if (afterIso && Number.isNaN(Date.parse(afterIso))) {
    return res.status(400).json({ error: 'after_iso must be ISO timestamp' });
  }

  const limit = Math.min(
    Math.max(parseInt(String(req.query?.limit || ''), 10) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );

  const admin = getSupabaseAdmin();
  // v0.78.0 — embed teams via PostgREST FK shortcut. Each fixture row
  // gets `home` + `away` populated with the joined team row (id, name,
  // slug, abbr, league). Clients can drop the UUID-prefix placeholder
  // ("TBA"/"TXYZ") and render real team names without a follow-up
  // round trip. Falls back gracefully on older clients that ignore
  // the embedded objects.
  // The teams table is keyed by text `tricode` (e.g. 'BRA', 'LAL') —
  // not a uuid `id`. The embed shape returns the team row with its
  // available columns (name + city + conference + league + tricode).
  let q = admin
    .from('fixtures')
    .select(
      'id, league, season, stage, matchday, home_team, away_team, kickoff_at, lock_at, status, home_score, away_score, outcome, finalized_at, home:teams!home_team(tricode, name, city, conference, league, primary_color), away:teams!away_team(tricode, name, city, conference, league, primary_color)',
    )
    .eq('league', league)
    .order('kickoff_at', { ascending: true })
    .limit(limit);

  if (season)        q = q.eq('season', season);
  if (matchday != null) q = q.eq('matchday', matchday);
  if (status)        q = q.eq('status', status);
  if (afterIso)      q = q.gte('kickoff_at', afterIso);

  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });

  let rows = data || [];
  // Self-heal stale in-progress / past-kickoff fixtures lazily (3m per-league cooldown)
  const nowMs = Date.now();
  const hasDueNonFinal = rows.some(
    (r) => r.status !== 'final' && new Date(r.kickoff_at).getTime() <= nowMs - 10 * 60 * 1000
  );
  if (hasDueNonFinal) {
    try {
      const syncRes = await syncLiveFixturesForLeague(admin, league, { force: false });
      if ((syncRes?.updatedLive || 0) + (syncRes?.finalized || 0) > 0) {
        const refreshed = await q;
        if (!refreshed.error && refreshed.data) rows = refreshed.data;
      }
    } catch {
      // Never block read requests on upstream hiccup
    }
  }

  // Edge cache 45s — fixtures change at matchday cadence; clients can re-poll.
  res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=45, stale-while-revalidate=180');
  return res.status(200).json({ ok: true, fixtures: applyTopologyTeamNames(rows, league) });
}
