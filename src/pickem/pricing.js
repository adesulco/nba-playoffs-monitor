/**
 * Prices live here and nowhere else (doc 17 §2.2 + v0.91.0 Decision P7a).
 * Copy renders these; it never hardcodes a number.
 */
export const PRICING = Object.freeze({
  currency: 'IDR',
  season: {
    product: 'season_pass',
    amount: 79000,
    usdAmount: 19,
    label: { en: 'Playoff Pass', id: 'Playoff Pass' },
    per: { en: 'unlimited members · this tournament', id: 'anggota tak terbatas · turnamen ini' },
  },
  lifetime: {
    product: 'lifetime',
    amount: 249000,
    usdAmount: 49,
    label: { en: 'Lifetime Pass', id: 'Pass Selamanya' },
    per: { en: 'all Playoff tournaments · one time', id: 'semua turnamen Playoff · sekali bayar' },
  },
  plus: {
    product: 'gibol_plus',
    amount: 19000,
    usdAmount: 5,
    label: { en: 'Gibol+', id: 'Gibol+' },
    per: { en: 'per month', id: 'per bulan' },
  },
  freeMembers: 10,
  orderUrl: import.meta.env?.VITE_ORDER_URL || null,
});

export function formatRupiah(amount) {
  return `Rp${Number(amount).toLocaleString('id-ID')}`;
}

export function formatUsd(amount) {
  return `$${Number(amount).toFixed(0)}`;
}
