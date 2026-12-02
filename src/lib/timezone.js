/**
 * Regional & user-local timezone utilities for gibol.co (Wave 0).
 *
 * Supports Indonesia (`WIB` / `WITA` / `WIT`), Singapore (`SGT`), and
 * Australia (`AEST` / `AEDT` / `ACST` / `ACDT` / `AWST`, DST-accurate at the
 * exact match kickoff instant), plus global `GMT±X` fallbacks and a sticky
 * user preference (`gibol:tz:v1`).
 */

export const TZ_STORAGE_KEY = 'gibol:tz:v1';

// Fixed-offset regional zones in Indonesia, Singapore & Malaysia.
const FIXED_REGIONAL_ZONES = Object.freeze({
  'Asia/Jakarta': 'WIB',         // Western Indonesia Time (UTC+7)
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',       // Central Indonesia Time (UTC+8)
  'Asia/Ujung_Pandang': 'WITA',
  'Asia/Jayapura': 'WIT',        // Eastern Indonesia Time (UTC+9)
  'Asia/Singapore': 'SGT',       // Singapore Standard Time (UTC+8)
  'Singapore': 'SGT',
  'Asia/Kuala_Lumpur': 'MYT',    // Malaysia Time (UTC+8)
  'Asia/Kuching': 'MYT',
});

// Australian Eastern zones that observe DST (UTC+10 AEST ↔ UTC+11 AEDT).
const AU_EASTERN_DST_ZONES = new Set([
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Canberra',
  'Australia/Hobart',
  'Australia/ACT',
  'Australia/NSW',
  'Australia/Victoria',
  'Australia/Tasmania',
  'Australia/Currie',
]);

// Australian Eastern non-DST zones (Queensland — UTC+10 AEST year-round).
const AU_EASTERN_STD_ZONES = new Set([
  'Australia/Brisbane',
  'Australia/Queensland',
  'Australia/Lindeman',
]);

// Australian Central DST zones (South Australia — UTC+9:30 ACST ↔ UTC+10:30 ACDT).
const AU_CENTRAL_DST_ZONES = new Set([
  'Australia/Adelaide',
  'Australia/Broken_Hill',
  'Australia/South',
  'Australia/Yancowinna',
]);

// Australian Central non-DST zones (Northern Territory — UTC+9:30 ACST year-round).
const AU_CENTRAL_STD_ZONES = new Set([
  'Australia/Darwin',
  'Australia/North',
]);

// Australian Western zones (WA — UTC+8 AWST year-round).
const AU_WESTERN_ZONES = new Set([
  'Australia/Perth',
  'Australia/West',
]);

export const REGIONAL_TIMEZONES = Object.freeze([
  {
    id: 'auto',
    short: 'AUTO',
    label: { id: 'Otomatis (Ikuti Perangkat)', en: 'Auto (Device Timezone)' },
  },
  {
    id: 'Asia/Jakarta',
    short: 'WIB',
    label: { id: 'WIB · Jakarta (UTC+7)', en: 'WIB · Jakarta (UTC+7)' },
  },
  {
    id: 'Asia/Makassar',
    short: 'WITA',
    label: { id: 'WITA · Bali / Makassar (UTC+8)', en: 'WITA · Bali / Makassar (UTC+8)' },
  },
  {
    id: 'Asia/Jayapura',
    short: 'WIT',
    label: { id: 'WIT · Papua / Maluku (UTC+9)', en: 'WIT · Eastern ID (UTC+9)' },
  },
  {
    id: 'Asia/Singapore',
    short: 'SGT',
    label: { id: 'SGT · Singapura (UTC+8)', en: 'SGT · Singapore (UTC+8)' },
  },
  {
    id: 'Australia/Sydney',
    short: 'AEST/AEDT',
    label: { id: 'AEST/AEDT · Sydney / Melbourne', en: 'AEST/AEDT · Sydney / Melbourne' },
  },
  {
    id: 'Australia/Brisbane',
    short: 'AEST',
    label: { id: 'AEST · Brisbane (UTC+10)', en: 'AEST · Brisbane (UTC+10)' },
  },
  {
    id: 'Australia/Perth',
    short: 'AWST',
    label: { id: 'AWST · Perth (UTC+8)', en: 'AWST · Perth (UTC+8)' },
  },
]);

export const TZ_CYCLE_ORDER = Object.freeze([
  'auto',
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Singapore',
  'Australia/Sydney',
]);

export function isValidTimeZone(zone) {
  if (!zone || typeof zone !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function getBrowserTimeZone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidTimeZone(tz) ? tz : 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

export function getSavedTzPref() {
  if (typeof localStorage === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem(TZ_STORAGE_KEY);
    if (!saved || saved === 'auto') return 'auto';
    return isValidTimeZone(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveTzPref(pref) {
  const next = !pref || pref === 'auto' ? 'auto' : (isValidTimeZone(pref) ? pref : 'auto');
  if (typeof localStorage !== 'undefined') {
    try {
      if (next === 'auto') localStorage.removeItem(TZ_STORAGE_KEY);
      else localStorage.setItem(TZ_STORAGE_KEY, next);
    } catch {}
  }
  return next;
}

/**
 * Resolve effective IANA timezone from an optional override, saved preference,
 * or browser clock.
 */
export function getUserTimeZone(tzPref) {
  if (tzPref && tzPref !== 'auto' && isValidTimeZone(tzPref)) return tzPref;
  const saved = tzPref === 'auto' ? 'auto' : getSavedTzPref();
  if (saved && saved !== 'auto' && isValidTimeZone(saved)) return saved;
  return getBrowserTimeZone();
}

/**
 * Compute exact UTC offset in minutes for `zone` at `refDate` across V8,
 * WebKit, Gecko, and Node without locale string fragility.
 */
export function getZoneOffsetMinutes(zone, refDate = new Date()) {
  const d = refDate instanceof Date ? refDate : new Date(refDate);
  if (Number.isNaN(d.getTime())) return 420; // default WIB +420
  if (!zone || zone === 'UTC' || zone === 'Etc/UTC') return 0;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(d);
    const map = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second || 0);
    const baseMs = Math.floor(d.getTime() / 1000) * 1000;
    return Math.round((asUtc - baseMs) / 60000);
  } catch {
    return -d.getTimezoneOffset();
  }
}

function formatGmtOffset(offsetMinutes) {
  if (offsetMinutes === 0) return 'UTC';
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `GMT${sign}${h}` : `GMT${sign}${h}:${String(m).padStart(2, '0')}`;
}

/**
 * Return the canonical regional abbreviation (`WIB`, `WITA`, `WIT`, `SGT`,
 * `AEST`, `AEDT`, `ACST`, `ACDT`, `AWST`, or `GMT±X`) for `zone` at `refDate`.
 */
export function resolveTzLabel(zone, refDate = new Date()) {
  const z = zone && isValidTimeZone(zone) ? zone : getUserTimeZone();
  if (FIXED_REGIONAL_ZONES[z]) return FIXED_REGIONAL_ZONES[z];
  if (AU_EASTERN_STD_ZONES.has(z)) return 'AEST';
  if (AU_CENTRAL_STD_ZONES.has(z)) return 'ACST';
  if (AU_WESTERN_ZONES.has(z)) return 'AWST';

  const off = getZoneOffsetMinutes(z, refDate);
  if (AU_EASTERN_DST_ZONES.has(z)) return off >= 660 ? 'AEDT' : 'AEST';
  if (AU_CENTRAL_DST_ZONES.has(z)) return off >= 630 ? 'ACDT' : 'ACST';
  if (z === 'Australia/Lord_Howe') return off >= 660 ? 'LHDT' : 'LHST';

  return formatGmtOffset(off);
}

/**
 * Classify an IANA timezone into one of Gibol's curated regions:
 * `'ID'` | `'SG'` | `'AU'` | `'INTL'`.
 */
export function detectRegionFromZone(zone) {
  const z = String(zone || '');
  if (/^Asia\/(Jakarta|Pontianak|Makassar|Ujung_Pandang|Jayapura)$/i.test(z)) return 'ID';
  if (/^(Asia\/Singapore|Singapore)$/i.test(z)) return 'SG';
  if (/^Australia\//i.test(z)) return 'AU';
  return 'INTL';
}

/**
 * Return a short label for the active user timezone (at `refDate` if provided).
 */
export function getUserTzLabel(refDate = new Date(), tzPref) {
  return resolveTzLabel(getUserTimeZone(tzPref), refDate);
}

/**
 * Format 24h match kickoff clock + regional timezone badge for Pick'em cards:
 *   - `Asia/Jakarta` ('id')   → "19.30 WIB"
 *   - `Asia/Singapore` ('en') → "20:30 SGT"
 *   - `Australia/Sydney` Jan  → "23:30 AEDT"
 *   - `Australia/Sydney` Jun  → "22:30 AEST"
 */
export function formatMatchTime(isoDate, lang = 'id', tzPref) {
  if (!isoDate) return '';
  try {
    const d = isoDate instanceof Date ? isoDate : new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const zone = getUserTimeZone(tzPref);
    const timeStr = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: zone,
    }).format(d);
    return `${timeStr} ${resolveTzLabel(zone, d)}`;
  } catch {
    return '';
  }
}

/**
 * Format compact weekday + 24h match time + regional timezone badge:
 *   - `Sab, 19.30 WIB` / `Sat, 20:30 SGT` / `SAB, 19.30 WIB` (when uppercase=true)
 */
export function formatMatchDayTime(isoDate, lang = 'id', tzPref, { uppercase = false } = {}) {
  if (!isoDate) return '';
  try {
    const d = isoDate instanceof Date ? isoDate : new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const zone = getUserTimeZone(tzPref);
    const stamp = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: zone,
    }).format(d);
    const out = `${stamp} ${resolveTzLabel(zone, d)}`;
    return uppercase ? out.toUpperCase() : out;
  } catch {
    return '';
  }
}

/**
 * Format localized calendar date in the active regional timezone.
 */
export function formatShortDate(
  isoDate,
  lang = 'id',
  opts = { day: 'numeric', month: 'short' },
  tzPref,
) {
  if (!isoDate) return '';
  try {
    const d = isoDate instanceof Date ? isoDate : new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const zone = getUserTimeZone(tzPref);
    return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
      ...opts,
      timeZone: zone,
    }).format(d);
  } catch {
    return '';
  }
}

/**
 * Format a game's kickoff time in the user's local zone (legacy hub helper).
 */
export function formatKickoff(isoDate, lang = 'id', tzPref) {
  if (!isoDate) return '';
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const zone = getUserTimeZone(tzPref);
    const timeStr = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: lang !== 'id',
      timeZone: zone,
    }).format(d);
    return `${timeStr} ${resolveTzLabel(zone, d)}`;
  } catch {
    return '';
  }
}

/**
 * Format date+time compact: "Sab 18 Apr · 10.30 WIB" (id) or "Sat Apr 18 · 10:30 AM WIB" (en).
 */
export function formatGameDateTime(isoDate, lang = 'id', tzPref) {
  if (!isoDate) return '';
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const zone = getUserTimeZone(tzPref);
    const dateStr = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: zone,
    }).format(d);
    const time = formatKickoff(isoDate, lang, tzPref);
    return `${dateStr} · ${time}`;
  } catch {
    return '';
  }
}

/**
 * Given an ESPN status string like "FRI 7:30 PM ET" and the ISO date, return a
 * localized version unless the game is already live/post.
 */
export function localizeGameStatus(rawStatus, isoDate, statusState, lang = 'id', tzPref) {
  if (!rawStatus) return '';
  if (statusState === 'in' || statusState === 'post') return rawStatus;
  if (!isoDate) return rawStatus;

  const localTime = formatKickoff(isoDate, lang, tzPref);
  if (!localTime) return rawStatus;
  return localTime;
}
