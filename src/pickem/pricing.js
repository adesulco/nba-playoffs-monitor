/**
 * Prices live here and nowhere else (doc 17 §2.2 + v0.91.0 Decision P7a + Wave 0 Regional Currencies).
 * Copy renders these; it never hardcodes a number.
 *
 * Regional currencies supported across Indonesia, Singapore, Australia & Global:
 *   - IDR (Indonesia — Midtrans Snap QRIS): Rp79.000 / Rp249.000 / Rp19.000
 *   - SGD (Singapore — Stripe Checkout SGD): S$19 / S$49 / S$5
 *   - AUD (Australia — Stripe Checkout AUD): A$25 / A$65 / A$7
 *   - USD (Global Diaspora — Stripe Checkout USD): $19 / $49 / $5
 */

export const CURRENCY_STORAGE_KEY = 'gibol:currency:v1';

export const SUPPORTED_CURRENCIES = Object.freeze(['IDR', 'SGD', 'AUD', 'USD']);

export const CURRENCY_META = Object.freeze({
  IDR: Object.freeze({
    code: 'IDR',
    symbol: 'Rp',
    channel: 'qris',
    pillLabel: 'IDR · QRIS',
    methodLabel: Object.freeze({ en: 'QRIS', id: 'QRIS' }),
    zeroDecimal: true,
  }),
  SGD: Object.freeze({
    code: 'SGD',
    symbol: 'S$',
    channel: 'stripe',
    pillLabel: 'SGD',
    methodLabel: Object.freeze({ en: 'Card / PayNow', id: 'Kartu / PayNow' }),
    zeroDecimal: false,
  }),
  AUD: Object.freeze({
    code: 'AUD',
    symbol: 'A$',
    channel: 'stripe',
    pillLabel: 'AUD',
    methodLabel: Object.freeze({ en: 'Card', id: 'Kartu' }),
    zeroDecimal: false,
  }),
  USD: Object.freeze({
    code: 'USD',
    symbol: '$',
    channel: 'stripe',
    pillLabel: 'USD',
    methodLabel: Object.freeze({ en: 'Card', id: 'Kartu' }),
    zeroDecimal: false,
  }),
});

export const PRICING = Object.freeze({
  currency: 'IDR',
  season: Object.freeze({
    product: 'season_pass',
    amount: 79000,
    usdAmount: 19,
    prices: Object.freeze({ IDR: 79000, SGD: 19, AUD: 25, USD: 19 }),
    label: Object.freeze({ en: 'Playoff Pass', id: 'Playoff Pass' }),
    per: Object.freeze({
      en: 'unlimited members · this tournament',
      id: 'anggota tak terbatas · turnamen ini',
    }),
  }),
  lifetime: Object.freeze({
    product: 'lifetime',
    amount: 249000,
    usdAmount: 49,
    prices: Object.freeze({ IDR: 249000, SGD: 49, AUD: 65, USD: 49 }),
    label: Object.freeze({ en: 'Lifetime Pass', id: 'Pass Selamanya' }),
    per: Object.freeze({
      en: 'all Playoff tournaments · one time',
      id: 'semua turnamen Playoff · sekali bayar',
    }),
  }),
  plus: Object.freeze({
    product: 'gibol_plus',
    amount: 19000,
    usdAmount: 5,
    prices: Object.freeze({ IDR: 19000, SGD: 5, AUD: 7, USD: 5 }),
    label: Object.freeze({ en: 'Gibol+', id: 'Gibol+' }),
    per: Object.freeze({ en: 'per month', id: 'per bulan' }),
  }),
  freeMembers: 10,
  orderUrl: import.meta.env?.VITE_ORDER_URL || null,
});

const TIER_BY_KEY = Object.freeze({
  season: PRICING.season,
  season_pass: PRICING.season,
  lifetime: PRICING.lifetime,
  plus: PRICING.plus,
  gibol_plus: PRICING.plus,
});

export function normalizeCurrency(currency, fallback = 'IDR') {
  const upper = String(currency || '').trim().toUpperCase();
  return SUPPORTED_CURRENCIES.includes(upper) ? upper : fallback;
}

/**
 * Infer default regional currency from IANA timezone and/or browser locale:
 *   - Indonesia (`Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`, `id-*`) → `IDR`
 *   - Singapore (`Asia/Singapore`, `*-SG`) → `SGD`
 *   - Australia (`Australia/*`, `*-AU`) → `AUD`
 *   - Explicit non-ID/SG/AU timezone → `USD`
 */
export function resolveDefaultCurrency({ timeZone = '', locale = '' } = {}) {
  const tz = String(timeZone || '').trim();
  const loc = String(locale || '').trim();

  if (/^Asia\/(Jakarta|Pontianak|Makassar|Ujung_Pandang|Jayapura)$/i.test(tz)) return 'IDR';
  if (/^(Asia\/Singapore|Singapore)$/i.test(tz)) return 'SGD';
  if (/^Australia\//i.test(tz)) return 'AUD';

  if (/-SG$/i.test(loc)) return 'SGD';
  if (/-AU$/i.test(loc)) return 'AUD';
  if (/^id(-|$)/i.test(loc)) return 'IDR';

  if (tz && tz !== 'UTC' && tz !== 'Etc/UTC') return 'USD';
  return 'IDR';
}

export function getSavedCurrency() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (!raw) return null;
    const upper = raw.trim().toUpperCase();
    return SUPPORTED_CURRENCIES.includes(upper) ? upper : null;
  } catch {
    return null;
  }
}

export function saveCurrency(currency) {
  if (typeof localStorage === 'undefined') return normalizeCurrency(currency);
  try {
    if (!currency || currency === 'auto') {
      localStorage.removeItem(CURRENCY_STORAGE_KEY);
      return null;
    }
    const norm = normalizeCurrency(currency);
    localStorage.setItem(CURRENCY_STORAGE_KEY, norm);
    return norm;
  } catch {
    return normalizeCurrency(currency);
  }
}

export function resolveUserCurrency({ timeZone = '', locale = '' } = {}) {
  const saved = getSavedCurrency();
  if (saved) return saved;
  let tz = timeZone;
  let loc = locale;
  if (!tz) {
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  }
  if (!loc && typeof navigator !== 'undefined') {
    loc = navigator.language || '';
  }
  return resolveDefaultCurrency({ timeZone: tz, locale: loc });
}

export function getTierSpec(tierOrKey) {
  if (!tierOrKey) return null;
  if (typeof tierOrKey === 'object' && tierOrKey.prices) return tierOrKey;
  return TIER_BY_KEY[String(tierOrKey).trim()] || null;
}

export function getTierAmount(tierOrKey, currency = 'IDR') {
  const spec = getTierSpec(tierOrKey);
  if (!spec) return 0;
  const curr = normalizeCurrency(currency);
  return spec.prices?.[curr] ?? (curr === 'IDR' ? spec.amount : spec.usdAmount);
}

/**
 * Stripe Checkout expects integer minor units (cents) for two-decimal
 * currencies (`SGD`, `AUD`, `USD`).
 */
export function getStripeUnitAmount(tierOrKey, currency = 'USD') {
  const curr = normalizeCurrency(currency, 'USD');
  const stripeCurr = curr === 'IDR' ? 'USD' : curr;
  const amount = getTierAmount(tierOrKey, stripeCurr);
  const meta = CURRENCY_META[stripeCurr];
  return meta?.zeroDecimal ? Math.round(amount) : Math.round(amount * 100);
}

export function formatRupiah(amount) {
  return `Rp${Number(amount).toLocaleString('id-ID')}`;
}

export function formatUsd(amount) {
  return `$${Number(amount).toFixed(0)}`;
}

export function formatPrice(amount, currency = 'IDR') {
  const curr = normalizeCurrency(currency);
  const n = Number(amount || 0);
  if (curr === 'IDR') return formatRupiah(n);
  if (curr === 'SGD') return `S$${n.toFixed(0)}`;
  if (curr === 'AUD') return `A$${n.toFixed(0)}`;
  return formatUsd(n);
}

export function formatTierPrice(tierOrKey, currency = 'IDR') {
  const curr = normalizeCurrency(currency);
  return formatPrice(getTierAmount(tierOrKey, curr), curr);
}
