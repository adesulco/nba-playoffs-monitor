import { describe, it, expect } from 'vitest';
import {
  TABLE_PREDICTOR_ORDER,
  TABLE_PREDICTORS,
  getTablePredictor,
  defaultClubOrder,
  moveClubRank,
  spiceShuffleOrder,
  encodeTableQuery,
  decodeTableQuery,
  zoneForRank,
  scoreTablePrediction,
} from './tablePredictor.js';

describe('Wave 1 regional standings & ladder predictors', () => {
  it('exposes curated predictors across Indonesia, Global EPL, Singapore, and Australia', () => {
    expect(TABLE_PREDICTOR_ORDER).toEqual(['super-league', 'premier-league', 'spl', 'afl']);
    expect(getTablePredictor('super-league').clubs.length).toBe(18);
    expect(getTablePredictor('premier-league').clubs.length).toBe(20);
    expect(getTablePredictor('spl').clubs.length).toBe(8);
    expect(getTablePredictor('afl').clubs.length).toBe(18);
  });

  it('reorders clubs immutably and round-trips compact ?t= query strings losslessly', () => {
    for (const slug of TABLE_PREDICTOR_ORDER) {
      const pred = TABLE_PREDICTORS[slug];
      const def = defaultClubOrder(pred);
      const moved = moveClubRank(def, def.length - 1, 0);
      expect(moved[0]).toBe(def[def.length - 1]);
      expect(moved.length).toBe(def.length);

      const q = encodeTableQuery(pred, moved);
      expect(q.length).toBe(def.length);
      expect(decodeTableQuery(pred, q)).toEqual(moved);

      const shuffled = spiceShuffleOrder(pred, () => 0.37);
      expect(new Set(shuffled).size).toBe(def.length);
      expect(decodeTableQuery(pred, encodeTableQuery(pred, shuffled))).toEqual(shuffled);
    }
  });

  it('falls back safely when ?t= query string is malformed', () => {
    const spl = getTablePredictor('spl');
    expect(decodeTableQuery(spl, 'bad')).toEqual(defaultClubOrder(spl));
    expect(decodeTableQuery(spl, 'zzzzzzzz')).toEqual(defaultClubOrder(spl));
  });

  it('resolves promotion, continental, finals, and relegation cutlines accurately', () => {
    const idn = getTablePredictor('super-league');
    expect(zoneForRank(idn, 1)?.badge.id).toContain('JUARA');
    expect(zoneForRank(idn, 4)?.cutlineAfter?.id).toBe('BATAS 4 BESAR');
    expect(zoneForRank(idn, 16)?.cutlineBefore?.id).toBe('ZONA DEGRADASI');

    const afl = getTablePredictor('afl');
    expect(zoneForRank(afl, 4)?.cutlineAfter?.en).toContain('TOP 4');
    expect(zoneForRank(afl, 8)?.cutlineAfter?.en).toContain('FINALS EIGHT');
    expect(zoneForRank(afl, 18)?.badge.en).toBe('WOODEN SPOON');
  });

  it('scores predicted standings using proximity ladder + Champion bonus + Total Distance tiebreaker', () => {
    const spl = getTablePredictor('spl');
    const actual = defaultClubOrder(spl); // 8 clubs: max = 8 * 25 + 15 = 215

    const perfect = scoreTablePrediction(spl, actual, actual);
    expect(perfect.total).toBe(215);
    expect(perfect.accuracyPct).toBe(100);
    expect(perfect.exactHits).toBe(8);
    expect(perfect.championHit).toBe(true);
    expect(perfect.totalDistance).toBe(0);

    // Swap #2 and #3 (both off by 1 -> 19 pts each instead of 25, Champion #1 still exact!)
    const swap23 = moveClubRank(actual, 2, 1);
    const nearScore = scoreTablePrediction(spl, swap23, actual);
    expect(nearScore.championHit).toBe(true);
    expect(nearScore.exactHits).toBe(6);
    expect(nearScore.nearHits).toBe(8);
    expect(nearScore.totalDistance).toBe(2);
    expect(nearScore.total).toBe(6 * 25 + 2 * 19 + 15);
  });
});
