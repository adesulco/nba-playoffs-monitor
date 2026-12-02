import { describe, it, expect } from 'vitest';
import {
  PRICING,
  SUPPORTED_CURRENCIES,
  CURRENCY_META,
  normalizeCurrency,
  resolveDefaultCurrency,
  getTierAmount,
  getStripeUnitAmount,
  formatPrice,
  formatTierPrice,
  formatRupiah,
  formatUsd,
} from './pricing.js';
import { resolveCheckoutCurrency } from '../../api/billing.js';

describe('Wave 0 regional pricing & multi-currency support', () => {
  it('supports IDR, SGD, AUD, and USD with complete metadata', () => {
    expect(SUPPORTED_CURRENCIES).toEqual(['IDR', 'SGD', 'AUD', 'USD']);
    for (const c of SUPPORTED_CURRENCIES) {
      expect(CURRENCY_META[c]).toBeDefined();
      expect(PRICING.season.prices[c]).toBeGreaterThan(0);
      expect(PRICING.lifetime.prices[c]).toBeGreaterThan(PRICING.season.prices[c]);
      expect(PRICING.plus.prices[c]).toBeGreaterThan(0);
    }
  });

  it('preserves legacy PRICING.season.amount and usdAmount fields', () => {
    expect(PRICING.currency).toBe('IDR');
    expect(PRICING.freeMembers).toBe(10);
    expect(PRICING.season.amount).toBe(79000);
    expect(PRICING.season.usdAmount).toBe(19);
    expect(PRICING.lifetime.amount).toBe(249000);
    expect(PRICING.lifetime.usdAmount).toBe(49);
    expect(formatRupiah(79000)).toBe('Rp79.000');
    expect(formatUsd(19)).toBe('$19');
  });

  it('auto-detects regional currency from timezone and locale', () => {
    expect(resolveDefaultCurrency({ timeZone: 'Asia/Jakarta', locale: 'en-US' })).toBe('IDR');
    expect(resolveDefaultCurrency({ timeZone: 'Asia/Makassar', locale: 'id-ID' })).toBe('IDR');
    expect(resolveDefaultCurrency({ timeZone: 'Asia/Jayapura', locale: 'id-ID' })).toBe('IDR');
    expect(resolveDefaultCurrency({ timeZone: 'Asia/Singapore', locale: 'en-SG' })).toBe('SGD');
    expect(resolveDefaultCurrency({ timeZone: 'Australia/Sydney', locale: 'en-AU' })).toBe('AUD');
    expect(resolveDefaultCurrency({ timeZone: 'Australia/Perth', locale: 'en-AU' })).toBe('AUD');
    expect(resolveDefaultCurrency({ timeZone: 'America/New_York', locale: 'en-US' })).toBe('USD');
    expect(resolveDefaultCurrency({ timeZone: '', locale: 'en-SG' })).toBe('SGD');
    expect(resolveDefaultCurrency({ timeZone: '', locale: 'en-AU' })).toBe('AUD');
    expect(resolveDefaultCurrency({ timeZone: '', locale: 'id-ID' })).toBe('IDR');
  });

  it('formats IDR, SGD, AUD, and USD prices cleanly and computes Stripe minor units', () => {
    expect(formatTierPrice('season_pass', 'IDR')).toBe('Rp79.000');
    expect(formatTierPrice('season_pass', 'SGD')).toBe('S$19');
    expect(formatTierPrice('season_pass', 'AUD')).toBe('A$25');
    expect(formatTierPrice('season_pass', 'USD')).toBe('$19');

    expect(formatTierPrice('lifetime', 'IDR')).toBe('Rp249.000');
    expect(formatTierPrice('lifetime', 'SGD')).toBe('S$49');
    expect(formatTierPrice('lifetime', 'AUD')).toBe('A$65');
    expect(formatTierPrice('lifetime', 'USD')).toBe('$49');

    expect(getTierAmount('gibol_plus', 'AUD')).toBe(7);
    expect(formatPrice(7, 'AUD')).toBe('A$7');

    expect(getStripeUnitAmount('season_pass', 'SGD')).toBe(1900);
    expect(getStripeUnitAmount('season_pass', 'AUD')).toBe(2500);
    expect(getStripeUnitAmount('season_pass', 'USD')).toBe(1900);
    expect(getStripeUnitAmount('lifetime', 'AUD')).toBe(6500);
  });

  it('normalizes invalid currency codes safely', () => {
    expect(normalizeCurrency('sgd')).toBe('SGD');
    expect(normalizeCurrency('aud')).toBe('AUD');
    expect(normalizeCurrency('EUR')).toBe('IDR');
    expect(normalizeCurrency('', 'USD')).toBe('USD');
  });

  it('routes /api/billing checkout channels accurately across IDR, SGD, AUD, and USD', () => {
    expect(resolveCheckoutCurrency({})).toEqual({
      currency: 'IDR',
      channel: 'qris',
      stripeCurrency: null,
    });
    expect(resolveCheckoutCurrency({ currency: 'IDR', channel: 'qris' })).toEqual({
      currency: 'IDR',
      channel: 'qris',
      stripeCurrency: null,
    });
    expect(resolveCheckoutCurrency({ currency: 'SGD' })).toEqual({
      currency: 'SGD',
      channel: 'stripe',
      stripeCurrency: 'sgd',
    });
    expect(resolveCheckoutCurrency({ currency: 'AUD', channel: 'stripe' })).toEqual({
      currency: 'AUD',
      channel: 'stripe',
      stripeCurrency: 'aud',
    });
    expect(resolveCheckoutCurrency({ channel: 'stripe' })).toEqual({
      currency: 'USD',
      channel: 'stripe',
      stripeCurrency: 'usd',
    });
  });
});
