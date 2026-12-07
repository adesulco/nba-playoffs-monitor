/**
 * KasFooter4a — Gibol Product Footer with Subtle Bottom KAS Studio Signature.
 *
 * Matches sibling properties (Survei Bontot, Deep Bench, Pung Mahjong, Tanggal Tua):
 *   - Gibol owns the product identity across the main footer columns.
 *   - KAS Studio appears cleanly as a subtle bottom micro-signature (`TinyKasStudioMark` +
 *     `KAS Studio · South Jakarta`) while keeping full UU No. 27/2022 (UU PDP) compliance
 *     and the built-in Partner / Nobar / Mobile Closed Beta drawer (`admin.kasstudio.id`).
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogoLockup, TinyKasStudioMark } from './Logo4a.jsx';
import { IconCheck } from './icons4a.jsx';
import { submitKasBrandInquiry, KAS_GAME_BRAND_CONFIG } from '../../lib/kasAdminIntake.js';

export default function KasFooter4a({ lang = 'id' }) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('partner');
  const [platform, setPlatform] = useState('web');
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [storeAccountEmail, setStoreAccountEmail] = useState('');
  const [message, setMessage] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const needsStoreEmail = category === 'beta';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fullName.trim() || !workEmail.trim()) {
      setErr(tx('Please enter your name and email.', 'Mohon isi nama dan email kamu.'));
      return;
    }
    if (needsStoreEmail && !storeAccountEmail.trim()) {
      setErr(
        tx(
          'Please enter your Apple ID or Google Play email for closed beta seat activation.',
          'Mohon isi email Apple ID atau Google Play kamu untuk aktivasi kursi beta tertutup.'
        )
      );
      return;
    }
    setBusy(true);
    setErr('');
    const res = await submitKasBrandInquiry({
      category: category === 'beta' ? 'demo_access' : category === 'partner' ? 'partnership' : 'support',
      platform: category === 'beta' ? platform : 'web',
      fullName,
      workEmail,
      storeAccountEmail: needsStoreEmail ? storeAccountEmail : undefined,
      separateStoreEmail: needsStoreEmail && storeAccountEmail.trim().toLowerCase() !== workEmail.trim().toLowerCase(),
      marketingOptIn,
      utmSource: 'gibol-web-footer',
      message: message || (category === 'beta' ? `Closed beta seat request (${platform})` : 'Gibol inquiry'),
    });
    setBusy(false);
    if (!res.ok) {
      setErr(
        tx(
          `Could not reach the support desk right now. Email ${KAS_GAME_BRAND_CONFIG.supportAlias}.`,
          `Belum berhasil terhubung. Kamu juga bisa menghubungi ${KAS_GAME_BRAND_CONFIG.supportAlias}.`
        )
      );
      return;
    }
    setSent(true);
  }

  function openCategory(cat, plat = 'web') {
    setCategory(cat);
    setPlatform(plat);
    setSent(false);
    setErr('');
    setModalOpen(true);
  }

  return (
    <footer style={S.footer}>
      <div className="g4-footer-grid">
        {/* Column 1: Gibol Brand Identity */}
        <div style={S.colBrand}>
          <LogoLockup size={22} lang={lang} />
          <p style={S.brandDesc}>
            {tx(
              'Lock matchday score predictions in 15 seconds, simulate knockout playoff brackets, and rank full-season club tables with your private WhatsApp grup. 100% free, zero wagering.',
              'Kunci tebakan skor pekan ini dalam 15 detik, simulasikan bagan playoff, dan susun klasemen klub musim penuh bareng grup WhatsApp-mu. 100% gratis, murni adu akurasi.'
            )}
          </p>
        </div>

        {/* Column 2: Core Gibol Modes */}
        <div style={S.colLinks}>
          <div style={S.colTitle}>{tx('PLAY ON GIBOL', 'MAIN DI GIBOL')}</div>
          <Link to="/" style={S.link}>{tx('Today & Matchday Picks', 'Laga Hari Ini & Tebak Skor')}</Link>
          <Link to="/simulasi" style={S.link}>{tx('Playoff Bracket Studio', 'Simulasi Bagan Playoff')}</Link>
          <Link to="/tools" style={S.link}>{tx('Club Standings Predictors', 'Prediksi Klasemen Klub')}</Link>
          <Link to="/skor" style={S.link}>{tx('Live Scores & Schedule', 'Skor Live & Jadwal')}</Link>
          <Link to="/papan" style={S.link}>{tx('National Leaderboard', 'Papan Klasemen Nasional')}</Link>
          <Link to="/aturan" style={S.link}>{tx('How Points & Fair Play Work', 'Aturan Poin & Fair Play')}</Link>
        </div>

        {/* Column 3: Community, Watch-Parties & Support */}
        <div style={S.colLinks}>
          <div style={S.colTitle}>{tx('COMMUNITY & APPS', 'KOMUNITAS & APLIKASI')}</div>
          <Link to="/grup/baru" style={S.link}>{tx('Create a Private WhatsApp Grup', 'Buat Grup WhatsApp Baru')}</Link>
          <button type="button" onClick={() => openCategory('partner')} style={S.linkBtn}>
            {tx('Host a Cafe / Creator Watch-Party (Nobar)', 'Kolaborasi Grup Kafe / Nobar Resmi')}
          </button>
          <button type="button" onClick={() => openCategory('beta', 'ios_testflight')} style={S.linkBtn}>
            {tx('Join iOS & Android Mobile Beta', 'Daftar Aplikasi iOS & Android')}
          </button>
          <a href="/press" style={S.link}>{tx('Press & Creator Kit', 'Media & Creator Kit')}</a>
          <div style={S.legalInline}>
            <a href="/support" style={S.subLink}>{tx('Support', 'Bantuan')}</a>
            <span>·</span>
            <a href="/privacy.html" style={S.subLink}>{tx('Privacy (UU PDP)', 'Privasi (UU PDP)')}</a>
            <span>·</span>
            <Link to="/terms" style={S.subLink}>{tx('Terms', 'Ketentuan')}</Link>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Signature Bar — matches Deep Bench & Survei Bontot */}
      <div style={S.bottomBar}>
        <div style={S.signatureLeft}>
          <span>© {new Date().getFullYear()} <strong>Gibol</strong></span>
          <span style={S.dotSep}>·</span>
          <a
            href="https://kasstudio.id"
            target="_blank"
            rel="noreferrer"
            style={S.kasSignatureLink}
            title="KAS Studio · South Jakarta, Indonesia"
          >
            <TinyKasStudioMark height={9.5} fill="var(--g4-scarlet-soft, #FF5238)" />
            <span><strong>KAS Studio</strong> · South Jakarta</span>
          </a>
        </div>
        <div style={S.signatureRight}>
          <span>{KAS_GAME_BRAND_CONFIG.supportAlias}</span>
          <span style={S.dotSep}>·</span>
          <span>{tx('100% Free Social Sports', '100% Hiburan Olahraga Gratis')}</span>
        </div>
      </div>

      {modalOpen && (
        <div
          style={S.backdrop}
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={tx('Gibol Community & Beta Desk', 'Meja Komunitas & Bantuan Gibol')}
        >
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div>
                <div style={S.modalEyebrow}>GIBOL COMMUNITY DESK</div>
                <div style={S.modalTitle}>
                  {category === 'beta'
                    ? tx('Join Gibol Mobile Beta (iOS & Android)', 'Daftar Aplikasi Mobile Gibol')
                    : category === 'partner'
                    ? tx('Host a Cafe / Creator Watch-Party Pool', 'Kolaborasi Pool Nobar Kafe / Komunitas')
                    : tx('Contact Gibol Support', 'Hubungi Tim Bantuan Gibol')}
                </div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={S.closeBtn} aria-label={tx('Close', 'Tutup')}>
                ✕
              </button>
            </div>

            <div style={S.catRow}>
              {[
                { key: 'partner', label: tx('Watch-Party / Nobar', 'Partner / Nobar') },
                { key: 'beta', label: tx('iOS / Android App', 'Aplikasi Mobile') },
                { key: 'support', label: tx('Support', 'Bantuan') },
              ].map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => { setCategory(c.key); setSent(false); setErr(''); }}
                  style={{
                    ...S.catPill,
                    ...(category === c.key ? S.catPillActive : null),
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {sent ? (
              <div style={S.successBox}>
                <IconCheck size={18} />
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {tx('Request received!', 'Permohonan terkirim!')}
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.9 }}>
                    {tx(
                      `The Gibol team will reply from ${KAS_GAME_BRAND_CONFIG.supportAlias}.`,
                      `Tim Gibol akan membalas dari ${KAS_GAME_BRAND_CONFIG.supportAlias}.`
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={S.form}>
                <input
                  type="text"
                  required
                  placeholder={tx('Your name or community name', 'Nama lengkap atau nama komunitas')}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  style={S.input}
                />
                <input
                  type="email"
                  required
                  placeholder={tx('Contact email', 'Email kontak aktif')}
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  style={S.input}
                />
                {needsStoreEmail && (
                  <>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[
                        { key: 'ios_testflight', label: 'Apple TestFlight (iOS)' },
                        { key: 'android_play', label: 'Google Play Closed Testing' },
                      ].map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setPlatform(p.key)}
                          style={{
                            ...S.catPill,
                            flex: 1,
                            ...(platform === p.key ? S.catPillActive : null),
                          }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="email"
                      required
                      placeholder={
                        platform === 'ios_testflight'
                          ? tx('Your Apple ID email for TestFlight', 'Email Apple ID kamu untuk TestFlight')
                          : tx('Your Google Play email for Closed Testing', 'Email Google Play kamu untuk Closed Testing')
                      }
                      value={storeAccountEmail}
                      onChange={(e) => setStoreAccountEmail(e.target.value)}
                      style={S.input}
                    />
                  </>
                )}
                <textarea
                  rows={3}
                  placeholder={
                    category === 'partner'
                      ? tx('Tell us about your watch party, cafe, or community…', 'Ceritakan komunitas, kafe, atau agenda nobarmu…')
                      : tx('Optional details or device note…', 'Catatan tambahan atau tipe perangkat (opsional)…')
                  }
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ ...S.input, resize: 'vertical' }}
                />

                <label style={S.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                  />
                  <span>
                    {tx(
                      'Optional: notify me about major tournament updates (unchecked by default).',
                      'Opsional: kabari saya saat ada turnamen besar baru (tidak dicentang otomatis).'
                    )}
                  </span>
                </label>

                <div style={S.privacyNotice}>
                  {tx(
                    'Operated by KAS Studio (South Jakarta) via admin.kasstudio.id under Indonesia UU No. 27/2022 (UU PDP). Data erasure: privacy@kasstudio.id.',
                    'Dikelola oleh KAS Studio (Jakarta Selatan) melalui admin.kasstudio.id sesuai UU No. 27/2022 (UU PDP). Hak hapus data: privacy@kasstudio.id.'
                  )}
                </div>

                {err && <div style={S.errText}>{err}</div>}

                <button type="submit" disabled={busy} style={S.submitBtn}>
                  {busy ? tx('Sending…', 'Mengirim…') : tx('Send to Gibol Team →', 'Kirim ke Tim Gibol →')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}

const S = {
  footer: {
    marginTop: 40,
    paddingTop: 28,
    borderTop: '1px solid var(--g4-border)',
    color: 'var(--g4-text)',
  },
  colBrand: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  brandDesc: {
    font: '400 13px/1.6 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
    maxWidth: 420,
  },
  colLinks: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  colTitle: {
    font: '700 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.1em',
    color: 'var(--g4-muted)',
    marginBottom: 4,
  },
  link: {
    font: '500 13px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    textDecoration: 'none',
  },
  linkBtn: {
    appearance: 'none',
    border: 'none',
    background: 'none',
    padding: 0,
    textAlign: 'left',
    font: '600 13px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    cursor: 'pointer',
  },
  legalInline: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    font: '500 12px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-muted)',
  },
  subLink: {
    color: 'var(--g4-text-muted)',
    textDecoration: 'none',
  },
  bottomBar: {
    marginTop: 24,
    paddingTop: 14,
    borderTop: '1px solid var(--g4-border-soft)',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    font: '500 11.5px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-muted)',
  },
  signatureLeft: {
    display: 'inline-flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  signatureRight: {
    display: 'inline-flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  dotSep: {
    opacity: 0.45,
  },
  kasSignatureLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    color: 'var(--g4-text-muted)',
    textDecoration: 'none',
  },
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 120,
    background: 'rgba(8, 10, 15, 0.65)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 460,
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 16,
    padding: 20,
    boxShadow: 'var(--g4-shadow-elev)',
    color: 'var(--g4-text)',
  },
  modalHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  modalEyebrow: {
    font: '600 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.1em',
    color: 'var(--g4-accent)',
    marginBottom: 4,
  },
  modalTitle: {
    font: '700 18px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.02em',
  },
  closeBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    width: 30,
    height: 30,
    cursor: 'pointer',
    fontWeight: 600,
  },
  catRow: {
    display: 'flex',
    gap: 6,
    marginBottom: 14,
  },
  catPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text-muted)',
    borderRadius: 8,
    padding: '7px 11px',
    font: '600 12px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  catPillActive: {
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    borderColor: 'var(--g4-ink-block)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  input: {
    width: '100%',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 9,
    padding: '10px 12px',
    font: '500 13.5px/1.35 var(--g4-font-ui)',
    boxSizing: 'border-box',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    font: '500 11.5px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    cursor: 'pointer',
  },
  privacyNotice: {
    font: '500 11px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-muted)',
    background: 'var(--g4-bg)',
    borderRadius: 8,
    padding: '8px 10px',
  },
  errText: {
    font: '600 12px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-lose)',
  },
  submitBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: '12px 16px',
    font: '600 13.5px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  successBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    borderRadius: 10,
    padding: '14px',
  },
};
