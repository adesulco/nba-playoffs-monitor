import { describe, it, expect } from 'vitest';
import {
  computeGrupRoundAwards,
  compareGrupMembers,
} from './superbru-awards.js';

describe('superbru-awards — Weekly Round Winner Cap (Topi Pekan) & TDM Tiebreakers', () => {
  it('awards Round Caps only on fully completed matchdays and breaks round ties by exacts then TDM then timestamp', () => {
    const fixtures = [
      { id: 'f1', matchday: 1, status: 'final', home_score: 2, away_score: 1 },
      { id: 'f2', matchday: 1, status: 'final', home_score: 0, away_score: 2 },
      { id: 'f3', matchday: 2, status: 'final', home_score: 98, away_score: 82 },
      { id: 'f4', matchday: 3, status: 'final', home_score: 3, away_score: 0 },
      { id: 'f5', matchday: 3, status: 'scheduled', home_score: null, away_score: null },
    ];

    const predictions = [
      { user_id: 'u1', fixture_id: 'f1', matchday: 1, picked_home: 2, picked_away: 1, awarded_points: 5, created_at: '2027-04-01T10:00:00Z' },
      { user_id: 'u1', fixture_id: 'f2', matchday: 1, picked_home: 0, picked_away: 1, awarded_points: 2, created_at: '2027-04-01T10:01:00Z' },
      { user_id: 'u2', fixture_id: 'f1', matchday: 1, picked_home: 3, picked_away: 1, awarded_points: 4, created_at: '2027-04-01T09:00:00Z' },
      { user_id: 'u2', fixture_id: 'f2', matchday: 1, picked_home: 0, picked_away: 3, awarded_points: 3, created_at: '2027-04-01T09:01:00Z' },

      { user_id: 'u1', fixture_id: 'f3', matchday: 2, picked_home: 132, picked_away: 100, awarded_points: 3, created_at: '2027-04-08T08:00:00Z' },
      { user_id: 'u2', fixture_id: 'f3', matchday: 2, picked_home: 118, picked_away: 100, awarded_points: 3, created_at: '2027-04-08T09:00:00Z' },

      { user_id: 'u3', fixture_id: 'f4', matchday: 3, picked_home: 3, picked_away: 0, awarded_points: 5, created_at: '2027-04-15T08:00:00Z' },
    ];

    const awards = computeGrupRoundAwards(predictions, fixtures, ['u1', 'u2', 'u3']);
    expect(awards.round_history).toEqual([
      { matchday: 1, points: 7, user_ids: ['u1'] },
      { matchday: 2, points: 3, user_ids: ['u2'] },
    ]);
    expect(awards.latest_round_cap).toEqual({ matchday: 2, points: 3, user_ids: ['u2'] });
    expect(awards.byUser.get('u1').round_caps).toBe(1);
    expect(awards.byUser.get('u2').round_caps).toBe(1);
    expect(awards.byUser.get('u3').round_caps).toBe(0);
    expect(awards.byUser.get('u2').margin_distance_total).toBe(4);
    expect(awards.byUser.get('u2').margin_distance_avg).toBe(1.33);
  });

  it('compareGrupMembers breaks full standings ties using round_caps then lower margin_distance_avg (TDM)', () => {
    const members = [
      { user_id: 'a', points: 42, bracket_points: 20, exact_count: 2, nyaris_count: 1, round_caps: 1, margin_distance_avg: 4.5 },
      { user_id: 'b', points: 42, bracket_points: 20, exact_count: 2, nyaris_count: 1, round_caps: 1, margin_distance_avg: 1.8 },
      { user_id: 'c', points: 42, bracket_points: 20, exact_count: 2, nyaris_count: 1, round_caps: 2, margin_distance_avg: 6.0 },
    ];
    const sorted = [...members].sort(compareGrupMembers);
    expect(sorted.map((m) => m.user_id)).toEqual(['c', 'b', 'a']);
  });
});
