import { describe, expect, it } from 'vitest';
import { LIVE_SCORE_FEEDS, normalizeEspnEvents, sortTickerGames } from './useLiveScoreboard.js';

describe('useLiveScoreboard ESPN real-time normalizer', () => {
  const nowMs = new Date('2026-12-07T05:30:00Z').getTime();

  it('normalizes live, scheduled, and recent final games and maps NBA 2-letter tricodes', () => {
    const nbaFeed = LIVE_SCORE_FEEDS.find((f) => f.id === 'nba');
    const payload = {
      events: [
        {
          id: '401',
          date: '2026-12-07T04:00:00Z',
          status: { type: { state: 'in', shortDetail: 'Q4 2:14' } },
          competitions: [
            {
              date: '2026-12-07T04:00:00Z',
              competitors: [
                { homeAway: 'home', score: '108', team: { abbreviation: 'GS', shortDisplayName: 'Warriors' } },
                { homeAway: 'away', score: '104', team: { abbreviation: 'NY', shortDisplayName: 'Knicks' } },
              ],
            },
          ],
        },
        {
          id: '402',
          date: '2026-12-07T23:30:00Z',
          status: { type: { state: 'pre', shortDetail: '7:30 PM ET' } },
          competitions: [
            {
              date: '2026-12-07T23:30:00Z',
              competitors: [
                { homeAway: 'home', score: '0', team: { abbreviation: 'BOS', shortDisplayName: 'Celtics' } },
                { homeAway: 'away', score: '0', team: { abbreviation: 'LAL', shortDisplayName: 'Lakers' } },
              ],
            },
          ],
        },
      ],
    };

    const games = sortTickerGames(normalizeEspnEvents(payload, nbaFeed, nowMs), nowMs);
    expect(games).toHaveLength(2);
    expect(games[0]).toMatchObject({
      state: 'live',
      clockLabel: 'Q4 2:14',
      homeCode: 'GSW',
      awayCode: 'NYK',
      homeScore: 108,
      awayScore: 104,
    });
    expect(games[1]).toMatchObject({
      state: 'scheduled',
      homeCode: 'BOS',
      awayCode: 'LAL',
      homeScore: null,
      awayScore: null,
    });
  });

  it('filters out off-season finals older than maxAgeDays', () => {
    const slFeed = LIVE_SCORE_FEEDS.find((f) => f.id === 'liga1');
    const payload = {
      events: [
        {
          id: '999',
          date: '2026-05-23T09:00:00Z',
          status: { type: { state: 'post', shortDetail: 'FT' } },
          competitions: [
            {
              date: '2026-05-23T09:00:00Z',
              competitors: [
                { homeAway: 'home', score: '5', team: { abbreviation: 'PSS', shortDisplayName: 'Persebaya' } },
                { homeAway: 'away', score: '0', team: { abbreviation: 'KED', shortDisplayName: 'Persik' } },
              ],
            },
          ],
        },
      ],
    };
    expect(normalizeEspnEvents(payload, slFeed, nowMs)).toHaveLength(0);
  });
});
