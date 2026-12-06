/**
 * GET /api/pickem?_action=grup-matrix&code=<invite_code>[&matchday=<n>]
 *
 * Wave R4 (v3.0.0) — Anti-Peek Post-Lock Grup Pick Matrix.
 *
 * Security Invariant (Non-Negotiable):
 *   - While a fixture is still OPEN (`status === 'scheduled' && lock_at > now`),
 *     other members' `picked_outcome`, `picked_home`, `picked_away`, and
 *     `is_jagoan` are NEVER returned over the wire — only `has_picked: boolean`
 *     is exposed so members can see who already submitted without peeking.
 *   - Once `locked === true` (`status !== 'scheduled' || lock_at <= now`),
 *     full picks + `awarded_points` unlock for side-by-side clubhouse banter.
 */

import { getSupabaseAdmin, getUserFromAuthHeader } from '../supabaseAdmin.js';

export function isFixtureLocked(fixture, nowMs = Date.now()) {
  if (!fixture) return false;
  if (fixture.status && fixture.status !== 'scheduled') return true;
  const ts = fixture.lock_at || fixture.kickoff_at;
  if (!ts) return false;
  const ms = new Date(ts).getTime();
  return Number.isFinite(ms) && ms <= nowMs;
}

/**
 * Pure deterministic matrix builder (unit-tested in `grup-matrix.test.js`).
 */
export function buildGrupPickMatrix({
  fixtures = [],
  predictions = [],
  members = [],
  viewerUserId = null,
  matchday = null,
  nowMs = Date.now(),
}) {
  const matchdays = [
    ...new Set(
      fixtures
        .map((f) => f.matchday)
        .filter((md) => md != null),
    ),
  ].sort((a, b) => Number(a) - Number(b));

  // Default matchday: latest matchday with at least one locked/live/final match, else earliest matchday
  let activeMatchday = matchday != null ? Number(matchday) : null;
  if (activeMatchday == null || !matchdays.includes(activeMatchday)) {
    const lockedMds = fixtures
      .filter((f) => isFixtureLocked(f, nowMs) && f.matchday != null)
      .map((f) => f.matchday);
    activeMatchday = lockedMds.length
      ? Math.max(...lockedMds)
      : matchdays[0] ?? null;
  }

  const roundFixtures = fixtures
    .filter((f) => (activeMatchday == null ? true : Number(f.matchday) === activeMatchday))
    .sort((a, b) => new Date(a.kickoff_at || 0) - new Date(b.kickoff_at || 0));

  const predByCell = new Map();
  for (const p of predictions) {
    if (!p?.user_id || !p?.fixture_id) continue;
    predByCell.set(`${p.user_id}::${p.fixture_id}`, p);
  }

  const matrixFixtures = roundFixtures.map((f) => ({
    id: f.id,
    matchday: f.matchday,
    status: f.status || 'scheduled',
    locked: isFixtureLocked(f, nowMs),
    home_team: f.home_team,
    away_team: f.away_team,
    home_score: f.home_score ?? null,
    away_score: f.away_score ?? null,
    outcome: f.outcome ?? null,
    kickoff_at: f.kickoff_at || null,
    lock_at: f.lock_at || null,
  }));

  const rows = members.map((m) => {
    let roundPoints = 0;
    const cells = {};
    for (const fx of matrixFixtures) {
      const p = predByCell.get(`${m.user_id}::${fx.id}`);
      const canSee = fx.locked || (viewerUserId && viewerUserId === m.user_id);
      if (!p) {
        cells[fx.id] = { has_picked: false, redacted: !canSee };
        continue;
      }
      if (!canSee) {
        // STRICT ANTI-PEEK REDACTION
        cells[fx.id] = {
          has_picked: true,
          redacted: true,
          picked_outcome: null,
          picked_home: null,
          picked_away: null,
          is_jagoan: false,
          awarded_points: null,
        };
      } else {
        const pts = p.awarded_points != null ? Number(p.awarded_points) : null;
        if (pts != null && Number.isFinite(pts)) roundPoints += pts;
        cells[fx.id] = {
          has_picked: true,
          redacted: false,
          picked_outcome: p.picked_outcome || null,
          picked_home: p.picked_home ?? null,
          picked_away: p.picked_away ?? null,
          is_jagoan: Boolean(p.is_jagoan),
          awarded_points: pts,
        };
      }
    }
    return {
      user_id: m.user_id,
      display_name: m.display_name,
      total_points: m.points ?? 0,
      round_points: roundPoints,
      cells,
    };
  });

  rows.sort(
    (a, b) =>
      b.round_points - a.round_points ||
      b.total_points - a.total_points ||
      String(a.display_name || '').localeCompare(String(b.display_name || '')),
  );

  return {
    matchdays,
    active_matchday: activeMatchday,
    fixtures: matrixFixtures,
    rows,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const code = String(req.query?.code || '').trim();
  const reqMatchday = req.query?.matchday != null && req.query?.matchday !== ''
    ? Number(req.query.matchday)
    : null;
  if (!code) {
    return res.status(400).json({ ok: false, error: 'code required' });
  }

  const admin = getSupabaseAdmin();
  const viewer = await getUserFromAuthHeader(req).catch(() => null);

  const { data: league } = await admin
    .from('leagues')
    .select('id, name, invite_code, competition')
    .eq('invite_code', code)
    .maybeSingle();

  if (!league) {
    return res.status(404).json({ ok: false, error: 'Grup not found' });
  }

  const { data: memberRows, error: memErr } = await admin
    .from('league_members')
    .select('user_id, points_cache, status')
    .eq('league_id', league.id);

  if (memErr) {
    return res.status(400).json({ ok: false, error: memErr.message });
  }

  const activeMembers = (memberRows || []).filter(
    (m) => m.status !== 'removed' && m.status !== 'pending',
  );
  const memberIds = activeMembers.map((m) => m.user_id);

  if (!memberIds.length || !league.competition) {
    return res.status(200).json({
      ok: true,
      competition: league.competition,
      matchdays: [],
      active_matchday: null,
      fixtures: [],
      rows: [],
    });
  }

  const [{ data: profiles }, { data: fixtures }, { data: predictions }] = await Promise.all([
    admin.from('profiles').select('id, nickname').in('id', memberIds),
    admin
      .from('fixtures')
      .select('id, matchday, status, home_team, away_team, home_score, away_score, outcome, kickoff_at, lock_at')
      .eq('league', league.competition)
      .limit(500),
    admin
      .from('predictions')
      .select('user_id, fixture_id, matchday, picked_outcome, picked_home, picked_away, is_jagoan, awarded_points')
      .eq('league', league.competition)
      .in('user_id', memberIds)
      .limit(5000),
  ]);

  const nickMap = new Map((profiles || []).map((p) => [p.id, p.nickname]));
  const formattedMembers = activeMembers.map((m, idx) => ({
    user_id: m.user_id,
    display_name: nickMap.get(m.user_id) || `Pemain ${idx + 1}`,
    points: Number(m.points_cache) || 0,
  }));

  const matrix = buildGrupPickMatrix({
    fixtures: fixtures || [],
    predictions: predictions || [],
    members: formattedMembers,
    viewerUserId: viewer?.id || null,
    matchday: reqMatchday,
    nowMs: Date.now(),
  });

  return res.status(200).json({
    ok: true,
    competition: league.competition,
    ...matrix,
  });
}
