/**
 * Automated ESPN Knockout Bracket Sync (v0.92.0).
 *
 * Maps finalized fixtures from `scripts/backfill-fixtures-football.mjs` (UCL
 * two-leg ties + single-match Final) and `scripts/backfill-fixtures-nba.mjs`
 * (NBA Best-of-7 series) directly into official `playoffTopology` node results
 * stored in `ce_league_state`, then triggers `rescoreCompetitionBrackets()` so
 * Full & `Babak Baru` brackets update hands-free on every cron run.
 *
 * Design:
 *   - Pure core `deriveOfficialNodesFromFixtures(competition, fixtures, currentOfficial)`
 *     iterates in topological order so settling R16 immediately unlocks QF
 *     matching, QF unlocks SF, and SF unlocks Final in a single pass.
 *   - Never wipes manual `/ops` results or `teamOverrides`.
 */

import { createClient } from '@supabase/supabase-js';
import { getTopology, resolveNodeTeams } from '../../../src/pickem/playoffTopology.js';
import { readOfficialTopologyState, writeOfficialTopologyState } from './topology-state.js';
import { rescoreCompetitionBrackets } from './ops-playoff.js';
import { aflMarginBand, nrlMarginBand } from './squiggle-afl.js';

function normStage(stage) {
  const s = String(stage || '').trim().toLowerCase();
  if (s === 'f' || s === 'final' || s === 'finals' || s === 'nba_finals' || s === 'gf') return 'final';
  if (s === 'sf' || s === 'semifinal' || s === 'semifinals') return 'sf';
  if (s === 'qf' || s === 'quarterfinal' || s === 'quarterfinals') return 'qf';
  if (s === 'r16' || s === 'round_of_16') return 'r16';
  if (s === 'csf' || s === 'conf_semis') return 'csf';
  if (s === 'cf' || s === 'conf_finals') return 'cf';
  return s;
}

function candidateFixtureStages(topology, nodeStage) {
  const raw = String(nodeStage || '').trim().toLowerCase();
  const hasPrelimStage = Array.isArray(topology?.stages) && topology.stages.some((st) => st.key === 'pf');
  if (hasPrelimStage) {
    // Australian Top-8 Double-Chance Finals (AFL-FINALS-2027, NRL-FINALS-2027):
    //   w1 (QF1/QF2/EF1/EF2) ← R16 / w1
    //   sf (Semi-Finals)     ← QF / sf
    //   pf (Prelim Finals)   ← SF / pf
    //   gf (Grand Final)     ← final / gf
    if (raw === 'w1') return ['r16', 'w1'];
    if (raw === 'sf') return ['qf', 'sf'];
    if (raw === 'pf') return ['sf', 'pf'];
    if (raw === 'gf') return ['final', 'gf'];
  }
  if (raw === 'ff') return ['ff', 'sf', 'qf'];
  if (raw === 'gf') return ['final', 'gf'];
  const n = normStage(raw);
  return [n === 'finals' ? 'final' : n];
}

function settleSingleElimNode(node, matches) {
  if (!matches.length) return null;
  const sorted = [...matches].sort(
    (x, y) => Date.parse(x.kickoff_at || 0) - Date.parse(y.kickoff_at || 0)
  );
  const m = sorted[sorted.length - 1];
  if (!m.outcome || (m.outcome !== 'H' && m.outcome !== 'A')) return null;
  const winner = String(m.outcome === 'H' ? m.home_team : m.away_team).toUpperCase();
  const hs = Number(m.home_score);
  const as = Number(m.away_score);
  const opts = Array.isArray(node.detailOptions) ? node.detailOptions : [];

  let detail = null;
  if (Number.isFinite(hs) && Number.isFinite(as)) {
    if (opts.includes('1-12') && opts.includes('40+')) {
      detail = aflMarginBand(hs, as);
    } else if (opts.includes('1-6') && opts.includes('19+')) {
      detail = nrlMarginBand(hs, as);
    } else if (opts.includes('3-0') && opts.includes('3-2')) {
      const winSets = Math.max(hs, as);
      const loseSets = Math.min(hs, as);
      const cand = [winSets, loseSets].join('-');
      detail = opts.includes(cand) ? cand : null;
    } else if (opts.includes('2-0') && opts.includes('2-1')) {
      const winSets = Math.max(hs, as);
      const loseSets = Math.min(hs, as);
      const cand = [winSets, loseSets].join('-');
      detail = opts.includes(cand) ? cand : null;
    } else {
      detail = hs === as ? 'PEN' : '90m';
    }
  }
  return { winner, detail };
}

function pairKey(a, b) {
  return [String(a || '').trim().toUpperCase(), String(b || '').trim().toUpperCase()].sort().join(':');
}

function settleTwoLegOrSingle(stageKey, legs) {
  if (!legs.length) return null;
  const sorted = [...legs].sort(
    (x, y) => Date.parse(x.kickoff_at || 0) - Date.parse(y.kickoff_at || 0)
  );

  if (stageKey === 'final') {
    const m = sorted[sorted.length - 1];
    if (!m.outcome || (m.outcome !== 'H' && m.outcome !== 'A')) return null;
    const winner = m.outcome === 'H' ? m.home_team : m.away_team;
    const detail = Number(m.home_score) === Number(m.away_score) ? 'PEN' : '90m';
    return { winner: String(winner).toUpperCase(), detail };
  }

  // Two-legged tie requires 2 finalized legs before settling the bracket node
  if (sorted.length < 2) return null;
  const [leg1, leg2] = sorted.slice(-2);
  const goals = new Map();
  const add = (team, n) => {
    const k = String(team || '').toUpperCase();
    goals.set(k, (goals.get(k) || 0) + (Number(n) || 0));
  };
  add(leg1.home_team, leg1.home_score);
  add(leg1.away_team, leg1.away_score);
  add(leg2.home_team, leg2.home_score);
  add(leg2.away_team, leg2.away_score);

  const teams = [...goals.keys()];
  if (teams.length !== 2) return null;
  const [t1, t2] = teams;
  const g1 = goals.get(t1);
  const g2 = goals.get(t2);
  if (g1 > g2) return { winner: t1, detail: '90m' };
  if (g2 > g1) return { winner: t2, detail: '90m' };

  // Aggregate level → backfill-fixtures-football sets leg2.outcome to the advancing side
  if (leg2.outcome === 'H' || leg2.outcome === 'A') {
    const winner = leg2.outcome === 'H' ? leg2.home_team : leg2.away_team;
    return { winner: String(winner).toUpperCase(), detail: 'PEN' };
  }
  return null;
}

function settleBestOfNSeries(games, winsNeeded = 4) {
  if (!games.length) return null;
  const wins = new Map();
  let counted = 0;
  for (const g of games) {
    if (g.outcome !== 'H' && g.outcome !== 'A') continue;
    const w = String(g.outcome === 'H' ? g.home_team : g.away_team).toUpperCase();
    wins.set(w, (wins.get(w) || 0) + 1);
    counted++;
  }
  for (const [team, w] of wins.entries()) {
    if (w >= winsNeeded) {
      return { winner: team, detail: String(counted) };
    }
  }
  return null;
}

/**
 * Pure derivation of official topology node results from finalized fixtures.
 */
export function deriveOfficialNodesFromFixtures(competition, fixtures, currentOfficial = null) {
  const cur = {
    nodes: { ...(currentOfficial?.nodes || {}) },
    groups: { ...(currentOfficial?.groups || {}) },
    teamOverrides: currentOfficial?.teamOverrides || null,
  };
  const topology = getTopology(competition, cur.teamOverrides);
  if (!topology) return { changed: false, nextOfficial: cur, updates: [] };

  const finals = (fixtures || []).filter(
    (f) => f && f.status === 'final' && f.home_team && f.away_team && (f.outcome === 'H' || f.outcome === 'A' || f.outcome === 'D')
  );
  if (!finals.length) return { changed: false, nextOfficial: cur, updates: [] };

  // Index finalized fixtures by `${stage}:${pairKey}`
  const byStagePair = new Map();
  for (const f of finals) {
    const st = normStage(f.stage);
    const pk = pairKey(f.home_team, f.away_team);
    const key = `${st}:${pk}`;
    if (!byStagePair.has(key)) byStagePair.set(key, []);
    byStagePair.get(key).push(f);
  }

  const state = {
    groups: { ...(topology.groups || {}), ...cur.groups },
    nodes: { ...cur.nodes },
  };
  const updates = [];

  for (const node of topology.nodes) {
    const [codeA, codeB] = resolveNodeTeams(topology, state, node.id);
    if (!codeA || !codeB) continue;

    const stageCandidates = candidateFixtureStages(topology, node.stage);
    const pk = pairKey(codeA, codeB);
    const matches = [];
    for (const st of stageCandidates) {
      const found = byStagePair.get(`${st}:${pk}`);
      if (found?.length) matches.push(...found);
    }
    if (!matches.length) continue;

    let settled = null;
    if (topology.shape === 'two-leg-ko') {
      settled = settleTwoLegOrSingle(stageCandidates[0], matches);
    } else if (topology.shape === 'playoff-series') {
      const winsNeeded = node.detailOptions?.includes('7') ? 4 : 3;
      settled = settleBestOfNSeries(matches, winsNeeded);
    } else if (topology.shape === 'single-elim') {
      settled = settleSingleElimNode(node, matches);
    }

    if (!settled) continue;
    const prev = state.nodes[node.id];
    if (!prev || prev.winner !== settled.winner || prev.detail !== settled.detail) {
      state.nodes[node.id] = settled;
      updates.push({ nodeId: node.id, ...settled });
    }
  }

  return {
    changed: updates.length > 0,
    nextOfficial: {
      nodes: state.nodes,
      groups: cur.groups,
      teamOverrides: cur.teamOverrides,
    },
    updates,
  };
}

/**
 * End-to-end sync helper called by backfill scripts after fixture upsert.
 */
export async function syncTopologyFromFixtures({
  supabaseUrl,
  serviceRole,
  competition,
  season,
  fixtures,
  dryRun = false,
}) {
  if (!getTopology(competition)) {
    return { skipped: true, reason: 'no_topology' };
  }
  const admin = createClient(supabaseUrl, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Load all finalized fixtures for this competition (not just current lookback window)
  // so multi-game NBA series and 2-legged UCL ties always see every leg/game!
  const { data: dbFinals } = await admin
    .from('fixtures')
    .select('id, stage, matchday, home_team, away_team, home_score, away_score, outcome, kickoff_at, status')
    .eq('league', competition)
    .eq('status', 'final')
    .limit(500);

  const merged = (dbFinals && dbFinals.length) ? dbFinals : (fixtures || []);
  const current = await readOfficialTopologyState(admin, competition);
  const { changed, nextOfficial, updates } = deriveOfficialNodesFromFixtures(competition, merged, current);

  if (!changed) {
    return { ok: true, changed: false, updates: [], bracketsScored: 0 };
  }
  if (dryRun) {
    return { ok: true, dryRun: true, changed: true, updates, bracketsScored: 0 };
  }

  const saved = await writeOfficialTopologyState(admin, competition, season, nextOfficial);
  if (!saved.ok) return { ok: false, error: saved.error };

  const scoring = await rescoreCompetitionBrackets(admin, competition, nextOfficial);
  return {
    ok: true,
    changed: true,
    updates,
    bracketsScored: scoring.bracketsScored,
  };
}
