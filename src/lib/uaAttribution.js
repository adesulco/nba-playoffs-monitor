/**
 * KAS-11 (Gibol) — Privacy-Safe First-Party UA & Playable Attribution
 *
 * - Zero third-party ad/MMP SDKs, zero IDFA / AD_ID, 100% UU No. 27/2022 (UU PDP) compliant.
 * - Captures inbound `?from_ad=...&utm_source=...` (plus Google Play `&referrer=` encoded strings)
 *   into first-party localStorage (`firstTouch` + `lastTouch`) and enriches consented analytics
 *   events + KAS Admin support/beta inquiries.
 */

export const UA_STORAGE_KEY = 'gibol.ua.attribution.v1';

const PARAM_KEYS = ['from_ad', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

function cleanToken(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9._:-]/g, '_')
    .slice(0, 80);
}

export function parseAttributionParams(search = '') {
  if (!search || typeof search !== 'string') return null;
  const rawSearch = search.startsWith('?') ? search.slice(1) : search;
  if (!rawSearch) return null;

  const params = new URLSearchParams(rawSearch);

  // Unpack Google Play Install Referrer (`?referrer=utm_source%3Dmeta_ads%26...`) when present
  const playReferrer = params.get('referrer');
  if (playReferrer) {
    try {
      const inner = new URLSearchParams(decodeURIComponent(playReferrer));
      for (const key of PARAM_KEYS) {
        if (!params.get(key) && inner.get(key)) {
          params.set(key, inner.get(key));
        }
      }
    } catch {
      // Ignore malformed referrer query
    }
  }

  const out = {};
  let found = false;
  for (const key of PARAM_KEYS) {
    const val = cleanToken(params.get(key));
    if (val) {
      out[key] = val;
      found = true;
    }
  }

  return found ? out : null;
}

function readStore(storage) {
  try {
    const target = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return null;
    const raw = target.getItem(UA_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStore(data, storage) {
  try {
    const target = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return;
    target.setItem(UA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Safari private mode / storage quota safe no-op
  }
}

export function captureInboundAttribution(search = '', options = {}) {
  const parsed = parseAttributionParams(search);
  if (!parsed) return getStoredAttribution(options.storage);

  const nowIso = new Date().toISOString();
  const touch = { ...parsed, capturedAt: nowIso };
  const existing = readStore(options.storage);

  const next = {
    firstTouch: existing?.firstTouch || touch,
    lastTouch: touch,
  };
  writeStore(next, options.storage);
  return next;
}

export function getStoredAttribution(storage) {
  return readStore(storage);
}

export function getAttributionEventProps(storage) {
  const stored = readStore(storage);
  const touch = stored?.lastTouch || stored?.firstTouch;
  if (!touch) return {};
  return {
    ...(touch.from_ad ? { ua_from_ad: touch.from_ad } : {}),
    ...(touch.utm_source ? { ua_source: touch.utm_source } : {}),
    ...(touch.utm_campaign ? { ua_campaign: touch.utm_campaign } : {}),
    ...(touch.utm_content ? { ua_content: touch.utm_content } : {}),
  };
}

export function resolveUtmSource(explicitUtm, storage) {
  const cleanExplicit = cleanToken(explicitUtm);
  if (cleanExplicit && cleanExplicit !== 'direct') return cleanExplicit;

  const stored = readStore(storage);
  const touch = stored?.lastTouch || stored?.firstTouch;
  if (!touch) return cleanExplicit || 'direct';

  const parts = [touch.utm_source, touch.utm_medium, touch.utm_content || touch.from_ad].filter(Boolean);
  return parts.length ? parts.join(':').slice(0, 120) : cleanExplicit || 'direct';
}
