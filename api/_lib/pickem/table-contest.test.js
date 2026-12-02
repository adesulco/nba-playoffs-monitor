import { describe, it, expect } from 'vitest';
import {
  getTablePredictor,
  defaultClubOrder,
  moveClubRank,
  defaultPredictorForCompetition,
} from '../../../src/pickem/tablePredictor.js';
import { rankTablePredictions } from './list-table-leaderboard.js';

describe('Wave A4 Grup Season Table Contests', () => {
  it('maps Grup competitions to their natural regional table predictor', () => {
    expect(defaultPredictorForCompetition('SPL-RUNIN-2027')).toBe('spl');
    expect(defaultPredictorForCompetition('AFL-FINALS-2027')).toBe('afl');
    expect(defaultPredictorForCompetition('NRL-FINALS-2027')).toBe('afl');
    expect(defaultPredictorForCompetition('EPL-RUNIN-2027')).toBe('premier-league');
    expect(defaultPredictorForCompetition('UCL-KO-2026-27')).toBe('premier-league');
    expect(defaultPredictorForCompetition('LIGA1-RUNIN-2027')).toBe('super-league');
    expect(defaultPredictorForCompetition('M8-KO-2027')).toBe('super-league');
  });

  it('ranks Grup table predictions by proximity points, exact hits, TDM total_distance, and lock time', () => {
    const spl = getTablePredictor('spl');
    const actual = defaultClubOrder(spl);
    const swap23 = moveClubRank(actual, 2, 1);
    const reversed = [...actual].reverse();

    const nicknames = new Map([
      ['u-perfect', 'Raka'],
      ['u-near-late', 'Bima'],
      ['u-near-early', 'Sinta'],
      ['u-cold', 'Dimas'],
    ]);

    const { rows, champion_consensus } = rankTablePredictions(
      spl,
      [
        { user_id: 'u-cold', club_order: reversed, updated_at: '2026-12-01T08:00:00Z' },
        { user_id: 'u-near-late', club_order: swap23, updated_at: '2026-12-01T10:00:00Z' },
        { user_id: 'u-perfect', club_order: actual, updated_at: '2026-12-01T11:00:00Z' },
        { user_id: 'u-near-early', club_order: swap23, updated_at: '2026-12-01T09:00:00Z' },
      ],
      actual,
      nicknames
    );

    expect(rows.map((r) => r.display_name)).toEqual(['Raka', 'Sinta', 'Bima', 'Dimas']);
    expect(rows[0].points).toBe(215);
    expect(rows[0].total_distance).toBe(0);
    expect(rows[1].total_distance).toBe(2);
    expect(champion_consensus[0]).toMatchObject({ code: 'LCS', count: 3 });
  });
});
