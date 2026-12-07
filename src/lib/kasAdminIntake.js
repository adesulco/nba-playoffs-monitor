/**
 * KAS-11 (Gibol) — Central KAS Admin Intake Client
 * Zero personal emails, zero third-party form relays, UU No. 27/2022 (UU PDP) compliant.
 */

import { resolveUtmSource } from './uaAttribution.js';

const KAS_ADMIN_ENDPOINTS = [
  ['https:', '', 'admin.kasstudio.id', 'api', 'public', 'inquiries'].join('/'),
  ['https:', '', 'kas-admin.vercel.app', 'api', 'public', 'inquiries'].join('/'),
];

export const KAS_GAME_BRAND_CONFIG = Object.freeze({
  code: 'KAS-11',
  gameSlug: 'gibol',
  title: 'Gibol',
  isKidsCategory: false,
  supportAlias: ['halo', 'gibol.co'].join('@'),
  privacyAlias: ['privacy', 'kasstudio.id'].join('@'),
  beaconScriptUrl: ['https:', '', 'admin.kasstudio.id', 'beacon.js'].join('/'),
  privacyConsentVersion: 'uupdp-2026.11',
});

export async function submitKasBrandInquiry(input) {
  const payload = {
    gameSlug: KAS_GAME_BRAND_CONFIG.gameSlug,
    category: input.category || 'support',
    platform: input.platform || 'web',
    fullName: String(input.fullName || '').trim(),
    workEmail: String(input.workEmail || '').trim().toLowerCase(),
    storeAccountEmail: input.storeAccountEmail ? String(input.storeAccountEmail).trim().toLowerCase() : undefined,
    separateStoreEmail: Boolean(input.separateStoreEmail),
    deviceNote: input.deviceNote ? String(input.deviceNote).trim() : undefined,
    marketingOptIn: Boolean(input.marketingOptIn),
    privacyConsentVersion: KAS_GAME_BRAND_CONFIG.privacyConsentVersion,
    utmSource: resolveUtmSource(input.utmSource),
    message: String(input.message || '').trim(),
  };

  for (const endpoint of KAS_ADMIN_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return { ok: true };
    } catch {
      // Try secondary KAS Admin endpoint
    }
  }
  return { ok: false };
}
