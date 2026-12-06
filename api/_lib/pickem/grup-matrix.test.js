import { describe, it, expect } from 'vitest';
import { buildGrupPickMatrix, isFixtureLocked } from './grup-matrix.js';

describe('grup-matrix anti-peek & post-lock matrix builder', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00Z');
  const fixtures = [
    {
      id: 'fx-locked',
      matchday: 1,
      status: 'final',
      home_team: 'Persib Bandung',
      away_team: 'Persija Jakarta',
      home_score: 2,
      away_score: 1,
      outcome: 'H',
      kickoff_at: '2026-12-06T08:00:00Z',
      lock_at: '2026-12-06T08:00:00Z',
    },
    {
      id: 'fx-open',
      matchday: 1,
      status: 'scheduled',
      home_team: 'Persebaya Surabaya',
      away_team: 'Bali United',
      home_score: null,
      away_score: null,
      outcome: null,
      kickoff_at: '2026-12-06T19:00:00Z',
      lock_at: '2026-12-06T19:00:00Z',
    },
  ];

  const members = [
    { user_id: 'u1', display_name: 'Raka', points: 12 },
    { user_id: 'u2', display_name: 'Dinda', points: 10 },
  ];

  const predictions = [
    {
      user_id: 'u1',
      fixture_id: 'fx-locked',
      matchday: 1,
      picked_outcome: 'H',
      picked_home: 2,
      picked_away: 1,
      is_jagoan: true,
      awarded_points: 10,
    },
    {
      user_id: 'u1',
      fixture_id: 'fx-open',
      matchday: 1,
      picked_outcome: 'A',
      picked_home: 0,
      picked_away: 2,
      is_jagoan: false,
      awarded_points: null,
    },
    {
      user_id: 'u2',
      fixture_id: 'fx-open',
      matchday: 1,
      picked_outcome: 'H',
      picked_home: 3,
      picked_away: 1,
      is_jagoan: true,
      awarded_points: null,
    },
  ];

  it('strictly redacts other members un-locked picks while revealing own pick and locked picks', () => {
    expect(isFixtureLocked(fixtures[0], nowMs)).toBe(true);
    expect(isFixtureLocked(fixtures[1], nowMs)).toBe(false);

    const out = buildGrupPickMatrix({
      fixtures,
      predictions,
      members,
      viewerUserId: 'u1',
      matchday: 1,
      nowMs,
    });

    const u1Row = out.rows.find((r) => r.user_id === 'u1');
    const u2Row = out.rows.find((r) => r.user_id === 'u2');

    // Locked fixture reveals Raka's exact 2-1 ★ pick
    expect(u1Row.cells['fx-locked'].redacted).toBe(false);
    expect(u1Row.cells['fx-locked'].picked_home).toBe(2);
    expect(u1Row.cells['fx-locked'].awarded_points).toBe(10);

    // Viewer u1 can see their own open pick
    expect(u1Row.cells['fx-open'].redacted).toBe(false);
    expect(u1Row.cells['fx-open'].picked_outcome).toBe('A');

    // Viewer u1 CANNOT peek at u2's open pick — only knows has_picked=true
    expect(u2Row.cells['fx-open'].has_picked).toBe(true);
    expect(u2Row.cells['fx-open'].redacted).toBe(true);
    expect(u2Row.cells['fx-open'].picked_outcome).toBeNull();
    expect(u2Row.cells['fx-open'].picked_home).toBeNull();
    expect(u2Row.cells['fx-open'].is_jagoan).toBe(false);
  });
});
