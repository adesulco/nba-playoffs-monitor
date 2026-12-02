import { describe, it, expect } from 'vitest';
import {
  REGIONAL_TIMEZONES,
  TZ_CYCLE_ORDER,
  isValidTimeZone,
  getZoneOffsetMinutes,
  resolveTzLabel,
  detectRegionFromZone,
  formatMatchTime,
  formatMatchDayTime,
  formatShortDate,
} from './timezone.js';

describe('Wave 0 regional timezone utilities', () => {
  const janKickoff = '2027-01-14T12:30:00Z'; // Southern-hemisphere summer (DST active in Sydney/Adelaide)
  const junKickoff = '2027-06-14T12:30:00Z'; // Southern-hemisphere winter (standard time in Sydney/Adelaide)

  it('validates IANA timezones accurately', () => {
    expect(isValidTimeZone('Asia/Jakarta')).toBe(true);
    expect(isValidTimeZone('Asia/Singapore')).toBe(true);
    expect(isValidTimeZone('Australia/Sydney')).toBe(true);
    expect(isValidTimeZone('Invalid/Zone_Name')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('resolves Indonesian WIB, WITA, and WIT labels and offsets', () => {
    expect(getZoneOffsetMinutes('Asia/Jakarta', janKickoff)).toBe(420);
    expect(resolveTzLabel('Asia/Jakarta', janKickoff)).toBe('WIB');
    expect(resolveTzLabel('Asia/Pontianak', janKickoff)).toBe('WIB');

    expect(getZoneOffsetMinutes('Asia/Makassar', janKickoff)).toBe(480);
    expect(resolveTzLabel('Asia/Makassar', janKickoff)).toBe('WITA');

    expect(getZoneOffsetMinutes('Asia/Jayapura', janKickoff)).toBe(540);
    expect(resolveTzLabel('Asia/Jayapura', janKickoff)).toBe('WIT');
  });

  it('resolves Singapore SGT (UTC+8, no DST)', () => {
    expect(getZoneOffsetMinutes('Asia/Singapore', janKickoff)).toBe(480);
    expect(getZoneOffsetMinutes('Asia/Singapore', junKickoff)).toBe(480);
    expect(resolveTzLabel('Asia/Singapore', janKickoff)).toBe('SGT');
    expect(resolveTzLabel('Asia/Singapore', junKickoff)).toBe('SGT');
  });

  it('resolves Australian zones with exact DST awareness (AEDT vs AEST, ACDT vs ACST, AWST)', () => {
    // Sydney/Melbourne observe DST in January (UTC+11 AEDT) and standard in June (UTC+10 AEST)
    expect(getZoneOffsetMinutes('Australia/Sydney', janKickoff)).toBe(660);
    expect(resolveTzLabel('Australia/Sydney', janKickoff)).toBe('AEDT');
    expect(getZoneOffsetMinutes('Australia/Sydney', junKickoff)).toBe(600);
    expect(resolveTzLabel('Australia/Sydney', junKickoff)).toBe('AEST');
    expect(resolveTzLabel('Australia/Melbourne', janKickoff)).toBe('AEDT');
    expect(resolveTzLabel('Australia/Melbourne', junKickoff)).toBe('AEST');

    // Brisbane stays on AEST (UTC+10) all year round
    expect(getZoneOffsetMinutes('Australia/Brisbane', janKickoff)).toBe(600);
    expect(resolveTzLabel('Australia/Brisbane', janKickoff)).toBe('AEST');
    expect(resolveTzLabel('Australia/Brisbane', junKickoff)).toBe('AEST');

    // Adelaide switches between ACDT (+630) and ACST (+570); Darwin stays ACST (+570)
    expect(getZoneOffsetMinutes('Australia/Adelaide', janKickoff)).toBe(630);
    expect(resolveTzLabel('Australia/Adelaide', janKickoff)).toBe('ACDT');
    expect(getZoneOffsetMinutes('Australia/Adelaide', junKickoff)).toBe(570);
    expect(resolveTzLabel('Australia/Adelaide', junKickoff)).toBe('ACST');
    expect(resolveTzLabel('Australia/Darwin', janKickoff)).toBe('ACST');

    // Perth stays AWST (+480) all year round
    expect(getZoneOffsetMinutes('Australia/Perth', janKickoff)).toBe(480);
    expect(resolveTzLabel('Australia/Perth', janKickoff)).toBe('AWST');
  });

  it('classifies zones into curated APAC regions (ID, SG, AU, INTL)', () => {
    expect(detectRegionFromZone('Asia/Jakarta')).toBe('ID');
    expect(detectRegionFromZone('Asia/Makassar')).toBe('ID');
    expect(detectRegionFromZone('Asia/Jayapura')).toBe('ID');
    expect(detectRegionFromZone('Asia/Singapore')).toBe('SG');
    expect(detectRegionFromZone('Australia/Sydney')).toBe('AU');
    expect(detectRegionFromZone('Australia/Perth')).toBe('AU');
    expect(detectRegionFromZone('Europe/London')).toBe('INTL');
  });

  it('formats 24h match kickoffs across WIB, SGT, AEDT, and AEST', () => {
    // 2027-01-14T12:30:00Z -> 19:30 WIB, 20:30 SGT, 23:30 AEDT
    expect(formatMatchTime(janKickoff, 'id', 'Asia/Jakarta')).toMatch(/19[:.]30 WIB/);
    expect(formatMatchTime(janKickoff, 'en', 'Asia/Singapore')).toBe('20:30 SGT');
    expect(formatMatchTime(janKickoff, 'en', 'Australia/Sydney')).toBe('23:30 AEDT');

    // 2027-06-14T12:30:00Z -> 22:30 AEST in Sydney
    expect(formatMatchTime(junKickoff, 'en', 'Australia/Sydney')).toBe('22:30 AEST');
  });

  it('formats weekday + match time and handles calendar day rollover across zones', () => {
    // 2027-01-14T15:00:00Z is Thu 22:00 WIB, Thu 23:00 SGT, and Fri 02:00 AEDT!
    const lateUtc = '2027-01-14T15:00:00Z';
    expect(formatMatchDayTime(lateUtc, 'en', 'Asia/Jakarta', { uppercase: true })).toContain('WIB');
    expect(formatMatchDayTime(lateUtc, 'en', 'Asia/Singapore')).toContain('23:00 SGT');
    expect(formatMatchDayTime(lateUtc, 'en', 'Australia/Sydney')).toContain('02:00 AEDT');
    expect(formatShortDate(lateUtc, 'en', { weekday: 'short' }, 'Asia/Jakarta')).toBe('Thu');
    expect(formatShortDate(lateUtc, 'en', { weekday: 'short' }, 'Australia/Sydney')).toBe('Fri');
  });

  it('exposes clean regional preset lists for Profile & Header cycle', () => {
    expect(REGIONAL_TIMEZONES.length).toBeGreaterThanOrEqual(6);
    expect(TZ_CYCLE_ORDER).toEqual([
      'auto',
      'Asia/Jakarta',
      'Asia/Makassar',
      'Asia/Jayapura',
      'Asia/Singapore',
      'Australia/Sydney',
    ]);
  });
});
