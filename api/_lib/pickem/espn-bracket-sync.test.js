import { describe, it, expect } from 'vitest';
import { deriveOfficialNodesFromFixtures } from './espn-bracket-sync.js';

describe('deriveOfficialNodesFromFixtures', () => {
  it('settles two-legged UCL R16 ties and cascades into QF + Final automatically', () => {
    const fixtures = [
      // r16_1: LIV vs PSG (agg LIV 3-2 PSG)
      { stage: 'R16', home_team: 'LIV', away_team: 'PSG', home_score: 2, away_score: 1, outcome: 'H', status: 'final', kickoff_at: '2027-03-04T20:00:00Z' },
      { stage: 'R16', home_team: 'PSG', away_team: 'LIV', home_score: 1, away_score: 1, outcome: 'D', status: 'final', kickoff_at: '2027-03-11T20:00:00Z' },
      // r16_2: RMA vs ATM (agg 2-2, RMA advances on penalties in leg 2)
      { stage: 'R16', home_team: 'RMA', away_team: 'ATM', home_score: 1, away_score: 1, outcome: 'D', status: 'final', kickoff_at: '2027-03-04T20:00:00Z' },
      { stage: 'R16', home_team: 'ATM', away_team: 'RMA', home_score: 1, away_score: 1, outcome: 'A', status: 'final', kickoff_at: '2027-03-11T20:00:00Z' },
      // qf1: LIV vs RMA (only 1 leg played so far -> must NOT settle yet!)
      { stage: 'QF', home_team: 'LIV', away_team: 'RMA', home_score: 1, away_score: 0, outcome: 'H', status: 'final', kickoff_at: '2027-04-06T20:00:00Z' },
    ];

    const res = deriveOfficialNodesFromFixtures('UCL-KO-2026-27', fixtures);
    expect(res.changed).toBe(true);
    expect(res.nextOfficial.nodes.r16_1).toEqual({ winner: 'LIV', detail: '90m' });
    expect(res.nextOfficial.nodes.r16_2).toEqual({ winner: 'RMA', detail: 'PEN' });
    expect(res.nextOfficial.nodes.qf1).toBeUndefined();

    // Add leg 2 of QF1 (RMA wins 2-0 -> agg 2-1 RMA)
    const res2 = deriveOfficialNodesFromFixtures(
      'UCL-KO-2026-27',
      [
        ...fixtures,
        { stage: 'QF', home_team: 'RMA', away_team: 'LIV', home_score: 2, away_score: 0, outcome: 'H', status: 'final', kickoff_at: '2027-04-13T20:00:00Z' },
      ],
      res.nextOfficial
    );
    expect(res2.changed).toBe(true);
    expect(res2.nextOfficial.nodes.qf1).toEqual({ winner: 'RMA', detail: '90m' });
  });

  it('settles NBA Bo7 series once a team reaches 4 wins and computes exact game count', () => {
    const games = [
      // w_sf1: OKC vs MIN -> OKC wins in 6 (4-2)
      { stage: 'CSF', home_team: 'OKC', away_team: 'MIN', home_score: 112, away_score: 101, outcome: 'H', status: 'final' },
      { stage: 'CSF', home_team: 'OKC', away_team: 'MIN', home_score: 98, away_score: 104, outcome: 'A', status: 'final' },
      { stage: 'CSF', home_team: 'MIN', away_team: 'OKC', home_score: 95, away_score: 108, outcome: 'A', status: 'final' },
      { stage: 'CSF', home_team: 'MIN', away_team: 'OKC', home_score: 107, away_score: 100, outcome: 'H', status: 'final' },
      { stage: 'CSF', home_team: 'OKC', away_team: 'MIN', home_score: 115, away_score: 102, outcome: 'H', status: 'final' },
      { stage: 'CSF', home_team: 'MIN', away_team: 'OKC', home_score: 99, away_score: 109, outcome: 'A', status: 'final' },
      // w_sf2: DEN vs LAL -> 3-2 so far (must NOT settle yet!)
      { stage: 'CSF', home_team: 'DEN', away_team: 'LAL', home_score: 110, away_score: 105, outcome: 'H', status: 'final' },
      { stage: 'CSF', home_team: 'DEN', away_team: 'LAL', home_score: 102, away_score: 109, outcome: 'A', status: 'final' },
      { stage: 'CSF', home_team: 'LAL', away_team: 'DEN', home_score: 99, away_score: 104, outcome: 'A', status: 'final' },
      { stage: 'CSF', home_team: 'LAL', away_team: 'DEN', home_score: 112, away_score: 108, outcome: 'H', status: 'final' },
      { stage: 'CSF', home_team: 'DEN', away_team: 'LAL', home_score: 116, away_score: 103, outcome: 'H', status: 'final' },
    ];

    const res = deriveOfficialNodesFromFixtures('NBA-Playoffs-2027', games);
    expect(res.changed).toBe(true);
    expect(res.nextOfficial.nodes.w_sf1).toEqual({ winner: 'OKC', detail: '6' });
    expect(res.nextOfficial.nodes.w_sf2).toBeUndefined();
  });
});
