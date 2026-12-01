import { describe, it, expect } from 'vitest';
import { findDuePlayoffLockReminders } from './playoff-lock-reminders.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';

describe('findDuePlayoffLockReminders', () => {
  it('fires a 60m bracket reminder when now is 45 minutes before M8-KO-2027 lockAt', () => {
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
  });

  it('does not fire outside the [5m, 65m] lead window', () => {
    const m8LockMs = Date.parse(getTopology('M8-KO-2027').lockAt);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs - 90 * 60_000 })).toEqual([]);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs - 2 * 60_000 })).toEqual([]);
    expect(findDuePlayoffLockReminders({ nowMs: m8LockMs + 10 * 60_000 })).toEqual([]);
  });

  it('groups multiple UCL fixtures in the same matchday+stage into a single reminder', () => {
    const nowMs = Date.parse('2027-03-09T19:15:00Z');
    const due = findDuePlayoffLockReminders({
      nowMs,
      upcomingFixtures: [
        { id: '1', league: 'UCL-KO-2026-27', stage: 'R16', matchday: 1, home_team: 'RMA', away_team: 'MCI', lock_at: '2027-03-09T20:00:00Z' },
        { id: '2', league: 'UCL-KO-2026-27', stage: 'R16', matchday: 1, home_team: 'ARS', away_team: 'BAY', lock_at: '2027-03-09T20:00:00Z' },
        // Non-playoff legacy competition should be ignored
        { id: '3', league: 'EPL-2026-27', stage: 'REG', matchday: 29, home_team: 'LIV', away_team: 'CHE', lock_at: '2027-03-09T20:00:00Z' },
      ],
    });
    const matchReminders = due.filter((r) => r.kind === 'match');
    expect(matchReminders).toHaveLength(1);
    expect(matchReminders[0].game_id).toBe('UCL-KO-2026-27:md1:R16');
    expect(matchReminders[0].content_id).toContain('RMA vs MCI + 1 laga lain');
  });
});
