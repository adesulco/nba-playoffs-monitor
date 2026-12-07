import { describe, expect, it } from 'vitest';
import {
  UA_STORAGE_KEY,
  captureInboundAttribution,
  parseAttributionParams,
  resolveUtmSource,
} from './uaAttribution.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

describe('Gibol first-party UA & Playable attribution', () => {
  it('parses direct playable query params and sanitizes tokens', () => {
    const parsed = parseAttributionParams(
      '?from_ad=rapid15s&utm_source=meta_ads&utm_medium=playable&utm_campaign=gibol_v3_floodlight&utm_content=gibol_play_a_rapid15s'
    );
    expect(parsed).toEqual({
      from_ad: 'rapid15s',
      utm_source: 'meta_ads',
      utm_medium: 'playable',
      utm_campaign: 'gibol_v3_floodlight',
      utm_content: 'gibol_play_a_rapid15s',
    });
  });

  it('unpacks URL-encoded Google Play install referrer strings', () => {
    const parsed = parseAttributionParams(
      '?referrer=utm_source%3Dtiktok_ads%26utm_medium%3Dplayable%26utm_campaign%3Dgibol_v3_floodlight%26utm_content%3Dgibol_play_b_m8bracket'
    );
    expect(parsed).toEqual({
      utm_source: 'tiktok_ads',
      utm_medium: 'playable',
      utm_campaign: 'gibol_v3_floodlight',
      utm_content: 'gibol_play_b_m8bracket',
    });
  });

  it('preserves firstTouch while updating lastTouch and resolving KAS Admin utmSource', () => {
    const storage = createMemoryStorage();

    captureInboundAttribution(
      '?from_ad=rapid15s&utm_source=meta_ads&utm_medium=playable&utm_content=gibol_play_a_rapid15s',
      { storage, emitEvent: false }
    );
    const afterSecond = captureInboundAttribution(
      '?from_ad=m8bracket&utm_source=tiktok_ads&utm_medium=playable&utm_content=gibol_play_b_m8bracket',
      { storage, emitEvent: false }
    );

    expect(afterSecond.firstTouch.utm_source).toBe('meta_ads');
    expect(afterSecond.lastTouch.utm_source).toBe('tiktok_ads');
    expect(JSON.parse(storage.getItem(UA_STORAGE_KEY)).firstTouch.from_ad).toBe('rapid15s');

    expect(resolveUtmSource(undefined, storage)).toBe('tiktok_ads:playable:gibol_play_b_m8bracket');
    expect(resolveUtmSource('gibol-support-web', storage)).toBe('gibol-support-web');
  });
});
