import { describe, it, expect } from 'vitest';
import {
  findDuePlayoffLockReminders,
  formatRegionalPushClock,
  buildTopiPekanNotifications,
} from './playoff-lock-reminders.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';

describe('findDuePlayoffLockReminders & Topi Pekan regional push', () => {
  it('formats WIB · SGT · AEST/AEDT regional push clocks accurately across DST boundaries', () => {
    // Jan (Australian summer -> AEDT UTC+11)
    expect(formatRegionalPushClock('2027-01-14T10:00:00Z')).toBe('17:00 WIB · 18:00 SGT · 21:00 AEDT');
    // Sep Week 1 AFL Finals (Australian winter -> AEST UTC+10)
    expect(formatRegionalPushClock('2027-09-02T09:30:00Z')).toBe('16:30 WIB · 17:30 SGT · 19:30 AEST');
  });

  it('fires a 60m bracket reminder with WIB/SGT/AEDT regional clocks when now is 45m before M8-KO-2027 lockAt', () => {
    const m8LockMs = Date.parse(getTopology('M8-KO-2027').lockAt);
    const due = findDuePlayoffLockReminders({
      nowMs: m8LockMs - 45 * 60_000,
      upcomingFixtures: [],
    });
    const m8 = due.find((r) => r.game_id === 'M8-KO-2027:bracket');
    expect(m8).toBeTruthy();
    expect(m8.channel).toBe('playoff_lock');
    expect(m8.bucket).toBe('60m');
    expect(m8.url).toBe('https://www.gibol.co/bagan/M8-KO-2027');
    expect(m8.heading_id).toContain('45 menit');
    expect(m8.content_id).toContain('WIB');
    expect(m8.content_id).toContain('SGT');
    expect(m8.content_id).toContain('AEDT');
  });

  it('does not fire outside the [5m, 65m] lead window', () => {
    const m8LockMs = Date.parse(getTopology('M8-KO-2027').lockAt);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs - 90 * 60_000 })).toEqual([]);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs - 2 * 60_000 })).toEqual([]);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs + 10 * 60_000 })).toEqual([]);
  });

  it('groups multiple UCL fixtures in the same matchday+stage into a single regionalized reminder', () => {
    const nowMs = Date.parse('2027-03-09T19:15:00Z');
    const due = findDuePlayoffLockReminders({
      nowMs,
      upcomingFixtures: [
        { id: '1', league: 'UCL-KO-2026-27', stage: 'R16', matchday: 1, home_team: 'RMA', away_team: 'MCI', lock_at: '2027-03-09T20:00:00Z' },
        { id: '2', league: 'UCL-KO-2026-27', stage: 'R16', matchday: 1, home_team: 'ARS', away_team: 'BAY', lock_at: '2027-03-09T20:00:00Z' },
        { id: '3', league: 'EPL-2026-27', stage: 'REG', matchday: 29, home_team: 'LIV', away_team: 'CHE', lock_at: '2027-03-09T20:00:00Z' },
      ],
    });
    const matchReminders = due.filter((r) => r.kind === 'match');
    expect(matchReminders).toHaveLength(1);
    expect(matchReminders[0].game_id).toBe('UCL-KO-2026-27:md1:R16');
    expect(matchReminders[0].content_id).toContain('RMA vs MCI + 1 laga lain');
    expect(matchReminders[0].content_id).toContain('03:00 WIB · 04:00 SGT · 07:00 AEDT');
  });

  it('builds automated post-matchday Topi Pekan winner notifications per active Grup', () => {
    const notifications = buildTopiPekanNotifications({
      leagues: [{ id: 'lg-1', name: 'Kantor Sudirman', invite_code: 'Sud99', competition: 'SPL-RUNIN-2027' }],
      membersByLeague: new Map([['lg-1', ['u1', 'u2']]]),
      fixturesByComp: new Map([
        ['SPL-RUNIN-2027', [
          { id: 'fx-1', matchday: 1, status: 'final', home_score: 2, away_score: 1 },
        ]],
      ]),
      predictionsByComp: new Map([
        ['SPL-RUNIN-2027', [
          { user_id: 'u1', fixture_id: 'fx-1', matchday: 1, picked_home: 2, picked_away: 1, awarded_points: 5, created_at: '2027-04-17T10:00:00Z' },
          { user_id: 'u2', fixture_id: 'fx-1', matchday: 1, picked_home: 1, picked_away: 0, awarded_points: 3, created_at: '2027-04-17T10:05:00Z' },
        ]],
      ]),
      nicknameById: new Map([['u1', 'Dimas'], ['u2', 'Rani']]),
    });

    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      channel: 'topi_pekan',
      game_id: 'lg-1:md1',
      bucket: 'awarded',
      matchday: 1,
      points: 5,
      winner_names: ['Dimas'],
      url: 'https://www.gibol.co/grup/Sud99',
    });
    expect(notifications[0].content_id).toContain('Dimas meraih Topi Pekan (5 poin)');
  });
});
