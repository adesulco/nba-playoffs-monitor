import { describe, it, expect } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import handler, {
  config,
  resolveCheckoutCurrency,
  verifyStripeSignature,
  verifyMidtransSignature,
} from '../../billing.js';

describe('api/billing multi-currency & webhook verification', () => {
  it('disables automatic Vercel bodyParser so Stripe raw-body HMAC succeeds', () => {
    expect(config).toEqual({ api: { bodyParser: false } });
  });

  it('resolves IDR QRIS vs SGD/AUD/USD Stripe checkout channels accurately', () => {
    expect(resolveCheckoutCurrency({})).toEqual({
      currency: 'IDR',
      channel: 'qris',
      stripeCurrency: null,
    });
    expect(resolveCheckoutCurrency({ currency: 'IDR' })).toEqual({
      currency: 'IDR',
      channel: 'qris',
      stripeCurrency: null,
    });
    expect(resolveCheckoutCurrency({ currency: 'SGD' })).toEqual({
      currency: 'SGD',
      channel: 'stripe',
      stripeCurrency: 'sgd',
    });
    expect(resolveCheckoutCurrency({ currency: 'AUD' })).toEqual({
      currency: 'AUD',
      channel: 'stripe',
      stripeCurrency: 'aud',
    });
    expect(resolveCheckoutCurrency({ currency: 'USD' })).toEqual({
      currency: 'USD',
      channel: 'stripe',
      stripeCurrency: 'usd',
    });
  });

  it('verifies pretty-printed Stripe JSON raw bodies, multi-v1 rotation, and replay limits', () => {
    const secret = 'whsec_test_gibol_multi_currency';
    const prettyBody = '{\n  "id": "evt_123",\n  "type": "checkout.session.completed",\n  "data": {\n    "object": {\n      "currency": "sgd"\n    }\n  }\n}';
    const ts = 1796180000;
    const validSig = createHmac('sha256', secret).update(`${ts}.${prettyBody}`, 'utf8').digest('hex');

    // Multi-v1 header (rotated key + active key)
    const header = `t=${ts},v1=0000000000000000000000000000000000000000000000000000000000000000,v1=${validSig}`;
    expect(verifyStripeSignature(prettyBody, header, secret, ts + 45)).toEqual({
      ok: true,
      timestamp: ts,
    });

    // Re-serialized compact JSON would alter bytes and must fail
    const compactBody = JSON.stringify(JSON.parse(prettyBody));
    expect(verifyStripeSignature(compactBody, header, secret, ts + 45).ok).toBe(false);

    // Replay past 300s must fail
    expect(verifyStripeSignature(prettyBody, header, secret, ts + 301)).toEqual({
      ok: false,
      error: 'expired stripe-signature',
    });
  });

  it('verifies Midtrans SHA-512 QRIS settlement signatures', () => {
    const serverKey = 'SB-Mid-server-gibol-test';
    const order_id = 'gb-season_pass-M8KO2027-abc123-1a2b';
    const status_code = '200';
    const gross_amount = '79000.00';
    const signature_key = createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');

    expect(
      verifyMidtransSignature({ order_id, status_code, gross_amount, signature_key }, serverKey)
    ).toBe(true);
    expect(
      verifyMidtransSignature({ order_id, status_code, gross_amount: '99000.00', signature_key }, serverKey)
    ).toBe(false);
  });

  it('exposes regional currencies on GET ?_action=config', async () => {
    let statusCode = 0;
    let jsonPayload = null;
    const req = { method: 'GET', query: { _action: 'config' }, headers: {} };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        jsonPayload = body;
        return this;
      },
    };
    await handler(req, res);
    expect(statusCode).toBe(200);
    expect(jsonPayload?.ok).toBe(true);
    expect(jsonPayload?.currencies).toEqual(['IDR', 'SGD', 'AUD', 'USD']);
    expect(jsonPayload?.manual).toBe(true);
  });
});
