#!/usr/bin/env node
/**
 * verify-auth-billing-config.mjs — Read-only readiness probe for Wave A2:
 *   1. Live `/api/billing?_action=config` (Midtrans IDR QRIS + Stripe SGD/AUD/USD + Manual fallback)
 *   2. Resend Custom SMTP DNS on `gibol.co` (`resend._domainkey.gibol.co` TXT & `send.gibol.co` MX)
 *   3. Live `/auth/callback` & `/masuk` HTTP 200 reachability on `www.gibol.co`
 *
 * Exits 0 in advisory mode by default; pass `--strict` once all external keys
 * are configured before paid tournament rollout.
 */
import { resolveTxt, resolveMx } from 'node:dns/promises';

const strict = process.argv.includes('--strict');
const SITE = process.env.GIBOL_SITE_URL || 'https://www.gibol.co';

async function checkDns() {
  let dkimOk = false;
  let mxOk = false;
  try {
    const txt = await resolveTxt('resend._domainkey.gibol.co');
    dkimOk = txt.flat().some((v) => v.includes('p='));
  } catch {}
  try {
    const mx = await resolveMx('send.gibol.co');
    mxOk = mx.some((r) => String(r.exchange || '').includes('amazonses.com'));
  } catch {}
  return { dkimOk, mxOk };
}

async function main() {
  const billingRes = await fetch(`${SITE}/api/billing?_action=config`);
  const billing = await billingRes.json().catch(() => ({}));
  const callbackRes = await fetch(`${SITE}/auth/callback`, { redirect: 'manual' });
  const masukRes = await fetch(`${SITE}/masuk`, { redirect: 'manual' });
  const dns = await checkDns();

  const checks = [
    {
      label: 'Auth routes reachable (/masuk & /auth/callback)',
      ok: masukRes.status === 200 && callbackRes.status === 200,
      required: true,
      detail: `/masuk=${masukRes.status}, /auth/callback=${callbackRes.status}`,
    },
    {
      label: 'Multi-currency billing endpoint (/api/billing?_action=config)',
      ok: billing?.ok === true && Array.isArray(billing?.currencies) && billing.currencies.length === 4,
      required: true,
      detail: `currencies=${JSON.stringify(billing?.currencies || [])} manual=${Boolean(billing?.manual)}`,
    },
    {
      label: 'Resend DNS on gibol.co (resend._domainkey TXT + send MX)',
      ok: dns.dkimOk && dns.mxOk,
      required: strict,
      detail: `dkim=${dns.dkimOk ? 'verified' : 'pending_godaddy_dns'} mx=${dns.mxOk ? 'verified' : 'pending_godaddy_dns'}`,
    },
    {
      label: 'Midtrans Snap QRIS key (MIDTRANS_SERVER_KEY)',
      ok: billing?.midtrans === true,
      required: strict,
      detail: billing?.midtrans ? 'live' : 'manual_receipt_fallback_active',
    },
    {
      label: 'Stripe Checkout key (STRIPE_SECRET_KEY · SGD/AUD/USD)',
      ok: billing?.stripe === true,
      required: strict,
      detail: billing?.stripe ? 'live' : 'manual_receipt_fallback_active',
    },
  ];

  let failedRequired = 0;
  for (const c of checks) {
    const badge = c.ok ? '✓' : (c.required ? '✗' : '○');
    console.log(` ${badge}  ${c.label.padEnd(58)} ${c.detail}`);
    if (!c.ok && c.required) failedRequired += 1;
  }

  if (failedRequired > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
