import { describe, it, expect } from 'vitest';
import {
  TOPOLOGIES,
  TOPOLOGY_SHAPES,
  BRACKET_SCORING_MODES,
  getTopology,
  createEmptyTopologyState,
  resolveNodeTeams,
  applyTopologyPick,
  promoteGroupTeam,
  randomizeTopologyState,
  summarizeTopologyState,
  scoreTopologyPicks,
  computeMaxAlivePoints,
  encodeTopologyToSlots,
  decodeSlotsToTopology,
  encodeSimQuery,
  decodeSimQuery,
} from './playoffTopology.js';

describe('playoffTopology — 5-shape DAG engine + Wave 1 Forgiving Round & Reseeding', () => {
  it('covers all 5 canonical playoff shapes with unique (slotType, slotIndex) mappings', () => {
    expect(BRACKET_SCORING_MODES).toEqual(['forgiving_round', 'strict_slot']);
    const shapesPresent = new Set(Object.values(TOPOLOGIES).map((t) => t.shape));
    for (const s of TOPOLOGY_SHAPES) {
      expect(shapesPresent.has(s), `missing shape ${s}`).toBe(true);
    }

    for (const topo of Object.values(TOPOLOGIES)) {
      const seenSlots = new Set();
      for (const n of topo.nodes) {
        const key = `${n.slotType}:${n.slotIndex}`;
        expect(seenSlots.has(key), `${topo.key} duplicate slot ${key}`).toBe(false);
        seenSlots.add(key);
      }
      expect(topo.nodes.some((n) => n.isFinal), `${topo.key} has final`).toBe(true);
    }
  });

  it('double-elim (M8-KO-2027) propagates winners to Upper and losers to Lower Bracket, and prunes cleanly on flip', () => {
    const topo = getTopology('M8-KO-2027');
    let state = createEmptyTopologyState(topo);

    state = applyTopologyPick(topo, state, 'ub_qf1', 'BTR', '3-1');
    state = applyTopologyPick(topo, state, 'ub_qf2', 'TLP', '3-2');

    expect(resolveNodeTeams(topo, state, 'ub_sf1')).toEqual(['BTR', 'TLP']);
    expect(resolveNodeTeams(topo, state, 'lb_r1_1')).toEqual(['TSP', 'ONI']);

    state = applyTopologyPick(topo, state, 'ub_sf1', 'BTR', '3-0');
    state = applyTopologyPick(topo, state, 'lb_r1_1', 'ONI', '3-1');
    expect(resolveNodeTeams(topo, state, 'lb_qf1')[1]).toBe('ONI');

    state = applyTopologyPick(topo, state, 'ub_qf1', 'TSP', '3-2');
    expect(state.nodes.ub_sf1).toBeUndefined();
    expect(resolveNodeTeams(topo, state, 'lb_r1_1')).toEqual(['BTR', 'ONI']);
    expect(state.nodes.lb_r1_1?.winner).toBe('ONI');
  });

  it('group-plus-ko (AFC-ASIAN-CUP-2027) routes Group F top 2 into QF and prunes on rank swap', () => {
    const topo = getTopology('AFC-ASIAN-CUP-2027');
    let state = createEmptyTopologyState(topo);

    state = promoteGroupTeam(topo, state, 'F', 'IDN', 1);
    expect(state.groups.F[0]).toBe('IDN');
    expect(resolveNodeTeams(topo, state, 'qf1')[0]).toBe('IDN');

    state = applyTopologyPick(topo, state, 'qf1', 'IDN', '90m');
    expect(state.nodes.qf1.winner).toBe('IDN');

    state = promoteGroupTeam(topo, state, 'F', 'IDN', 3);
    expect(state.nodes.qf1).toBeUndefined();
  });

  it('round-trips through DB slots and URL query string losslessly', () => {
    let i = 0;
    const seq = [0.2, 0.8, 0.3, 0.7, 0.1, 0.9, 0.4, 0.6];
    const rng = () => seq[i++ % seq.length];

    for (const key of ['M8-KO-2027', 'UCL-KO-2026-27', 'NBA-Playoffs-2027', 'SUDIRMAN-2027', 'ID-Masters-2027']) {
      const topo = getTopology(key);
      const full = randomizeTopologyState(topo, rng);
      const summary = summarizeTopologyState(topo, full, 'full');
      expect(summary.complete).toBe(true);
      expect(summary.champion).toBeTruthy();

      const slots = encodeTopologyToSlots(topo, full);
      const fromSlots = decodeSlotsToTopology(topo, slots);
      expect(fromSlots).toEqual(full);

      const q = encodeSimQuery(topo, full);
      const fromQuery = decodeSimQuery(topo, q);
      expect(fromQuery).toEqual(full);
    }
  });

  it('scores full and Babak Baru (0.75x) brackets accurately including exact series detail bonus', () => {
    const topo = getTopology('NBA-Playoffs-2027');
    let state = createEmptyTopologyState(topo);
    state = applyTopologyPick(topo, state, 'w_sf1', 'OKC', '6');
    state = applyTopologyPick(topo, state, 'w_sf2', 'LAL', '7');
    state = applyTopologyPick(topo, state, 'e_sf1', 'BOS', '5');
    state = applyTopologyPick(topo, state, 'e_sf2', 'NYK', '6');
    state = applyTopologyPick(topo, state, 'w_cf', 'OKC', '6');
    state = applyTopologyPick(topo, state, 'e_cf', 'BOS', '7');
    state = applyTopologyPick(topo, state, 'nba_finals', 'OKC', '6');

    const results = {
      nodes: {
        w_sf1: { winner: 'OKC', detail: '6' },
        w_sf2: { winner: 'DEN', detail: '6' },
        e_sf1: { winner: 'BOS', detail: '4' },
        e_sf2: { winner: 'NYK', detail: '6' },
        w_cf: { winner: 'OKC', detail: '6' },
        e_cf: { winner: 'BOS', detail: '7' },
        nba_finals: { winner: 'OKC', detail: '6' },
      },
    };

    const fullScore = scoreTopologyPicks(topo, state, results, 'full');
    expect(fullScore.total).toBe(20 + 0 + 15 + 20 + 38 + 38 + 72);
    expect(fullScore.correctWinners).toBe(6);
    expect(fullScore.exactDetails).toBe(5);

    const babakBaruScore = scoreTopologyPicks(topo, state, results, 'cf');
    expect(babakBaruScore.total).toBe(Math.round((38 + 38 + 72) * 0.75));
  });

  it('computeMaxAlivePoints keeps Upper Bracket losers alive in double-elim and busts eliminated teams', () => {
    const m8 = getTopology('M8-KO-2027');
    const state = randomizeTopologyState(m8, () => 0.1);
    expect(state.nodes.grand_final.winner).toBe('BTR');

    const afterUbLoss = computeMaxAlivePoints(m8, state, {
      nodes: { ub_qf1: { winner: 'TSP', detail: '3-1' }, ub_qf2: { winner: 'TLP', detail: '3-0' } },
    });
    expect(afterUbLoss.eliminatedTeams).not.toContain('BTR');
    expect(afterUbLoss.maxAlivePoints).toBeGreaterThan(50);

    const afterLbLoss = computeMaxAlivePoints(m8, state, {
      nodes: {
        ub_qf1: { winner: 'TSP', detail: '3-1' },
        ub_qf2: { winner: 'TLP', detail: '3-0' },
        lb_r1_1: { winner: 'ONI', detail: '3-2' },
      },
    });
    expect(afterLbLoss.eliminatedTeams).toContain('BTR');
    expect(afterLbLoss.maxAlivePoints).toBeLessThan(afterUbLoss.maxAlivePoints);
  });

  it('forgiving_round awards knockout round points when a picked team wins in another bracket slot', () => {
    const afc = getTopology('AFC-ASIAN-CUP-2027');
    let state = createEmptyTopologyState(afc);

    // User puts IDN #1 in Group F -> IDN enters qf1 -> wins qf1 (90m) -> wins sf1 (ET)
    state = promoteGroupTeam(afc, state, 'F', 'IDN', 1);
    state = applyTopologyPick(afc, state, 'qf1', 'IDN', '90m');
    state = applyTopologyPick(afc, state, 'qf3', 'KSA', '90m');
    state = applyTopologyPick(afc, state, 'sf1', 'IDN', 'ET');

    // In reality, JPN wins Group F (#1) and IDN finishes #2, so IDN plays in qf2 & sf2 — AND WINS BOTH!
    const officialResults = {
      groups: {
        F: ['JPN', 'IDN', 'QAT', 'THA'],
        E: ['IRN', 'AUS', 'UAE'],
      },
      nodes: {
        qf1: { winner: 'JPN', detail: '90m' }, // JPN (#1 F) won qf1
        qf2: { winner: 'IDN', detail: '90m' }, // IDN (#2 F) won qf2 in 90m!
        qf3: { winner: 'KOR', detail: '90m' },
        qf4: { winner: 'KSA', detail: 'PEN' }, // KSA won qf4 (different detail)
        sf1: { winner: 'JPN', detail: '90m' },
        sf2: { winner: 'IDN', detail: 'ET' },  // IDN won sf2 in ET!
      },
    };

    // Group E default order ['IRN', 'AUS', 'UAE'] matches official Group E (+5 + +3 = 8 group pts);
    // strict_slot scores 0 knockout winners because IDN/KSA won in qf2/qf4/sf2 instead of qf1/qf3/sf1.
    const strict = scoreTopologyPicks(afc, state, officialResults, 'full', { mode: 'strict_slot' });
    expect(strict.correctWinners).toBe(0);
    expect(strict.total).toBe(8);

    const forgiving = scoreTopologyPicks(afc, state, officialResults, 'full', { mode: 'forgiving_round' });
    // 8 group pts + qf1 (IDN won qf2 in 90m: 25) + qf3 (KSA won qf4 in PEN: 20) + sf1 (IDN won sf2 in ET: 48)
    expect(forgiving.forgivingHits).toBe(3);
    expect(forgiving.correctWinners).toBe(3);
    expect(forgiving.exactDetails).toBe(2);
    expect(forgiving.total).toBe(8 + 25 + 20 + 48);
  });

  it('resolves dynamic reseedOf brackets (highest seed vs lowest remaining seed) and prunes on upset flip', () => {
    const nflStyleTopo = {
      key: 'RESEED-TEST',
      shape: 'single-elim',
      teams: {
        S1: { code: 'S1', name: 'Seed 1', seed: '#1' },
        S2: { code: 'S2', name: 'Seed 2', seed: '#2' },
        S3: { code: 'S3', name: 'Seed 3', seed: '#3' },
        S4: { code: 'S4', name: 'Seed 4', seed: '#4' },
        S5: { code: 'S5', name: 'Seed 5', seed: '#5' },
        S6: { code: 'S6', name: 'Seed 6', seed: '#6' },
        S7: { code: 'S7', name: 'Seed 7', seed: '#7' },
      },
      phases: [{ key: 'full', multiplier: 1 }],
      stages: [{ key: 'wc' }, { key: 'div' }, { key: 'conf' }],
      nodes: [
        { id: 'wc1', stage: 'wc', slotType: 'r16_winner', slotIndex: 1, points: 10, a: { seed: 'S2' }, b: { seed: 'S7' } },
        { id: 'wc2', stage: 'wc', slotType: 'r16_winner', slotIndex: 2, points: 10, a: { seed: 'S3' }, b: { seed: 'S6' } },
        { id: 'wc3', stage: 'wc', slotType: 'r16_winner', slotIndex: 3, points: 10, a: { seed: 'S4' }, b: { seed: 'S5' } },
        {
          id: 'div1',
          stage: 'div',
          slotType: 'qf_winner',
          slotIndex: 1,
          points: 20,
          a: { reseedOf: { fixedSeeds: ['S1'], winnersOf: ['wc1', 'wc2', 'wc3'], pairIndex: 0, side: 'high' } },
          b: { reseedOf: { fixedSeeds: ['S1'], winnersOf: ['wc1', 'wc2', 'wc3'], pairIndex: 0, side: 'low' } },
        },
        {
          id: 'div2',
          stage: 'div',
          slotType: 'qf_winner',
          slotIndex: 2,
          points: 20,
          a: { reseedOf: { fixedSeeds: ['S1'], winnersOf: ['wc1', 'wc2', 'wc3'], pairIndex: 1, side: 'high' } },
          b: { reseedOf: { fixedSeeds: ['S1'], winnersOf: ['wc1', 'wc2', 'wc3'], pairIndex: 1, side: 'low' } },
        },
        {
          id: 'conf',
          stage: 'conf',
          isFinal: true,
          slotType: 'final_winner',
          slotIndex: 1,
          points: 40,
          a: { winnerOf: 'div1' },
          b: { winnerOf: 'div2' },
        },
      ],
    };

    let state = createEmptyTopologyState(nflStyleTopo);
    // Upset in wc1: #7 beats #2! Favorites #3 and #4 win wc2 & wc3.
    state = applyTopologyPick(nflStyleTopo, state, 'wc1', 'S7');
    state = applyTopologyPick(nflStyleTopo, state, 'wc2', 'S3');
    state = applyTopologyPick(nflStyleTopo, state, 'wc3', 'S4');

    // Advancing pool = [S1, S3, S4, S7] -> div1 = S1 vs S7, div2 = S3 vs S4!
    expect(resolveNodeTeams(nflStyleTopo, state, 'div1')).toEqual(['S1', 'S7']);
    expect(resolveNodeTeams(nflStyleTopo, state, 'div2')).toEqual(['S3', 'S4']);

    state = applyTopologyPick(nflStyleTopo, state, 'div2', 'S4');
    expect(state.nodes.div2?.winner).toBe('S4');

    // Flip wc1 back to favorite #2 -> advancing pool = [S1, S2, S3, S4]!
    // Now div1 = S1 vs S4 and div2 = S2 vs S3 -> S4 is no longer in div2, so div2 pick is pruned!
    state = applyTopologyPick(nflStyleTopo, state, 'wc1', 'S2');
    expect(resolveNodeTeams(nflStyleTopo, state, 'div1')).toEqual(['S1', 'S4']);
    expect(resolveNodeTeams(nflStyleTopo, state, 'div2')).toEqual(['S2', 'S3']);
    expect(state.nodes.div2).toBeUndefined();
  });

  it('Australian Top-8 Double-Chance Finals (AFL-FINALS-2027 & NRL-FINALS-2027) drop QF losers into Semi-Finals and keep them alive', () => {
    const afl = getTopology('AFL-FINALS-2027');
    let state = createEmptyTopologyState(afl);

    state = applyTopologyPick(afl, state, 'qf1', 'SYD', '13-24');
    state = applyTopologyPick(afl, state, 'qf2', 'BRI', '1-12');
    state = applyTopologyPick(afl, state, 'ef1', 'CAR', '13-24');
    state = applyTopologyPick(afl, state, 'ef2', 'HAW', '1-12');
    expect(resolveNodeTeams(afl, state, 'sf1')).toEqual(['COL', 'CAR']);
    state = applyTopologyPick(afl, state, 'sf1', 'COL', '1-12');
    state = applyTopologyPick(afl, state, 'sf2', 'GEE', '13-24');
    expect(resolveNodeTeams(afl, state, 'pf1')).toEqual(['SYD', 'GEE']);
    expect(resolveNodeTeams(afl, state, 'pf2')).toEqual(['BRI', 'COL']);
    state = applyTopologyPick(afl, state, 'pf1', 'SYD', '25-39');
    state = applyTopologyPick(afl, state, 'pf2', 'BRI', '1-12');
    state = applyTopologyPick(afl, state, 'gf', 'SYD', '13-24');

    const week1Results = {
      nodes: {
        qf1: { winner: 'COL', detail: '1-12' },
        ef1: { winner: 'CAR', detail: '13-24' },
      },
    };

    const alive = computeMaxAlivePoints(afl, state, week1Results, 'full', { mode: 'forgiving_round' });
    expect(alive.eliminatedTeams).not.toContain('SYD');
    expect(alive.eliminatedTeams).toContain('PTA');
    expect(alive.maxAlivePoints).toBeGreaterThan(150);

    for (const k of ['PROLIGA-FF-2027', 'NRL-FINALS-2027']) {
      const t = getTopology(k);
      const r = randomizeTopologyState(t, () => 0.3);
      expect(summarizeTopologyState(t, r, 'full').complete).toBe(true);
    }
  });
});
