/**
 * POST /api/pickem?_action=upsert-table-prediction
 *
 * Wave A4 — Locks/updates a signed-in Grup member's `/tools/:leagueSlug`
 * season standings/ladder prediction inside `public.table_predictions` and
 * computes proximity score + `total_distance` (`TDM`) using `scoreTablePrediction`.
 *
 * Dispatched via `api/pickem.js` (0 new Vercel Node functions).
 */
import { getSupabaseAdmin, getUserFromAuthHeader } from '../supabaseAdmin.js';
import { parseBody } from './league-config.js';
import {
  getTablePredictor,
  defaultClubOrder,
  normalizeClubOrder,
  scoreTablePrediction,
} from '../../../src/pickem/tablePredictor.js';
import { readOfficialTopologyState } from './topology-state.js';

export async function resolveTableReferenceOrder(admin, predictor, leagueScoringConfig = null) {
  const fromLeague = leagueScoringConfig?.official_tables?.[predictor.slug];
  if (Array.isArray(fromLeague) && fromLeague.length === predictor.clubs.length) {
    return {
      order: normalizeClubOrder(predictor, fromLeague),
      mode: 'official',
    };
  }
  try {
    const state = await readOfficialTopologyState(admin, `TABLE:${predictor.slug}`);
    const savedOrder = state?.groups?.standings || state?.teamOverrides?.__seedOrder;
    if (Array.isArray(savedOrder) && savedOrder.length === predictor.clubs.length) {
      return {
        order: normalizeClubOrder(predictor, savedOrder),
        mode: 'official',
      };
    }
  } catch {}
  return {
    order: defaultClubOrder(predictor),
    mode: 'live_standings',
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await getUserFromAuthHeader(req.headers.authorization || req.headers.Authorization);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const body = parseBody(req);
  const predictor = getTablePredictor(body?.predictor_slug);
  if (!predictor) {
    return res.status(400).json({ error: 'Unknown predictor_slug' });
  }

  const leagueCode = String(body?.league_code || '').trim();
  const leagueId = String(body?.league_id || '').trim();
  if (!leagueCode && !leagueId) {
    return res.status(400).json({ error: 'league_code or league_id required' });
  }
  if (!Array.isArray(body?.club_order) || body.club_order.length === 0) {
    return res.status(400).json({ error: 'club_order array required' });
  }

  const admin = getSupabaseAdmin();
  let lq = admin
    .from('leagues')
    .select('id, name, invite_code, owner_id, scoring_config');
  lq = leagueCode ? lq.eq('invite_code', leagueCode) : lq.eq('id', leagueId);
  const { data: league } = await lq.maybeSingle();
  if (!league) return res.status(404).json({ error: 'Grup not found' });

  const { data: member } = await admin
    .from('league_members')
    .select('user_id, status')
    .eq('league_id', league.id)
    .eq('user_id', user.id)
    .maybeSingle();

  const isMember = user.id === league.owner_id || (member && member.status === 'active');
  if (!isMember) {
    return res.status(403).json({ error: 'Join this grup before locking a table prediction' });
  }

  const normalizedOrder = normalizeClubOrder(predictor, body.club_order);
  const ref = await resolveTableReferenceOrder(admin, predictor, league.scoring_config);
  const scored = scoreTablePrediction(predictor, normalizedOrder, ref.order);
  const nowIso = new Date().toISOString();

  const { data: saved, error: saveErr } = await admin
    .from('table_predictions')
    .upsert(
      {
        league_id: league.id,
        user_id: user.id,
        predictor_slug: predictor.slug,
        season: predictor.season,
        club_order: normalizedOrder,
        champion_code: normalizedOrder[0],
        awarded_points: scored.total,
        exact_hits: scored.exactHits,
        total_distance: scored.totalDistance,
        locked_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'league_id,user_id,predictor_slug,season' }
    )
    .select('id, league_id, user_id, predictor_slug, season, club_order, champion_code, awarded_points, exact_hits, total_distance, locked_at, updated_at')
    .single();

  if (saveErr) return res.status(500).json({ error: saveErr.message });

  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).json({
    ok: true,
    entry: saved,
    score: scored,
    reference_mode: ref.mode,
    league: {
      id: league.id,
      name: league.name,
      invite_code: league.invite_code,
    },
  });
}
