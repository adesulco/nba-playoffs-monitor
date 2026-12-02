import { describe, it, expect } from 'vitest';
import {
  AFL_CLUB_TRICODES,
  AFL_TRICODE_NAMES,
  SQUIGGLE_USER_AGENT,
  aflMarginBand,
  nrlMarginBand,
  buildSquiggleUrl,
  deriveAflTop8FromStandings,
  buildAflTop8Overrides,
  mapSquiggleRound,
  mapSquiggleGame,
} from './squiggle-afl.js';
import { getTopology, resolveNodeTeams } from '../../../src/pickem/playoffTopology.js';

describe('squiggle-afl — Australia AFL Finals public feed adapter', () => {
  it('maps all 18 AFL clubs to unique 3-letter uppercase tricodes', () => {
    const codes = Object.keys(AFL_TRICODE_NAMES);
    expect(codes).toHaveLength(18);
    expect(codes.every((c) => /^[A-Z]{3}$/.test(c))).toBe(true);
    expect(AFL_CLUB_TRICODES['Sydney Swans']).toBe('SYD');
    expect(AFL_CLUB_TRICODES['Greater Western Sydney']).toBe('GWS');
    expect(AFL_CLUB_TRICODES['Brisbane Lions']).toBe('BRI');
    expect(AFL_CLUB_TRICODES['Western Bulldogs']).toBe('WBD');
    expect(SQUIGGLE_USER_AGENT).toBe('Gibol.co (masuk@gibol.co)');
    expect(buildSquiggleUrl({ query: 'games', year: 2027 })).toBe('https://api.squiggle.com.au/?q=games;year=2027');
  });

  it('derives Top-8 AFL ladder seeds and re-wires AFL-FINALS-2027 Week 1 Qualifying & Elimination pairings', () => {
    // Pre-season ladder (`played: 0`) must be ignored so alphabetical ranks never overwrite seeds
    expect(
      deriveAflTop8FromStandings([
        { rank: 1, name: 'Adelaide', played: 0 },
        { rank: 2, name: 'Brisbane Lions', played: 0 },
        { rank: 3, name: 'Carlton', played: 0 },
        { rank: 4, name: 'Collingwood', played: 0 },
        { rank: 5, name: 'Essendon', played: 0 },
        { rank: 6, name: 'Fremantle', played: 0 },
        { rank: 7, name: 'Geelong', played: 0 },
        { rank: 8, name: 'Gold Coast', played: 0 },
      ])
    ).toBeNull();

    const standings = [
      { rank: 1, name: 'Hawthorn', played: 23 },
      { rank: 2, name: 'Fremantle', played: 23 },
      { rank: 3, name: 'Sydney', played: 23 },
      { rank: 4, name: 'Brisbane Lions', played: 23 },
      { rank: 5, name: 'Geelong', played: 23 },
      { rank: 6, name: 'Western Bulldogs', played: 23 },
      { rank: 7, name: 'Adelaide', played: 23 },
      { rank: 8, name: 'Gold Coast', played: 23 },
      { rank: 9, name: 'Collingwood', played: 23 },
    ];
    const top8 = deriveAflTop8FromStandings(standings);
    expect(top8).toEqual(['HAW', 'FRE', 'SYD', 'BRI', 'GEE', 'WBD', 'ADE', 'GCS']);

    const overrides = buildAflTop8Overrides(top8);
    const topo = getTopology('AFL-FINALS-2027', overrides);
    expect(resolveNodeTeams(topo, { nodes: {}, groups: {} }, 'qf1')).toEqual(['HAW', 'BRI']); // #1 vs #4
    expect(resolveNodeTeams(topo, { nodes: {}, groups: {} }, 'qf2')).toEqual(['FRE', 'SYD']); // #2 vs #3
    expect(resolveNodeTeams(topo, { nodes: {}, groups: {} }, 'ef1')).toEqual(['GEE', 'GCS']); // #5 vs #8
    expect(resolveNodeTeams(topo, { nodes: {}, groups: {} }, 'ef2')).toEqual(['WBD', 'ADE']); // #6 vs #7
    expect(nrlMarginBand(20, 14)).toBe('1-6');
    expect(nrlMarginBand(24, 14)).toBe('7-12');
    expect(nrlMarginBand(30, 14)).toBe('13-18');
    expect(nrlMarginBand(38, 10)).toBe('19+');
  });

  it('filters regular-season games when finalsOnly=true and maps Finals Weeks 1–4 accurately', () => {
    expect(mapSquiggleRound({ is_final: 0, round: 23, roundname: 'Round 23' }, true)).toBeNull();
    expect(mapSquiggleRound({ is_final: 0, round: 23, roundname: 'Round 23' }, false)).toEqual({
      stage: 'regular',
      matchday: 23,
    });
    expect(mapSquiggleRound({ is_final: 1, roundname: 'Qualifying Final' }, true)).toEqual({
      stage: 'R16',
      matchday: 1,
    });
    expect(mapSquiggleRound({ is_final: 2, roundname: 'Elimination Final' }, true)).toEqual({
      stage: 'R16',
      matchday: 1,
    });
    expect(mapSquiggleRound({ is_final: 3, roundname: 'Semi Final' }, true)).toEqual({
      stage: 'QF',
      matchday: 2,
    });
    expect(mapSquiggleRound({ is_final: 4, roundname: 'Preliminary Final' }, true)).toEqual({
      stage: 'SF',
      matchday: 3,
    });
    expect(mapSquiggleRound({ is_final: 6, roundname: 'Grand Final' }, true)).toEqual({
      stage: 'final',
      matchday: 4,
    });
  });

  it('converts a finalized Squiggle Grand Final payload into a deterministic fixtures row and margin band', () => {
    const sample = {
      id: 39201,
      year: 2027,
      round: 28,
      is_final: 6,
      roundname: 'Grand Final',
      hteam: 'Sydney',
      ateam: 'Brisbane Lions',
      hscore: 98,
      ascore: 82,
      complete: 100,
      unixtime: 1822451400, // 2027-10-02T04:30:00Z (14:30 AEST MCG bounce)
    };
    const row = mapSquiggleGame(sample);
    expect(row).toMatchObject({
      league: 'AFL-FINALS-2027',
      season: '2027',
      stage: 'final',
      matchday: 4,
      home_team: 'SYD',
      away_team: 'BRI',
      kickoff_at: '2027-10-02T04:30:00.000Z',
      lock_at: '2027-10-02T04:30:00.000Z',
      status: 'final',
      home_score: 98,
      away_score: 82,
      outcome: 'H',
    });
    expect(row.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(aflMarginBand(98, 82)).toBe('13-24');
    expect(aflMarginBand(88, 80)).toBe('1-12');
    expect(aflMarginBand(110, 80)).toBe('25-39');
    expect(aflMarginBand(130, 75)).toBe('40+');
  });
});
