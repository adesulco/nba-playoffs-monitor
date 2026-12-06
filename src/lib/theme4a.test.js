import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  wibHour,
  scheduledTheme,
  resolveTheme,
  setTheme,
  toggleTheme,
} from './theme4a.js';
import { formatCountdown } from '../pickem/components/primitives4a.jsx';

const utc = (h, m = 0) => new Date(Date.UTC(2026, 6, 25, h, m));

function makeStorageMock() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('wibHour', () => {
  it('adds the fixed +7 offset', () => {
    expect(wibHour(utc(0))).toBe(7);
    expect(wibHour(utc(5))).toBe(12);
  });

  it('wraps past midnight WIB', () => {
    expect(wibHour(utc(17))).toBe(0);
    expect(wibHour(utc(20))).toBe(3);
    expect(wibHour(utc(23))).toBe(6);
  });
});

describe('Floodlight Arena v3.0 theme engine', () => {
  const prevWindow = globalThis.window;

  beforeEach(() => {
    globalThis.window = { localStorage: makeStorageMock() };
  });

  afterEach(() => {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  });

  it('defaults to 24/7 Floodlight Dark across all WIB hours', () => {
    expect(scheduledTheme(utc(0))).toBe('dark');
    expect(scheduledTheme(utc(5))).toBe('dark');
    expect(scheduledTheme(utc(12))).toBe('dark');
    expect(scheduledTheme(utc(23))).toBe('dark');
    expect(resolveTheme()).toBe('dark');
  });

  it('persists Daylight Pitch (light) without expiring across day/night transitions', () => {
    expect(setTheme('light')).toBe('light');
    expect(resolveTheme(utc(5))).toBe('light');
    expect(resolveTheme(utc(14))).toBe('light');
    expect(toggleTheme()).toBe('dark');
    expect(resolveTheme()).toBe('dark');
  });

  it('ignores pre-v3 auto-expiring schedule overrides cleanly', () => {
    globalThis.window.localStorage.setItem(
      'gibol:theme4a',
      JSON.stringify({ theme: 'light', against: 'dark' }),
    );
    expect(resolveTheme()).toBe('dark');
  });
});

describe('formatCountdown', () => {
  it('shows MM:SS under an hour', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(9)).toBe('00:09');
    expect(formatCountdown(75)).toBe('01:15');
    expect(formatCountdown(3599)).toBe('59:59');
  });

  it('shows HH:MM:SS from an hour up to a day', () => {
    expect(formatCountdown(3600)).toBe('01:00:00');
    expect(formatCountdown(9669)).toBe('02:41:09');
    expect(formatCountdown(86399)).toBe('23:59:59');
  });

  it('switches to day/hour past 24h so far-future locks stay legible', () => {
    expect(formatCountdown(86400)).toBe('1d 0h');
    expect(formatCountdown(92530)).toBe('1d 1h');
    expect(formatCountdown(86400 * 38)).toBe('38d 0h');
    expect(formatCountdown(86400, 'id')).toBe('1h 0j');
    expect(formatCountdown(92530, 'id')).toBe('1h 1j');
    expect(formatCountdown(86400 * 38, 'id')).toBe('38h 0j');
    expect(formatCountdown(9669, 'id')).toBe('02:41:09');
  });

  it('degrades safely on junk rather than rendering NaN', () => {
    expect(formatCountdown(null)).toBe('00:00');
    expect(formatCountdown(undefined)).toBe('00:00');
    expect(formatCountdown(-5)).toBe('00:00');
    expect(formatCountdown(Infinity)).toBe('00:00');
  });
});
