/**
 * GET /api/pickem?_action=fixture-consensus&fixture_id=<uuid>
 *
 * Wave 3 (v0.93.0) — Post-lock matchday crowd consensus ("Suara Publik").
 *
 * Strict anti-peek invariant:
 *   - While a fixture is still open (`status === 'scheduled'` and `now < lock_at`),
 *     returns `{ ok: true, locked: false, consensus: null }` so early pickers
 *     never leak their picks before kickoff/lock.
 *   - Once locked, aggregates `public.predictions` outcome percentages (`H`,
 *     optional `D`, `A`), flags outcomes below `underdog_threshold` (`< 25%`
 *     when `total_picks >= 4`) as `is_underdog: true` (`⚡ ×1.5` bonus), and
 *     surfaces the top 3 picked scorelines / margin bands plus star (`★`) rate.
 */

import { getSupabaseAdmin } from '../supabaseAdmin.js';
import { COMPETITIONS } from '../../../src/pickem/competitions.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_UNDERDOG_THRESHOLD = 0.25;
export const MIN_UNDERDOG_SAMPLE = 4;

/**
 * Pure aggregator for unit testing and serverless execution.
 */
export function computeFixtureConsensus(
  predictions = [],
  { allowDraw = true, underdogThreshold = DEFAULT_UNDERDOG_THRESHOLD } = {},
) {
  const keys = allowDraw ? ['H', 'D', 'A'] : ['H', 'A'];
  const allowedSet = new Set(keys);
  const valid = (predictions || []).filter((r) => r && allowedSet.has(r.picked_outcome));
  const total = valid.length;

  if (total === 0) {
    const emptyOutcomes = {};
    for (const k of keys) {
      emptyOutcomes[k] = { count: 0, pct: 0, is_underdog: false };
    }
    return {
      total_picks: 0,
      outcomes: emptyOutcomes,
      star_count: 0,
      star_pct: 0,
      top_scores: [],
    };
  }

  const counts = { H: 0, D: 0, A: 0 };
  let starCount = 0;
  const scoreMap = new Map();

  for (const r of valid) {
    counts[r.picked_outcome] = (counts[r.picked_outcome] || 0) + 1;
    if (r.is_jagoan) starCount += 1;
    if (Number.isInteger(r.picked_home) && Number.isInteger(r.picked_away)) {
      const sk = `${r.picked_home}:${r.picked_away}`;
      const prev = scoreMap.get(sk) || { h: r.picked_home, a: r.picked_away, count: 0 };
      prev.count += 1;
      scoreMap.set(sk, prev);
    }
  }

  const outcomes = {};
  for (const k of keys) {
    const c = counts[k] || 0;
    const share = c / total;
    outcomes[k] = {
      count: c,
      pct: Math.round(share * 100),
      is_underdog: c > 0 && total >= MIN_UNDERDOG_SAMPLE && share < underdogThreshold,
    };
  }

  const topScores = [...scoreMap.values()]
    .sort((x, y) => y.count - x.count || y.h - x.h || y.a - x.a)
    .slice(0, 3)
    .map((item) => ({
      h: item.h,
      a: item.a,
      count: item.count,
      pct: Math.round((item.count / total) * 100),
    }));

  return {
    total_picks: total,
    outcomes,
    star_count: starCount,
    star_pct: Math.round((starCount / total) * 100),
    top_scores: topScores,
  };
}

/**
 * Checks whether a fixture row has passed its lock window.
 */
export function isFixtureLocked(fx, nowMs = Date.now()) {
  if (!fx) return false;
  if (fx.status && fx.status !== 'scheduled') return true;
  const lockIso = fx.lock_at || fx.kickoff_at;
  if (!lockIso) return false;
  const lockMs = Date.parse(lockIso);
  return Number.isFinite(lockMs) && nowMs >= lockMs;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const fixtureId = String(req.query?.fixture_id || req.query?.id || '').trim();
  if (!UUID.test(fixtureId)) {
    return res.status(400).json({ error: 'fixture_id must be a fixture uuid' });
  }

  const admin = getSupabaseAdmin();
  const { data: fx, error: fxErr } = await admin
    .from('fixtures')
    .select('id, league, lock_at, kickoff_at, status')
    .eq('id', fixtureId)
    .maybeSingle();

  if (fxErr) return res.status(500).json({ error: fxErr.message });
  if (!fx) return res.status(404).json({ error: 'fixture not found' });

  if (!isFixtureLocked(fx)) {
    res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=15');
    return res.status(200).json({ ok: true, locked: false, consensus: null });
  }

  const comp = COMPETITIONS[fx.league];
  const allowDraw = !comp || comp.sport === 'football';

  const { data: preds, error: predErr } = await admin
    .from('predictions')
    .select('picked_outcome, picked_home, picked_away, is_jagoan')
    .eq('fixture_id', fixtureId)
    .limit(5000);

  if (predErr) return res.status(500).json({ error: predErr.message });

  const consensus = computeFixtureConsensus(preds || [], { allowDraw });
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=180');
  return res.status(200).json({ ok: true, locked: true, consensus });
}
