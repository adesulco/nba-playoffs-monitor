import { describe, it, expect } from 'vitest';
import { cardUrl } from './share.js';

describe('Wave 3 Share Card URL Generation (Table Predictor & Topi Pekan)', () => {
  it('generates square 1080x1080 and 1200x630 og unfurl URLs for /tools standings predictions', () => {
    const params = {
      context: 'PREDIKSI KLASEMEN',
      champ: 'Persib Bandung',
      comp: 'BRI Super League 2026/27 · #2 Persija Jakarta',
      sub: 'Top 4: PSB · PSJ · BFC · PSM · Bawah: PSBS Biak',
      slug: 'super-league',
    };
    const squareUrl = cardUrl('bracket', params);
    const parsed = new URL(squareUrl);
    expect(parsed.pathname).toBe('/api/og-recap');
    expect(parsed.searchParams.get('type')).toBe('g4-bracket');
    expect(parsed.searchParams.get('context')).toBe('PREDIKSI KLASEMEN');
    expect(parsed.searchParams.get('champ')).toBe('Persib Bandung');
    expect(parsed.searchParams.get('sub')).toContain('Top 4: PSB · PSJ · BFC · PSM');
    expect(parsed.searchParams.get('size')).toBeNull();

    const ogUrl = cardUrl('bracket', { ...params, size: 'og' });
    expect(new URL(ogUrl).searchParams.get('size')).toBe('og');
  });

  it('generates Topi Pekan weekly winner share URLs with round context and multi-cap badge', () => {
    const capUrl = cardUrl('juara', {
      context: 'TOPI PEKAN 7',
      name: 'Rizky Pratama (Topi x3)',
      points: 19,
      members: 14,
      grup: 'Warkop Sudirman',
      code: 'WKPSDR',
    });
    const parsed = new URL(capUrl);
    expect(parsed.searchParams.get('type')).toBe('g4-juara');
    expect(parsed.searchParams.get('context')).toBe('TOPI PEKAN 7');
    expect(parsed.searchParams.get('name')).toBe('Rizky Pratama (Topi x3)');
    expect(parsed.searchParams.get('code')).toBe('WKPSDR');
  });
});
