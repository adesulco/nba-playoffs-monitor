/**
 * /api/billing — Regional Multi-Currency Checkout:
 *   - Midtrans Snap QRIS (`IDR` Domestic)
 *   - Stripe Checkout (`SGD` Singapore · `AUD` Australia · `USD` Global Diaspora)
 *   - Graceful Manual Receipt Fallback (v0.91.0 Decision P7a + Wave 0 Regional Currencies)
 *
 * Stays a single Node function (zero extra Vercel function slots, zero npm deps):
 *   GET  ?_action=config        → { ok, midtrans, stripe, manual: true, currencies }
 *   POST ?_action=create-order  → { product, competition?, league_code?, channel?: 'qris'|'stripe', currency?: 'IDR'|'SGD'|'AUD'|'USD' }
 *     - When MIDTRANS_SERVER_KEY is set & channel='qris' (IDR) → Midtrans Snap redirect_url
 *     - When STRIPE_SECRET_KEY is set   & channel='stripe'     → Stripe Checkout Session url (sgd / aud / usd)
 *     - Otherwise (e.g. Jan M8 Beta)                           → { ok: true, manual: true, order_id, currency, amount }
 *   POST ?_action=webhook       → Midtrans SHA-512 OR Stripe HMAC-SHA256 notification
 *   GET  ?_action=status        → Check entitlement by order_id
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getSupabaseAdmin, getUserFromAuthHeader } from './_lib/supabaseAdmin.js';
import {
  PRICING,
  SUPPORTED_CURRENCIES,
  normalizeCurrency,
  getTierAmount,
  getStripeUnitAmount,
  formatPrice,
} from '../src/pickem/pricing.js';

const MIDTRANS_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const IS_PRODUCTION = process.env.MIDTRANS_ENV === 'production';
const SNAP_URL = IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/v1/transactions'
  : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const STRIPE_TOLERANCE_SEC = 300;
const SITE = 'https://www.gibol.co';

// Disable Vercel's automatic JSON parser so Stripe webhook HMAC-SHA256 can
// verify the exact byte-for-byte raw HTTP payload (pretty-printed JSON).
export const config = {
  api: {
    bodyParser: false,
  },
};

const PRODUCTS = {
  season_pass: PRICING.season,
  lifetime: PRICING.lifetime,
  gibol_plus: PRICING.plus,
};

/**
 * Pure resolver for currency & payment channel from request body.
 * Exported for unit testing without network/Supabase mocks.
 */
export function resolveCheckoutCurrency(body = {}) {
  const rawCurr = body?.currency ? String(body.currency).trim().toUpperCase() : '';
  const hasExplicitCurrency = SUPPORTED_CURRENCIES.includes(rawCurr);
  if (hasExplicitCurrency) {
    if (rawCurr === 'IDR' && body?.channel !== 'stripe') {
      return { currency: 'IDR', channel: 'qris', stripeCurrency: null };
    }
    const stripeCurr = rawCurr === 'IDR' ? 'USD' : rawCurr;
    return { currency: stripeCurr, channel: 'stripe', stripeCurrency: stripeCurr.toLowerCase() };
  }
  if (body?.channel === 'stripe') {
    return { currency: 'USD', channel: 'stripe', stripeCurrency: 'usd' };
  }
  return { currency: 'IDR', channel: 'qris', stripeCurrency: null };
}

const CAPACITOR_ORIGINS = new Set([
  'https://www.gibol.co',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
]);

export default async function handler(req, res) {
  const origin = req.headers?.origin || req.headers?.Origin || '';
  if (origin && CAPACITOR_ORIGINS.has(origin) && typeof res.setHeader === 'function') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, stripe-signature');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  const action = String(req.query?._action || '').trim().toLowerCase();
  switch (action) {
    case 'config':
      return res.status(200).json({
        ok: true,
        midtrans: !!MIDTRANS_KEY,
        stripe: !!STRIPE_KEY,
        manual: true,
        currencies: SUPPORTED_CURRENCIES,
        order_url: PRICING.orderUrl || null,
      });
    case 'create-order':
      return createOrder(req, res);
    case 'webhook':
      return webhook(req, res);
    case 'status':
      return status(req, res);
    default:
      return res.status(400).json({
        error: 'unknown_action',
        allowed: ['config', 'create-order', 'webhook', 'status'],
      });
  }
}

function makeOrderId(product, competition) {
  const comp = (competition || 'all').replace(/[^A-Za-z0-9]/g, '').slice(0, 20);
  return `gb-${product}-${comp}-${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`;
}

function parseOrderId(orderId) {
  const m = /^gb-(season_pass|lifetime|gibol_plus)-([A-Za-z0-9]+)-[0-9a-z]+-[0-9a-f]{4}$/.exec(String(orderId || ''));
  if (!m) return null;
  return { product: m[1], competition: m[2] === 'all' ? null : m[2] };
}

async function activateEntitlement(admin, { userId, product, competition, provider, providerRef }) {
  const expires = product === 'gibol_plus' ? new Date(Date.now() + 31 * 86400000).toISOString() : null;
  const { data, error } = await admin
    .from('entitlements')
    .upsert({
      user_id: userId,
      product,
      competition: competition || null,
      provider,
      provider_ref: providerRef,
      expires_at: expires,
    }, { onConflict: 'provider,provider_ref' })
    .select('id, user_id, product, competition')
    .single();
  if (error) return { ok: false, error: error.message };

  if (product !== 'gibol_plus') {
    let q = admin
      .from('leagues')
      .update({ tier: product === 'lifetime' ? 'lifetime' : 'season' })
      .eq('owner_id', userId);
    if (data.competition) q = q.eq('competition', data.competition);
    await q;
  }
  return { ok: true, entitlement: data };
}

async function createOrder(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const user = await getUserFromAuthHeader(req.headers.authorization || req.headers.Authorization);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const body = await parseBody(req);
  const spec = body && PRODUCTS[body.product];
  if (!spec) {
    return res.status(400).json({ error: `product must be one of: ${Object.keys(PRODUCTS).join(', ')}` });
  }
  const competition = spec.product === 'lifetime' ? null : (String(body.competition || '').trim() || null);
  if (spec.product === 'season_pass' && !competition) {
    return res.status(400).json({ error: 'competition required for a season pass' });
  }
  const { currency, channel, stripeCurrency } = resolveCheckoutCurrency(body);
  const leagueCode = String(body.league_code || '').trim();
  const order_id = makeOrderId(spec.product, competition);
  const returnPath = leagueCode ? `/grup/${encodeURIComponent(leagueCode)}?upgraded=1` : `/profil?order=${order_id}`;

  // ── Path A: Stripe Regional Checkout (SGD / AUD / USD) ─────────────────────
  if (channel === 'stripe' && STRIPE_KEY) {
    const unitAmount = getStripeUnitAmount(spec, currency);
    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set('client_reference_id', order_id);
    form.set('success_url', `${SITE}${returnPath}`);
    form.set('cancel_url', `${SITE}${leagueCode ? `/grup/${encodeURIComponent(leagueCode)}` : '/'}`);
    if (user.email) form.set('customer_email', user.email);
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', stripeCurrency || 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(unitAmount));
    form.set('line_items[0][price_data][product_data][name]', `Gibol ${spec.label.en}`);
    form.set('metadata[order_id]', order_id);
    form.set('metadata[user_id]', user.id);
    form.set('metadata[product]', spec.product);
    form.set('metadata[competition]', competition || '');
    form.set('metadata[currency]', normalizeCurrency(currency, 'USD'));

    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${STRIPE_KEY}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data?.url) {
      return res.status(502).json({ error: 'stripe', detail: data?.error?.message || r.status });
    }
    return res.status(200).json({
      ok: true,
      provider: 'stripe',
      currency,
      order_id,
      redirect_url: data.url,
    });
  }

  // ── Path B: Midtrans Snap QRIS (IDR Domestic) ──────────────────────────────
  if (channel === 'qris' && MIDTRANS_KEY) {
    const payload = {
      transaction_details: { order_id, gross_amount: spec.amount },
      item_details: [{ id: spec.product, price: spec.amount, quantity: 1, name: `Gibol ${spec.label.en}` }],
      customer_details: { email: user.email || undefined },
      custom_field1: competition || '',
      custom_field2: user.id,
      callbacks: { finish: `${SITE}${returnPath}` },
    };
    const r = await fetch(SNAP_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: `Basic ${Buffer.from(`${MIDTRANS_KEY}:`).toString('base64')}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(502).json({ error: 'midtrans', detail: data?.error_messages || data?.status_message || r.status });
    }
    return res.status(200).json({
      ok: true,
      provider: 'midtrans',
      currency: 'IDR',
      order_id,
      token: data.token,
      redirect_url: data.redirect_url,
    });
  }

  // ── Path C: Graceful Manual Stopgap (Jan M8 Beta before gateway KYB) ───────
  const regionalAmount = getTierAmount(spec, currency);
  return res.status(200).json({
    ok: true,
    provider: 'manual',
    manual: true,
    order_id,
    currency,
    amount: regionalAmount,
    formatted_amount: formatPrice(regionalAmount, currency),
    amount_idr: spec.amount,
    amount_usd: spec.usdAmount,
    order_url: PRICING.orderUrl || null,
  });
}

/**
 * Verify Stripe `Stripe-Signature` header (`t=...,v1=...[,v1=...]`) against
 * exact raw UTF-8 body bytes with ±300s replay protection.
 */
export function verifyStripeSignature(rawBody, sigHeader, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (!secret || !sigHeader || typeof rawBody !== 'string') {
    return { ok: false, error: 'invalid stripe-signature' };
  }
  let timestamp = null;
  const v1Sigs = [];
  for (const token of String(sigHeader).split(',')) {
    const eq = token.indexOf('=');
    if (eq === -1) continue;
    const k = token.slice(0, eq).trim();
    const v = token.slice(eq + 1).trim();
    if (k === 't') timestamp = Number(v);
    else if (k === 'v1' && v) v1Sigs.push(v);
  }
  if (!Number.isFinite(timestamp) || v1Sigs.length === 0) {
    return { ok: false, error: 'invalid stripe-signature' };
  }
  if (Math.abs(nowSec - timestamp) > STRIPE_TOLERANCE_SEC) {
    return { ok: false, error: 'expired stripe-signature' };
  }
  const expectedHex = createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const matched = v1Sigs.some((sig) => {
    const cand = Buffer.from(sig, 'utf8');
    return cand.length === expectedBuf.length && timingSafeEqual(expectedBuf, cand);
  });
  return matched ? { ok: true, timestamp } : { ok: false, error: 'bad stripe signature' };
}

/**
 * Verify Midtrans SHA-512 notification signature (`order_id + status_code + gross_amount + serverKey`).
 */
export function verifyMidtransSignature(payload, serverKey) {
  if (!serverKey || !payload?.order_id || !payload?.status_code || payload?.gross_amount == null || !payload?.signature_key) {
    return false;
  }
  const expected = createHash('sha512')
    .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(payload.signature_key), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

async function webhook(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawBody = await readRawBody(req);
  const stripeSig = req.headers['stripe-signature'];
  if (stripeSig && STRIPE_WEBHOOK_SECRET) {
    const check = verifyStripeSignature(rawBody, stripeSig, STRIPE_WEBHOOK_SECRET);
    if (!check.ok) {
      const code = check.error === 'invalid stripe-signature' ? 400 : 401;
      return res.status(code).json({ error: check.error });
    }
    const evt = parseJsonString(rawBody);
    if (evt?.type !== 'checkout.session.completed') {
      return res.status(200).json({ ok: true, ignored: evt?.type });
    }
    const md = evt?.data?.object?.metadata || {};
    if (!md.user_id || !md.product) return res.status(400).json({ error: 'missing stripe metadata' });
    const out = await activateEntitlement(getSupabaseAdmin(), {
      userId: md.user_id,
      product: md.product,
      competition: md.competition || null,
      provider: 'stripe',
      providerRef: md.order_id || evt.data.object.id,
    });
    if (!out.ok) return res.status(500).json({ error: out.error });
    return res.status(200).json({ ok: true, entitlement: out.entitlement });
  }

  if (!MIDTRANS_KEY) return res.status(503).json({ error: 'billing_not_configured' });
  const n = parseJsonString(rawBody);
  if (!n?.order_id || !n?.status_code || n?.gross_amount == null || !n?.signature_key) {
    return res.status(400).json({ error: 'malformed notification' });
  }
  if (!verifyMidtransSignature(n, MIDTRANS_KEY)) {
    return res.status(401).json({ error: 'bad signature' });
  }

  const parsed = parseOrderId(n.order_id);
  if (!parsed) return res.status(400).json({ error: 'unknown order_id grammar' });
  const settled = ['settlement', 'capture'].includes(n.transaction_status) && (n.fraud_status == null || n.fraud_status === 'accept');
  const userId = n.custom_field2 || null;
  if (!settled) return res.status(200).json({ ok: true, ignored: n.transaction_status });
  if (!userId) return res.status(400).json({ error: 'notification carries no user (custom_field2)' });

  const out = await activateEntitlement(getSupabaseAdmin(), {
    userId,
    product: parsed.product,
    competition: n.custom_field1 || parsed.competition,
    provider: 'midtrans',
    providerRef: n.order_id,
  });
  if (!out.ok) return res.status(500).json({ error: out.error });
  return res.status(200).json({ ok: true, entitlement: out.entitlement });
}

async function status(req, res) {
  const user = await getUserFromAuthHeader(req.headers.authorization || req.headers.Authorization);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  const orderId = String(req.query?.order_id || '').trim();
  if (!orderId) return res.status(400).json({ error: 'order_id required' });
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from('entitlements')
    .select('id, product, competition, expires_at, created_at')
    .eq('user_id', user.id)
    .eq('provider_ref', orderId)
    .maybeSingle();
  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).json({ ok: true, entitlement: data || null });
}

function parseJsonString(raw) {
  if (raw && typeof raw === 'object') return raw;
  try { return JSON.parse(raw || '{}'); } catch { return null; }
}

async function readRawBody(req) {
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  return '';
}

async function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRawBody(req);
  return parseJsonString(raw);
}
