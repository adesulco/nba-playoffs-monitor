import { describe, it, expect } from 'vitest';
import {
  AFL_CLUB_TRICODES,
  AFL_TRICODE_NAMES,
  SQUIGGLE_USER_AGENT,
  aflMarginBand,
  mapSquiggleRound,
  mapSquiggleGame,
} from './squiggle-afl.js';

describe('squiggle-afl — Australia AFL Finals public feed adapter', () => {
  it('maps all 18 AFL clubs to unique 3-letter uppercase tricodes', () => {
    const codes = Object.keys(AFL_TRICODE_NAMES);
    expect(codes).toHaveLength(18);
    expect(codes.every((c) => /^[A-Z]{3}$/.test(c))).toBe(true);
    expect(AFL_CLUB_TRICODES['Sydney Swans']).toBe('SYD');
    expect(AFL_CLUB_TRICODES['Greater Western Sydney']).toBe('GWS');
    expect(AFL_CLUB_TRICODES['Brisbane Lions']).toBe('BRI');
    expect(AFL_CLUB_TRICODES['Western Bulldogs']).toBe('WBD');
    expect(SQUIGGLE_USER_AGENT).toContain('gibol.co');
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
