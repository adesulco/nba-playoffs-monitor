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

  it('settles AFL-FINALS-2027 Top-8 Double-Chance Finals (loserOf QF vs winnerOf EF -> Prelim -> MCG Grand Final)', () => {
    const aflFixtures = [
      // Week 1 (stage 'R16' from mapSquiggleRound):
      // qf1: SYD (#1) beats COL (#4) 92-78 (diff 14 -> '13-24'); COL drops to sf1!
      { stage: 'R16', home_team: 'SYD', away_team: 'COL', home_score: 92, away_score: 78, outcome: 'H', status: 'final', kickoff_at: '2027-09-02T09:30:00Z' },
      // qf2: GEE (#3) upsets BRI (#2) 88-81 (diff 7 -> '1-12'); BRI drops to sf2!
      { stage: 'R16', home_team: 'BRI', away_team: 'GEE', home_score: 81, away_score: 88, outcome: 'A', status: 'final', kickoff_at: '2027-09-03T09:50:00Z' },
      // ef1: CAR (#5) beats PTA (#8) 105-70 (diff 35 -> '25-39')
      { stage: 'R16', home_team: 'CAR', away_team: 'PTA', home_score: 105, away_score: 70, outcome: 'H', status: 'final', kickoff_at: '2027-09-04T06:20:00Z' },
      // ef2: HAW (#6) beats GWS (#7) 115-68 (diff 47 -> '40+')
      { stage: 'R16', home_team: 'HAW', away_team: 'GWS', home_score: 115, away_score: 68, outcome: 'H', status: 'final', kickoff_at: '2027-09-04T09:30:00Z' },
      // Week 2 Semi-Finals (stage 'QF' from mapSquiggleRound):
      // sf1: COL (loser qf1) beats CAR (winner ef1) 90-80 ('1-12')
      { stage: 'QF', home_team: 'COL', away_team: 'CAR', home_score: 90, away_score: 80, outcome: 'H', status: 'final', kickoff_at: '2027-09-10T09:40:00Z' },
      // sf2: HAW (winner ef2) beats BRI (loser qf2) 96-79 ('13-24')
      { stage: 'QF', home_team: 'BRI', away_team: 'HAW', home_score: 79, away_score: 96, outcome: 'A', status: 'final', kickoff_at: '2027-09-11T09:30:00Z' },
      // Week 3 Prelim Finals (stage 'SF'):
      // pf1: SYD (winner qf1) beats HAW (winner sf2) 102-84 ('13-24')
      { stage: 'SF', home_team: 'SYD', away_team: 'HAW', home_score: 102, away_score: 84, outcome: 'H', status: 'final', kickoff_at: '2027-09-17T09:40:00Z' },
      // pf2: GEE (winner qf2) beats COL (winner sf1) 95-91 ('1-12')
      { stage: 'SF', home_team: 'GEE', away_team: 'COL', home_score: 95, away_score: 91, outcome: 'H', status: 'final', kickoff_at: '2027-09-18T07:15:00Z' },
      // Week 4 MCG Grand Final (stage 'final'):
      // gf: SYD beats GEE 108-79 ('25-39')
      { stage: 'final', home_team: 'SYD', away_team: 'GEE', home_score: 108, away_score: 79, outcome: 'H', status: 'final', kickoff_at: '2027-10-02T04:30:00Z' },
    ];

    const res = deriveOfficialNodesFromFixtures('AFL-FINALS-2027', aflFixtures);
    expect(res.changed).toBe(true);
    expect(res.nextOfficial.nodes.qf1).toEqual({ winner: 'SYD', detail: '13-24' });
    expect(res.nextOfficial.nodes.qf2).toEqual({ winner: 'GEE', detail: '1-12' });
    expect(res.nextOfficial.nodes.ef1).toEqual({ winner: 'CAR', detail: '25-39' });
    expect(res.nextOfficial.nodes.ef2).toEqual({ winner: 'HAW', detail: '40+' });
    expect(res.nextOfficial.nodes.sf1).toEqual({ winner: 'COL', detail: '1-12' });
    expect(res.nextOfficial.nodes.sf2).toEqual({ winner: 'HAW', detail: '13-24' });
    expect(res.nextOfficial.nodes.pf1).toEqual({ winner: 'SYD', detail: '13-24' });
    expect(res.nextOfficial.nodes.pf2).toEqual({ winner: 'GEE', detail: '1-12' });
    expect(res.nextOfficial.nodes.gf).toEqual({ winner: 'SYD', detail: '25-39' });
  });

  it('settles PROLIGA-FF-2027 Final Four & Grand Final Bo5 set scores', () => {
    const proligaFixtures = [
      { stage: 'ff', home_team: 'LAV', away_team: 'BSB', home_score: 3, away_score: 1, outcome: 'H', status: 'final', kickoff_at: '2027-04-24T11:30:00Z' },
      { stage: 'ff', home_team: 'BHY', away_team: 'SBS', home_score: 2, away_score: 3, outcome: 'A', status: 'final', kickoff_at: '2027-04-25T11:30:00Z' },
      { stage: 'final', home_team: 'LAV', away_team: 'SBS', home_score: 3, away_score: 2, outcome: 'H', status: 'final', kickoff_at: '2027-05-16T12:00:00Z' },
    ];
    const res = deriveOfficialNodesFromFixtures('PROLIGA-FF-2027', proligaFixtures);
    expect(res.changed).toBe(true);
    expect(res.nextOfficial.nodes.sf1).toEqual({ winner: 'LAV', detail: '3-1' });
    expect(res.nextOfficial.nodes.sf2).toEqual({ winner: 'SBS', detail: '3-2' });
    expect(res.nextOfficial.nodes.final).toEqual({ winner: 'LAV', detail: '3-2' });
  });
});
