/**
 * Floodlight Arena Theme Engine — v3.0.0 (Wave R1).
 *
 * Default 24/7 Stadium Floodlight Dark (`data-theme4a="dark"`, `#07090E`),
 * matching Apple Sports & FotMob matchday contrast hierarchy, with an
 * optional persistent Daylight Pitch (`data-theme4a="light"`, `#F6F5F0`)
 * preference stored in localStorage (`v: 3`).
 *
 * Legacy `wibHour` is preserved for WIB timezone helpers and tests.
 */

const STORAGE_KEY = 'gibol:theme4a';
const WIB_OFFSET_HOURS = 7;
const THEME_SCHEMA_VERSION = 3;

export const THEME_META_COLORS = Object.freeze({
  dark: '#07090E',
  light: '#F6F5F0',
});

/** Current hour in WIB (0–23), independent of the visitor's timezone. */
export function wibHour(now = new Date()) {
  return (now.getUTCHours() + WIB_OFFSET_HOURS) % 24;
}

/**
 * v3.0 Floodlight Arena default: `'dark'` 24/7 unless the user explicitly
 * selects `'light'` (Daylight Pitch).
 */
export function scheduledTheme() {
  return 'dark';
}

function readPreference() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Ignore pre-v3 auto-expiring `{ theme, against }` schedule overrides so
    // upgrading visitors start cleanly on 24/7 Floodlight Dark.
    if (parsed?.v !== THEME_SCHEMA_VERSION) return null;
    if (parsed?.theme === 'light' || parsed?.theme === 'dark') return parsed.theme;
  } catch {}
  return null;
}

function writePreference(theme) {
  if (typeof window === 'undefined') return;
  try {
    if (!theme || theme === 'dark') {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme: 'dark', v: THEME_SCHEMA_VERSION }),
      );
    } else {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme: 'light', v: THEME_SCHEMA_VERSION }),
      );
    }
  } catch {}
}

/**
 * Active theme: persistent v3 user preference if set, else `'dark'` (Floodlight Arena).
 */
export function resolveTheme() {
  return readPreference() || 'dark';
}

export function applyTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  if (typeof document === 'undefined') return normalized;
  document.documentElement.setAttribute('data-theme4a', normalized);
  const meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (meta) {
    meta.setAttribute('content', THEME_META_COLORS[normalized]);
  }
  return normalized;
}

/** Persist explicit user theme selection (`'dark'` Floodlight or `'light'` Daylight). */
export function setTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  writePreference(normalized);
  applyTheme(normalized);
  return normalized;
}

export function toggleTheme() {
  return setTheme(resolveTheme() === 'dark' ? 'light' : 'dark');
}

/**
 * Stamp `data-theme4a` before first paint and re-sync on tab focus / storage changes.
 */
export function startThemeEngine() {
  if (typeof window === 'undefined') return () => {};
  applyTheme(resolveTheme());
  const onSync = () => applyTheme(resolveTheme());
  window.addEventListener('focus', onSync);
  window.addEventListener('storage', onSync);
  return () => {
    window.removeEventListener('focus', onSync);
    window.removeEventListener('storage', onSync);
  };
}
