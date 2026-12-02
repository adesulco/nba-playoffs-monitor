/**
 * Superbru-style Weekly Round Winner Cap ("Topi Pekan" / Yellow Cap) +
 * Total Distance from Margin ("TDM") Leaderboard Tiebreakers — Wave 2.
 */

export function computeGrupRoundAwards(predictions = [], fixtures = [], memberIds = []) {
  const memberSet = new Set(memberIds || []);
  const byUser = new Map();
  for (const uid of memberSet) {
    byUser.set(uid, {
      round_caps: 0,
      margin_distance_total: 0,
      margin_picks_count: 0,
      margin_distance_avg: null,
    });
  }

  if (!memberSet.size || !Array.isArray(fixtures) || fixtures.length === 0) {
    return { byUser, round_history: [], latest_round_cap: null };
  }

  const fixtureById = new Map();
  const fixturesByMd = new Map();
  for (const fx of fixtures) {
    if (!fx || !fx.id) continue;
    fixtureById.set(fx.id, fx);
    if (fx.matchday != null) {
      const md = Number(fx.matchday);
      if (!fixturesByMd.has(md)) fixturesByMd.set(md, []);
      fixturesByMd.get(md).push(fx);
    }
  }

  const mdStats = new Map();

  for (const pred of predictions || []) {
    if (!pred || !memberSet.has(pred.user_id)) continue;
    const fx = fixtureById.get(pred.fixture_id);
    const md = fx?.matchday != null ? Number(fx.matchday) : pred.matchday != null ? Number(pred.matchday) : null;
    const userEntry = byUser.get(pred.user_id);

    const isFinalWithScores =
      fx &&
      fx.status === 'final' &&
      fx.home_score != null &&
      fx.away_score != null;

    let exactHit = false;
    let pickMarginError = null;

    if (isFinalWithScores && pred.picked_home != null && pred.picked_away != null) {
      const ph = Number(pred.picked_home);
      const pa = Number(pred.picked_away);
      const fh = Number(fx.home_score);
      const fa = Number(fx.away_score);
      if (Number.isFinite(ph) && Number.isFinite(pa) && Number.isFinite(fh) && Number.isFinite(fa)) {
        pickMarginError = Math.abs((ph - pa) - (fh - fa));
        userEntry.margin_distance_total += pickMarginError;
        userEntry.margin_picks_count += 1;
        if (ph === fh && pa === fa) exactHit = true;
      }
    }

    if (md != null) {
      if (!mdStats.has(md)) mdStats.set(md, new Map());
      const uMap = mdStats.get(md);
      if (!uMap.has(pred.user_id)) {
        uMap.set(pred.user_id, {
          points: 0,
          exacts: 0,
          marginSum: 0,
          marginCount: 0,
          earliestTs: Infinity,
        });
      }
      const st = uMap.get(pred.user_id);
      st.points += Number(pred.awarded_points) || 0;
      if (exactHit) st.exacts += 1;
      if (pickMarginError != null) {
        st.marginSum += pickMarginError;
        st.marginCount += 1;
      }
      if (pred.created_at) {
        const ts = Date.parse(pred.created_at);
        if (Number.isFinite(ts) && ts < st.earliestTs) st.earliestTs = ts;
      }
    }
  }

  for (const entry of byUser.values()) {
    if (entry.margin_picks_count > 0) {
      entry.margin_distance_avg = Math.round((entry.margin_distance_total / entry.margin_picks_count) * 100) / 100;
    }
  }

  const completedMatchdays = [...fixturesByMd.entries()]
    .filter(([, list]) => list.length > 0 && list.every((f) => f.status === 'final'))
    .map(([md]) => md)
    .sort((a, b) => a - b);

  const roundHistory = [];
  for (const md of completedMatchdays) {
    const uMap = mdStats.get(md);
    if (!uMap || uMap.size === 0) continue;
    let maxPts = 0;
    for (const st of uMap.values()) {
      if (st.points > maxPts) maxPts = st.points;
    }
    if (maxPts <= 0) continue;

    let contenders = [...uMap.entries()].filter(([, st]) => st.points === maxPts);

    if (contenders.length > 1) {
      const maxExacts = Math.max(...contenders.map(([, st]) => st.exacts));
      contenders = contenders.filter(([, st]) => st.exacts === maxExacts);
    }

    if (contenders.length > 1 && contenders.every(([, st]) => st.marginCount > 0)) {
      const minAvgErr = Math.min(...contenders.map(([, st]) => st.marginSum / st.marginCount));
      contenders = contenders.filter(([, st]) => Math.abs(st.marginSum / st.marginCount - minAvgErr) < 1e-6);
    }

    if (contenders.length > 1 && contenders.some(([, st]) => Number.isFinite(st.earliestTs))) {
      const minTs = Math.min(...contenders.map(([, st]) => st.earliestTs));
      contenders = contenders.filter(([, st]) => st.earliestTs === minTs);
    }

    const winnerIds = contenders.map(([uid]) => uid);
    for (const uid of winnerIds) {
      const entry = byUser.get(uid);
      if (entry) entry.round_caps += 1;
    }
    roundHistory.push({
      matchday: md,
      points: maxPts,
      user_ids: winnerIds,
    });
  }

  const latestRoundCap = roundHistory.length > 0 ? roundHistory[roundHistory.length - 1] : null;
  return {
    byUser,
    round_history: roundHistory,
    latest_round_cap: latestRoundCap,
  };
}

export function compareGrupMembers(a, b) {
  if ((b.points ?? 0) !== (a.points ?? 0)) return (b.points ?? 0) - (a.points ?? 0);
  if ((b.bracket_points ?? 0) !== (a.bracket_points ?? 0)) return (b.bracket_points ?? 0) - (a.bracket_points ?? 0);
  if ((b.exact_count ?? 0) !== (a.exact_count ?? 0)) return (b.exact_count ?? 0) - (a.exact_count ?? 0);
  if ((b.nyaris_count ?? 0) !== (a.nyaris_count ?? 0)) return (b.nyaris_count ?? 0) - (a.nyaris_count ?? 0);
  if ((b.round_caps ?? 0) !== (a.round_caps ?? 0)) return (b.round_caps ?? 0) - (a.round_caps ?? 0);
  const aAvg = a.margin_distance_avg;
  const bAvg = b.margin_distance_avg;
  if (aAvg != null && bAvg != null && aAvg !== bAvg) return aAvg - bAvg;
  return 0;
}
