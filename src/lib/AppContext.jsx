import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createTranslator } from './i18n.js';
import { trackEvent } from './analytics.js';
import { brandVariant } from './flags.js';
import {
  TZ_CYCLE_ORDER,
  getSavedTzPref,
  saveTzPref,
  getUserTimeZone,
  resolveTzLabel,
} from './timezone.js';
import {
  getSavedCurrency,
  saveCurrency,
  normalizeCurrency,
  resolveDefaultCurrency,
} from '../pickem/pricing.js';

const THEME_STORAGE_KEY = 'gibol:theme';
// v0.90.0 (Decision D6) — key versioned :v2 for the Bahasa Indonesia default
// flip. Prior builds auto-saved 'en' into 'gibol:lang' on every first visit,
// which would otherwise strand returning Indonesian visitors in English.
const LANG_STORAGE_KEY = 'gibol:lang:v2';
const ACCENT_STORAGE_KEY = 'gibol:accent';
// v0.80.0 — key versioned :v2 for the paper flip. The pre-flip effect
// auto-saved 'default' for EVERY visitor (not just togglers), so without a
// new key the flag flip would never reach returning users.
const BRAND_STORAGE_KEY = 'gibol:brand:v2';
const F1_CONSTRUCTOR_KEY = 'gibol:f1:constructor';
const EPL_CLUB_KEY = 'gibol:epl:club';
const TENNIS_PLAYER_KEY = 'gibol:tennis:player';

// v2 introduces a third theme value ('auto' = follow OS). We resolve 'auto'
// → 'dark' | 'light' at runtime so the rest of the app only sees the two
// effective themes it already understands.
function resolveAutoTheme() {
  try {
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  // theme is the USER PREFERENCE ('auto' | 'dark' | 'light').
  // effectiveTheme is what actually gets applied ('dark' | 'light').
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: light)').matches) return 'light';
    } catch {}
    return 'dark';
  });

  const effectiveTheme = theme === 'auto' ? resolveAutoTheme() : theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch {}
  }, [theme, effectiveTheme]);

  const [brand, setBrandState] = useState(() => {
    try {
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('brand');
      if (qp === 'paper' || qp === 'default') return qp;
      const saved = localStorage.getItem(BRAND_STORAGE_KEY);
      if (saved === 'paper' || saved === 'default') return saved;
    } catch {}
    return brandVariant === 1 ? 'paper' : 'default';
  });

  useEffect(() => {
    if (brand === 'default') {
      document.documentElement.removeAttribute('data-brand');
    } else {
      document.documentElement.setAttribute('data-brand', brand);
    }
    try { localStorage.setItem(BRAND_STORAGE_KEY, brand); } catch {}
  }, [brand]);

  const setBrand = (next) => {
    if (next === 'paper' || next === 'default') {
      setBrandState(next);
      trackEvent?.('brand_changed', { brand: next });
    }
  };

  useEffect(() => {
    if (theme !== 'auto') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return;
    const onChange = () => {
      document.documentElement.setAttribute(
        'data-theme',
        mq.matches ? 'light' : 'dark',
      );
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [theme]);

  const [lang, setLang] = useState(() => {
    try {
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('lang');
      if (qp === 'id' || qp === 'en') return qp;
      if (qp === 'bi') return 'id';
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'id') return saved;
      if (saved === 'bi') return 'id';
      // Decision D6 — Bahasa Indonesia ('id') is the primary default. Switch
      // automatically to 'en' when the visitor is outside Indonesian timezones
      // (e.g. Singapore SGT, Australia AEST/AEDT) AND running a non-ID/MS locale.
      const tz = Intl.DateTimeFormat?.().resolvedOptions?.().timeZone || '';
      const isIndoTz = /^Asia\/(Jakarta|Makassar|Ujung_Pandang|Jayapura|Pontianak)$/i.test(tz);
      const navLang = String(navigator?.language || '').toLowerCase();
      if (navLang && !navLang.startsWith('id') && !navLang.startsWith('ms') && tz && !isIndoTz) {
        return 'en';
      }
    } catch {}
    return 'id';
  });

  useEffect(() => {
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch {}
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  // Wave 0 — Regional Timezone (`WIB`/`WITA`/`WIT`, `SGT`, `AEST`/`AEDT`)
  const [tzPref, setTzPrefState] = useState(() => {
    try {
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('tz');
      if (qp) return saveTzPref(qp);
    } catch {}
    return getSavedTzPref();
  });

  const effectiveTimeZone = useMemo(() => getUserTimeZone(tzPref), [tzPref]);
  const tzLabel = useMemo(() => resolveTzLabel(effectiveTimeZone), [effectiveTimeZone]);

  // Wave 0 — Regional Currency (`IDR` / `SGD` / `AUD` / `USD`).
  // Tracks whether the user explicitly pinned a currency; otherwise follows
  // the resolved regional timezone automatically (`WIB/WITA/WIT → IDR`,
  // `SGT → SGD`, `AEST/AEDT → AUD`).
  const [currencyPinned, setCurrencyPinned] = useState(() => getSavedCurrency() !== null);
  const [currencyState, setCurrencyState] = useState(() => {
    try {
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('currency');
      if (qp) {
        const saved = saveCurrency(qp);
        if (saved) return saved;
      }
    } catch {}
    return getSavedCurrency() || resolveDefaultCurrency({
      timeZone: getUserTimeZone(getSavedTzPref()),
      locale: typeof navigator !== 'undefined' ? navigator.language : '',
    });
  });

  useEffect(() => {
    if (currencyPinned) return;
    const derived = resolveDefaultCurrency({
      timeZone: effectiveTimeZone,
      locale: typeof navigator !== 'undefined' ? navigator.language : '',
    });
    setCurrencyState(derived);
  }, [effectiveTimeZone, currencyPinned]);

  const setTzPref = (next) => {
    const cleaned = saveTzPref(next);
    setTzPrefState(cleaned);
    trackEvent?.('timezone_set', { tz: cleaned });
  };

  const cycleTzPref = () => {
    const idx = TZ_CYCLE_ORDER.indexOf(tzPref);
    const next = TZ_CYCLE_ORDER[(idx + 1) % TZ_CYCLE_ORDER.length];
    setTzPref(next);
  };

  const setCurrency = (next) => {
    if (!next || next === 'auto') {
      saveCurrency('auto');
      setCurrencyPinned(false);
      const derived = resolveDefaultCurrency({
        timeZone: effectiveTimeZone,
        locale: typeof navigator !== 'undefined' ? navigator.language : '',
      });
      setCurrencyState(derived);
      return;
    }
    const norm = normalizeCurrency(next);
    saveCurrency(norm);
    setCurrencyPinned(true);
    setCurrencyState(norm);
    trackEvent?.('currency_set', { currency: norm });
  };

  const [accent, setAccentState] = useState(() => {
    try {
      const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
      if (saved && /^#[0-9A-Fa-f]{6}$/.test(saved)) return saved;
    } catch {}
    return null;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (accent) {
      root.style.setProperty('--accent', accent);
      try { localStorage.setItem(ACCENT_STORAGE_KEY, accent); } catch {}
    } else {
      root.style.removeProperty('--accent');
      try { localStorage.removeItem(ACCENT_STORAGE_KEY); } catch {}
    }
  }, [accent]);

  const t = useMemo(() => createTranslator(lang), [lang]);

  const [selectedEPLClub, setSelectedEPLClub] = useState(() => {
    try {
      const saved = localStorage.getItem(EPL_CLUB_KEY);
      return saved && saved !== 'null' ? saved : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedEPLClub) {
        localStorage.setItem(EPL_CLUB_KEY, selectedEPLClub);
      } else {
        localStorage.removeItem(EPL_CLUB_KEY);
      }
    } catch {}
  }, [selectedEPLClub]);

  const [selectedTennisPlayer, setSelectedTennisPlayer] = useState(() => {
    try {
      const saved = localStorage.getItem(TENNIS_PLAYER_KEY);
      return saved && saved !== 'null' ? saved : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedTennisPlayer) {
        localStorage.setItem(TENNIS_PLAYER_KEY, selectedTennisPlayer);
      } else {
        localStorage.removeItem(TENNIS_PLAYER_KEY);
      }
    } catch {}
  }, [selectedTennisPlayer]);

  const [selectedConstructor, setSelectedConstructor] = useState(() => {
    try {
      const saved = localStorage.getItem(F1_CONSTRUCTOR_KEY);
      return saved && saved !== 'null' ? saved : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedConstructor) {
        localStorage.setItem(F1_CONSTRUCTOR_KEY, selectedConstructor);
      } else {
        localStorage.removeItem(F1_CONSTRUCTOR_KEY);
      }
    } catch {}
  }, [selectedConstructor]);

  const value = {
    theme,
    effectiveTheme,
    toggleTheme: () => setTheme((x) => {
      const next = effectiveTheme === 'dark' ? 'light' : 'dark';
      trackEvent('theme_toggle', { to: next });
      return next;
    }),
    setTheme: (next) => {
      if (next !== 'auto' && next !== 'dark' && next !== 'light') return;
      trackEvent('theme_set', { to: next });
      setTheme(next);
    },
    lang,
    toggleLang: () => setLang((x) => {
      const next = x === 'en' ? 'id' : 'en';
      trackEvent('lang_toggle', { to: next });
      return next;
    }),
    t,
    tzPref,
    effectiveTimeZone,
    tzLabel,
    setTzPref,
    cycleTzPref,
    currency: currencyState,
    currencyPinned,
    setCurrency,
    accent,
    setAccent: (hex) => {
      if (hex !== null && !/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
      trackEvent('accent_set', { to: hex || 'clear' });
      setAccentState(hex);
    },
    selectedConstructor,
    setSelectedConstructor: (id) => {
      trackEvent('f1_constructor_select', { to: id || 'clear' });
      setSelectedConstructor(id);
    },
    selectedEPLClub,
    setSelectedEPLClub: (slug) => {
      trackEvent('epl_club_select', { to: slug || 'clear' });
      setSelectedEPLClub(slug);
    },
    selectedTennisPlayer,
    setSelectedTennisPlayer: (slug) => {
      trackEvent('tennis_player_select', { to: slug || 'clear' });
      setSelectedTennisPlayer(slug);
    },
    brand,
    setBrand,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
