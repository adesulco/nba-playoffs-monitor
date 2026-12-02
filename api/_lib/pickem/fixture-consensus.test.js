import { describe, it, expect } from 'vitest';
import { computeFixtureConsensus, isFixtureLocked } from './fixture-consensus.js';

describe('Wave 3 Post-Lock Fixture Consensus (fixture-consensus)', () => {
  it('enforces anti-peek lock check accurately on scheduled vs locked fixtures', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    expect(
      isFixtureLocked({ status: 'scheduled', lock_at: '2026-12-10T12:30:00Z' }, now),
    ).toBe(false);
    expect(
      isFixtureLocked({ status: 'scheduled', lock_at: '2026-12-10T11:59:00Z' }, now),
    ).toBe(true);
    expect(
      isFixtureLocked({ status: 'live', lock_at: '2026-12-10T12:30:00Z' }, now),
    ).toBe(true);
  });

  it('computes 3-way football outcome split, <25% underdog flag, star rate, and top scorelines', () => {
    const sample = [
      { picked_outcome: 'H', picked_home: 2, picked_away: 1, is_jagoan: true },
      { picked_outcome: 'H', picked_home: 2, picked_away: 1, is_jagoan: false },
      { picked_outcome: 'H', picked_home: 2, picked_away: 0, is_jagoan: true },
      { picked_outcome: 'H', picked_home: 1, picked_away: 0, is_jagoan: false },
      { picked_outcome: 'H', picked_home: 2, picked_away: 1, is_jagoan: false },
      { picked_outcome: 'H', picked_home: 3, picked_away: 1, is_jagoan: false },
      { picked_outcome: 'D', picked_home: 1, picked_away: 1, is_jagoan: false },
      { picked_outcome: 'D', picked_home: 1, picked_away: 1, is_jagoan: false },
      { picked_outcome: 'D', picked_home: 0, picked_away: 0, is_jagoan: false },
      { picked_outcome: 'A', picked_home: 0, picked_away: 1, is_jagoan: true },
    ];
    const res = computeFixtureConsensus(sample, { allowDraw: true });
    expect(res.total_picks).toBe(10);
    expect(res.outcomes.H).toEqual({ count: 6, pct: 60, is_underdog: false });
    expect(res.outcomes.D).toEqual({ count: 3, pct: 30, is_underdog: false });
    expect(res.outcomes.A).toEqual({ count: 1, pct: 10, is_underdog: true });
    expect(res.star_count).toBe(3);
    expect(res.star_pct).toBe(30);
    expect(res.top_scores[0]).toEqual({ h: 2, a: 1, count: 3, pct: 30 });
    expect(res.top_scores[1]).toEqual({ h: 1, a: 1, count: 2, pct: 20 });
  });

  it('supports 2-way non-draw sports (Footy, Basket, Voli, Badminton, MLBB) and suppresses noisy small samples', () => {
    const smallSample = [
      { picked_outcome: 'H', picked_home: 118, picked_away: 100, is_jagoan: false },
      { picked_outcome: 'H', picked_home: 118, picked_away: 100, is_jagoan: false },
      { picked_outcome: 'A', picked_home: 100, picked_away: 106, is_jagoan: false },
    ];
    const res = computeFixtureConsensus(smallSample, { allowDraw: false });
    expect(res.total_picks).toBe(3);
    expect(res.outcomes.D).toBeUndefined();
    expect(res.outcomes.H.pct).toBe(67);
    expect(res.outcomes.A.pct).toBe(33);
    expect(res.outcomes.A.is_underdog).toBe(false);
  });
});
