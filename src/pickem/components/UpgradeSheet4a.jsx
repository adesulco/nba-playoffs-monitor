/**
 * UpgradeSheet4a — Regional Multi-Currency Playoff Pass & Lifetime Checkout
 * (v0.91.0 Decision P7a + Wave 0 ID/SG/AU/Global Currencies).
 *
 *   - Supports Domestic `IDR` (`QRIS / Midtrans Snap`), Singapore `SGD`,
 *     Australia `AUD`, and Global Diaspora `USD` (`Stripe Checkout`).
 *   - Defaults automatically to the user's active regional currency (`IDR` for
 *     `WIB/WITA/WIT`, `SGD` for `SGT`, `AUD` for `AEST/AEDT`, `USD` otherwise)
 *     and lets commissioners switch currency in 1 tap.
 *   - During Jan M8 Beta (before gateway KYB env keys are set), falls back
 *     gracefully to an instant Manual confirmation receipt carrying `order_id`
 *     + `grupCode` + formatted nominal (approved in 1 tap from `/ops`).
 */
import { useContext, useEffect, useState } from 'react';
import {
  PRICING,
  SUPPORTED_CURRENCIES,
  CURRENCY_META,
  normalizeCurrency,
  resolveUserCurrency,
  formatTierPrice,
} from '../pricing.js';
import { createBillingOrder } from '../api.js';
import { AppContext } from '../../lib/AppContext.jsx';
import { evUpgradeView, evUpgradeStart } from '../../lib/pickemEvents.js';
import { IconCheck, IconCopy } from './icons4a.jsx';

export default function UpgradeSheet4a({
  open,
  onClose,
  grupName,
  grupCode = '',
  competition = '',
  lang = 'id',
  trigger = 'cap',
}) {
  const appCtx = useContext(AppContext);
  const tx = (en, id) => (lang === 'id' ? id : en);
  const [selected, setSelected] = useState('season_pass');
  const [localCurrency, setLocalCurrency] = useState(() => resolveUserCurrency());
  const activeCurrency = normalizeCurrency(appCtx?.currency || localCurrency);

  const selectCurrency = (nextCurr) => {
    const norm = normalizeCurrency(nextCurr);
    setLocalCurrency(norm);
    appCtx?.setCurrency?.(norm);
  };

  const [busy, setBusy] = useState(false);
  const [manualReceipt, setManualReceipt] = useState(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (open) {
      evUpgradeView(trigger);
      setManualReceipt(null);
      setErr(null);
    }
  }, [open, trigger]);

  if (!open) return null;

  const tiers = [PRICING.season, PRICING.lifetime];
  const chosenSpec = selected === 'lifetime' ? PRICING.lifetime : PRICING.season;
  const meta = CURRENCY_META[activeCurrency] || CURRENCY_META.IDR;
  const channel = meta.channel;
  const chosenPriceLabel = formatTierPrice(chosenSpec, activeCurrency);

  const handleCheckout = async () => {
    if (busy) return;
    evUpgradeStart(trigger);
    setBusy(true);
    setErr(null);
    const res = await createBillingOrder({
      product: selected,
      competition: selected === 'lifetime' ? null : (competition || 'M8-KO-2027'),
      league_code: grupCode,
      channel,
      currency: activeCurrency,
    });
    setBusy(false);

    if (!res?.ok) {
      setErr(String(res?.error || tx('Could not start checkout', 'Gagal memulai pemesanan')));
      return;
    }
    if (res.redirect_url) {
      window.location.href = res.redirect_url;
      return;
    }
    if (res.manual) {
      setManualReceipt(res);
    }
  };

  const summaryText = manualReceipt
    ? `Upgrade Gibol ${chosenSpec.label.id} · Grup: ${grupName || '-'} (Kode: ${grupCode || '-'}) · Order: ${manualReceipt.order_id} · Nominal: ${manualReceipt.formatted_amount || chosenPriceLabel}`
    : '';

  const copyReceipt = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  return (
    <div role="dialog" aria-modal="true" style={S.backdrop} onClick={onClose}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()}>
        <div style={S.topRow}>
          <span style={S.eyebrow}>{tx('GRUP IS FULL', 'GRUP PENUH')}</span>
          <div style={S.currSwitch} role="group" aria-label={tx('Currency', 'Mata uang')}>
            {SUPPORTED_CURRENCIES.map((curr) => {
              const cMeta = CURRENCY_META[curr];
              const isOn = activeCurrency === curr;
              return (
                <button
                  key={curr}
                  type="button"
                  onClick={() => selectCurrency(curr)}
                  style={{ ...S.currBtn, ...(isOn ? S.currBtnOn : {}) }}
                >
                  {cMeta.pillLabel}
                </button>
              );
            })}
          </div>
        </div>

        <h2 style={S.title}>
          {tx(
            `${grupName || 'Your grup'} reached ${PRICING.freeMembers} members.`,
            `${grupName || 'Grupmu'} sudah mencapai ${PRICING.freeMembers} anggota.`
          )}
        </h2>
        <p style={S.body}>
          {tx(
            'Unlock unlimited members for your whole WhatsApp grup. Waiting members keep their spot.',
            'Buka batas anggota tanpa kuota buat satu tongkrongan WhatsApp. Anggota yang menunggu langsung masuk.'
          )}
        </p>

        {!manualReceipt ? (
          <>
            <div style={S.tiers}>
              {tiers.map((t) => {
                const isOn = selected === t.product;
                const priceLabel = formatTierPrice(t, activeCurrency);
                return (
                  <button
                    key={t.product}
                    type="button"
                    onClick={() => setSelected(t.product)}
                    style={{
                      ...S.tier,
                      ...(isOn ? S.tierOn : {}),
                    }}
                  >
                    <div style={S.tierName}>{t.label[lang] || t.label.id}</div>
                    <div style={S.tierPrice}>{priceLabel}</div>
                    <div style={S.tierPer}>{t.per[lang] || t.per.id}</div>
                  </button>
                );
              })}
            </div>

            {err && <p style={S.err}>{err}</p>}

            <button
              type="button"
              disabled={busy}
              onClick={handleCheckout}
              style={{ ...S.cta, opacity: busy ? 0.6 : 1 }}
            >
              {busy
                ? tx('Preparing…', 'Menyiapkan…')
                : activeCurrency === 'IDR'
                  ? tx(`Upgrade via QRIS (${chosenPriceLabel}) →`, `Aktifkan via QRIS (${chosenPriceLabel}) →`)
                  : tx(
                      `Continue via ${meta.methodLabel.en} (${chosenPriceLabel}) →`,
                      `Lanjut via ${meta.methodLabel.id} (${chosenPriceLabel}) →`
                    )}
            </button>
          </>
        ) : (
          <div style={S.manualBox}>
            <div style={S.manualTitle}>
              {tx('Instant Beta Activation Ready', 'Kode Aktivasi Cepat Siap')}
            </div>
            <p style={S.manualText}>
              {tx(
                'Copy your grup upgrade code below to complete confirmation. Your grup unlocks immediately upon confirmation.',
                'Salin detail kode grup di bawah untuk konfirmasi cepat. Batas anggota grupmu langsung terbuka begitu dikonfirmasi.'
              )}
            </p>
            <div style={S.codeBox}>{summaryText}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={copyReceipt} style={{ ...S.cta, flex: 1, padding: '12px 14px', fontSize: 13 }}>
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}{' '}
                {copied ? tx('Copied!', 'Tersalin!') : tx('Copy Upgrade Code', 'Salin Kode Upgrade')}
              </button>
              {manualReceipt.order_url && (
                <a
                  href={`${manualReceipt.order_url}${manualReceipt.order_url.includes('?') ? '&' : '?'}text=${encodeURIComponent(summaryText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={S.waBtn}
                >
                  WhatsApp →
                </a>
              )}
            </div>
          </div>
        )}

        <button type="button" onClick={onClose} style={S.close}>
          {tx('Not now', 'Nanti saja')}
        </button>
      </div>
    </div>
  );
}

const S = {
  backdrop: { position: 'fixed', inset: 0, background: 'rgba(23,19,16,0.58)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 65 },
  sheet: { width: '100%', maxWidth: 480, background: 'var(--g4-bg)', color: 'var(--g4-text)', borderRadius: '18px 18px 0 0', padding: '18px var(--g4-gutter) 26px', boxSizing: 'border-box', fontFamily: 'var(--g4-font-ui)' },
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  eyebrow: { font: '700 10px/1 var(--g4-font-ui)', letterSpacing: '0.6px', color: 'var(--g4-accent)' },
  currSwitch: { display: 'inline-flex', border: '1px solid var(--g4-text)', borderRadius: 999, padding: 2, gap: 2 },
  currBtn: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)', font: '700 10px/1 var(--g4-font-ui)', padding: '4px 7px', borderRadius: 999, cursor: 'pointer', whiteSpace: 'nowrap' },
  currBtnOn: { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)' },
  title: { font: '800 20px/1.15 var(--g4-font-display)', margin: '8px 0 6px' },
  body: { font: '500 13px/1.45 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: '0 0 14px' },
  tiers: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 },
  tier: { appearance: 'none', textAlign: 'left', background: 'var(--g4-surface)', color: 'var(--g4-text)', border: '1.5px solid var(--g4-border)', borderRadius: 'var(--g4-radius-card)', padding: '12px', cursor: 'pointer' },
  tierOn: { borderColor: 'var(--g4-scarlet)', boxShadow: 'inset 0 0 0 1px var(--g4-scarlet)' },
  tierName: { font: '700 12px/1.1 var(--g4-font-ui)' },
  tierPrice: { font: '800 20px/1.1 var(--g4-font-display)', margin: '6px 0 3px' },
  tierPer: { font: '500 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  cta: { appearance: 'none', border: 'none', width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textAlign: 'center', textDecoration: 'none', background: 'var(--g4-scarlet)', color: '#fff', font: '700 14px/1 var(--g4-font-ui)', padding: '15px 16px', borderRadius: 'var(--g4-radius-pill)', cursor: 'pointer', boxSizing: 'border-box' },
  manualBox: { background: 'var(--g4-surface)', border: '1.5px solid var(--g4-text)', borderRadius: 'var(--g4-radius-card)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 },
  manualTitle: { font: '800 15px/1.15 var(--g4-font-display)' },
  manualText: { font: '500 12px/1.4 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
  codeBox: { font: '600 11px/1.4 var(--g4-font-ui)', background: 'var(--g4-bg)', border: '1px dashed var(--g4-border)', borderRadius: 8, padding: '8px 10px', wordBreak: 'break-word' },
  waBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', border: '1.5px solid var(--g4-text)', color: 'var(--g4-text)', borderRadius: 999, padding: '10px 14px', font: '700 12px/1 var(--g4-font-ui)', whiteSpace: 'nowrap' },
  err: { font: '600 12px/1.3 var(--g4-font-ui)', color: 'var(--g4-scarlet)', margin: '0 0 8px' },
  close: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)', font: '700 13px/1 var(--g4-font-ui)', padding: 12, width: '100%', cursor: 'pointer' },
};
