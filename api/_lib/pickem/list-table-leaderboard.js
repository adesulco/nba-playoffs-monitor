/**
 * GET /api/pickem?_action=list-table-leaderboard&code=<invite_code>&predictor_slug=<slug>
 *
 * Wave A4 — Returns the Grup's `Klasemen Tebakan` standings for any regional
 * `/tools/:leagueSlug` table predictor (`super-league`, `premier-league`,
 * `spl`, `afl`), reusing `scoreTablePrediction` from `src/pickem/tablePredictor.js`.
 *
 * Dispatched via `api/pickem.js` (0 new Vercel Node functions).
 */
import { getSupabaseAdmin } from '../supabaseAdmin.js';
import {
  getTablePredictor,
  defaultPredictorForCompetition,
  normalizeClubOrder,
  scoreTablePrediction,
} from '../../../src/pickem/tablePredictor.js';
import { resolveTableReferenceOrder } from './upsert-table-prediction.js';

/**
 * Pure leaderboard evaluator & ranker for Grup Season Table Contests.
 * Tiebreaker ladder:
 *   1. Proximity `points` DESC
 *   2. `exact_hits` DESC
 *   3. `total_distance` ASC (Superbru TDM — closest overall table)
 *   4. `updated_at` ASC (earliest submission wins ties)
 */
export function rankTablePredictions(predictor, entries = [], referenceOrder = [], nicknameById = new Map()) {
  const clubsByCode = Object.fromEntries((predictor?.clubs || []).map((c) => [c.code, c]));
  const consensusMap = new Map();

  const evaluated = (entries || []).map((row) => {
    const order = normalizeClubOrder(predictor, row.club_order);
    const scored = scoreTablePrediction(predictor, order, referenceOrder);
    const champCode = order[0] || row.champion_code || '';
    const champClub = clubsByCode[champCode] || { code: champCode, name: champCode };

    if (champCode) {
      const prev = consensusMap.get(champCode) || {
        code: champCode,
        name: champClub.name,
        count: 0,
      };
      prev.count += 1;
      consensusMap.set(champCode, prev);
    }

    return {
      user_id: row.user_id,
      display_name: nicknameById.get(row.user_id) || `Pemain ${String(row.user_id || '').slice(0, 4)}`,
      champion_code: champCode,
      champion_name: champClub.name,
      top_four: order.slice(0, Math.min(4, order.length)),
      bottom_code: order[order.length - 1] || null,
      points: scored.total,
      max_possible: scored.maxPossible,
      accuracy_pct: scored.accuracyPct,
      exact_hits: scored.exactHits,
      near_hits: scored.nearHits,
      champion_hit: scored.championHit,
      total_distance: scored.totalDistance,
      locked_at: row.locked_at || row.updated_at || null,
      updated_at: row.updated_at || row.created_at || '',
    };
  });

  evaluated.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.exact_hits !== a.exact_hits) return b.exact_hits - a.exact_hits;
    if (a.total_distance !== b.total_distance) return a.total_distance - b.total_distance;
    return String(a.updated_at).localeCompare(String(b.updated_at));
  });

  const champion_consensus = [...consensusMap.values()].sort((a, b) => b.count - a.count);
  return { rows: evaluated, champion_consensus };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const code = String(req.query?.code || '').trim();
  const id = String(req.query?.id || '').trim();
  if (!code && !id) {
    return res.status(400).json({ error: 'code or id required' });
  }

  const admin = getSupabaseAdmin();
  let lq = admin
    .from('leagues')
    .select('id, name, invite_code, competition, scoring_config');
  lq = code ? lq.eq('invite_code', code) : lq.eq('id', id);
  const { data: league } = await lq.maybeSingle();
  if (!league) return res.status(404).json({ error: 'Grup not found' });

  const requestedSlug = String(req.query?.predictor_slug || '').trim().toLowerCase();
  const predictor =
    getTablePredictor(requestedSlug) ||
    getTablePredictor(defaultPredictorForCompetition(league.competition));

  const [{ data: members }, { data: entries }, ref] = await Promise.all([
    admin
      .from('league_members')
      .select('user_id, status')
      .eq('league_id', league.id),
    admin
      .from('table_predictions')
      .select('user_id, predictor_slug, season, club_order, champion_code, awarded_points, exact_hits, total_distance, locked_at, updated_at, created_at')
      .eq('league_id', league.id)
      .eq('predictor_slug', predictor.slug)
      .eq('season', predictor.season),
    resolveTableReferenceOrder(admin, predictor, league.scoring_config),
  ]);

  const activeIds = new Set(
    (members || [])
      .filter((m) => m.status === 'active')
      .map((m) => m.user_id)
  );
  const validEntries = (entries || []).filter((e) => activeIds.size === 0 || activeIds.has(e.user_id));
  const lookupIds = [...new Set([...activeIds, ...validEntries.map((e) => e.user_id)])];
  const nicknameById = new Map();
  if (lookupIds.length > 0) {
    const { data: profs } = await admin
      .from('profiles')
      .select('id, nickname')
      .in('id', lookupIds);
    for (const p of profs || []) nicknameById.set(p.id, p.nickname);
  }

  const { rows, champion_consensus } = rankTablePredictions(
    predictor,
    validEntries,
    ref.order,
    nicknameById
  );

  const submittedIds = new Set(rows.map((r) => r.user_id));
  const missingCount = [...activeIds].filter((uid) => !submittedIds.has(uid)).length;

  res.setHeader('Cache-Control', 'public, max-age=10, s-maxage=20');
  return res.status(200).json({
    ok: true,
    predictor_slug: predictor.slug,
    season: predictor.season,
    reference_mode: ref.mode,
    reference_champion: ref.order[0] || null,
    member_count: activeIds.size,
    submitted_count: rows.length,
    missing_count: missingCount,
    champion_consensus,
    entries: rows,
  });
}
