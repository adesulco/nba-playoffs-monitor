/**
 * KasFooter4a — KAS Studio Ecosystem Footer & Central KAS Admin Intake Modal.
 *
 * Integrates Gibol (`KAS-11` · `id.kasstudio.gibol`) visibly and functionally
 * into the KAS Studio portfolio (`kasstudio.id` / `admin.kasstudio.id`):
 *   - Official KAS Studio attribution & UU No. 27/2022 (UU PDP) Data Controller
 *     disclosure (Jakarta Selatan, Indonesia)
 *   - Cross-portfolio links (`kasstudio.id`, `deepbench.id`)
 *   - Built-in Support, Partner Watch-Party (`Nobar`), & Monitored Mobile Beta
 *     (`iOS TestFlight` / `Android Closed Testing`) inquiry drawer wired directly
 *     to `submitKasBrandInquiry` -> `POST /api/public/inquiries` on `admin.kasstudio.id`
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogoLockup } from './Logo4a.jsx';
import { IconShield, IconCheck } from './icons4a.jsx';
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
          `Could not reach KAS Admin right now. You can also email ${KAS_GAME_BRAND_CONFIG.supportAlias}.`,
          `Belum berhasil terhubung ke KAS Admin. Kamu juga bisa menghubungi ${KAS_GAME_BRAND_CONFIG.supportAlias}.`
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
        {/* Column 1: Brand & KAS Studio Attribution */}
        <div style={S.colBrand}>
          <LogoLockup size={22} />
          <p style={S.brandDesc}>
            {tx(
              '100% free social sports prediction platform — playoff brackets, club standings predictors, and matchday score pools built for private WhatsApp grups.',
              'Platform prediksi olahraga sosial 100% gratis — simulasi bagan playoff, susun klasemen klub, dan adu tebak skor untuk grup WhatsApp.'
            )}
          </p>
          <div style={S.kasBadgeRow}>
            <IconShield size={14} />
            <span>
              {tx(
                'Published by KAS Studio · South Jakarta, Indonesia (KAS-11)',
                'Diterbitkan oleh KAS Studio · Jakarta Selatan, Indonesia (KAS-11)'
              )}
            </span>
          </div>
        </div>

        {/* Column 2: Product Surface Links */}
        <div style={S.colLinks}>
          <div style={S.colTitle}>{tx('GIBOL ARENA', 'ARENA GIBOL')}</div>
          <Link to="/simulasi" style={S.link}>{tx('Playoff Bracket Simulator', 'Simulasi Bagan Playoff')}</Link>
          <Link to="/tools" style={S.link}>{tx('Club Standings Predictors', 'Prediksi Klasemen Musim')}</Link>
          <Link to="/bagan" style={S.link}>{tx('Official Bracket Lock', 'Kunci Bagan Resmi')}</Link>
          <Link to="/papan" style={S.link}>{tx('National Leaderboard', 'Papan Nasional')}</Link>
          <Link to="/aturan" style={S.link}>{tx('Scoring & Fair Play Rules', 'Aturan Poin & Fair Play')}</Link>
        </div>

        {/* Column 3: KAS Studio Ecosystem, Partner Pools & Mobile Beta */}
        <div style={S.colLinks}>
          <div style={S.colTitle}>{tx('KAS STUDIO ECOSYSTEM', 'EKOSISTEM KAS STUDIO')}</div>
          <a href="https://kasstudio.id" target="_blank" rel="noreferrer" style={S.link}>
            {tx('KAS Studio Official Hub ↗', 'Beranda Resmi KAS Studio ↗')}
          </a>
          <a href="https://deepbench.id" target="_blank" rel="noreferrer" style={S.link}>
            {tx('Deep Bench · Daily Sports Trivia ↗', 'Deep Bench · Kuis Olahraga Harian ↗')}
          </a>
          <button type="button" onClick={() => openCategory('partner')} style={S.linkBtn}>
            {tx('Host a Verified Partner / Watch-Party Pool', 'Ajukan Grup Partner / Nobar Resmi')}
          </button>
          <button type="button" onClick={() => openCategory('beta', 'ios_testflight')} style={S.linkBtn}>
            {tx('Request iOS TestFlight / Android Beta', 'Daftar Beta Aplikasi iOS / Android')}
          </button>
          <div style={S.legalInline}>
            <a href="/privacy.html" style={S.subLink}>{tx('Privacy (UU PDP)', 'Privasi (UU PDP)')}</a>
            <span>·</span>
            <a href="/support.html" style={S.subLink}>{tx('Support Desk', 'Pusat Bantuan')}</a>
          </div>
        </div>
      </div>

      <div style={S.bottomBar}>
        <span>© {new Date().getFullYear()} KAS Studio (`id.kasstudio.gibol`). {tx('Zero real-money wagering — pure bragging rights.', 'Tanpa uang asli — murni adu gengsi olahraga.')}</span>
        <span>{KAS_GAME_BRAND_CONFIG.supportAlias} · {KAS_GAME_BRAND_CONFIG.privacyAlias}</span>
      </div>

      {modalOpen && (
        <div
          style={S.backdrop}
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={tx('KAS Studio Inquiry Desk', 'Meja Layanan KAS Studio')}
        >
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div>
                <div style={S.modalEyebrow}>KAS STUDIO DESK · KAS-11</div>
                <div style={S.modalTitle}>
                  {category === 'beta'
                    ? tx('Request Mobile Closed Beta Seat', 'Daftar Kursi Beta Aplikasi Mobile')
                    : category === 'partner'
                    ? tx('Verified Partner / Watch-Party Pool', 'Ajukan Grup Partner / Nobar Resmi')
                    : tx('Contact Gibol Support', 'Hubungi Tim Bantuan Gibol')}
                </div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={S.closeBtn} aria-label={tx('Close', 'Tutup')}>
                ✕
              </button>
            </div>

            <div style={S.catRow}>
              {[
                { key: 'partner', label: tx('Partner / Nobar', 'Partner / Nobar') },
                { key: 'beta', label: tx('Mobile Beta', 'Beta iOS / Android') },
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
                    {tx('Received by KAS Admin!', 'Terkirim ke KAS Admin!')}
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.9 }}>
                    {tx(
                      `Our team will reply from ${KAS_GAME_BRAND_CONFIG.supportAlias}.`,
                      `Tim kami akan membalas dari ${KAS_GAME_BRAND_CONFIG.supportAlias}.`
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
                      ? tx('Tell us about your watch party, brand, or community…', 'Ceritakan komunitas, acara nobar, atau kolaborasi kamu…')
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
                      'Optional: notify me about new KAS Studio sports & social releases (unchecked by default).',
                      'Opsional: kabari saya saat ada rilis baru dari KAS Studio (tidak dicentang secara bawaan).'
                    )}
                  </span>
                </label>

                <div style={S.privacyNotice}>
                  {tx(
                    'Managed by KAS Studio (South Jakarta) via admin.kasstudio.id under Indonesia UU No. 27/2022 (UU PDP). Data erasure: privacy@kasstudio.id.',
                    'Dikelola oleh KAS Studio (Jakarta Selatan) di admin.kasstudio.id sesuai UU No. 27/2022 (UU PDP). Hak hapus data: privacy@kasstudio.id.'
                  )}
                </div>

                {err && <div style={S.errText}>{err}</div>}

                <button type="submit" disabled={busy} style={S.submitBtn}>
                  {busy
                    ? tx('Sending…', 'Mengirim…')
                    : tx('Send to Gibol · KAS Studio →', 'Kirim ke Gibol · KAS Studio →')}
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
    marginTop: 32,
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
    font: '400 13px/1.55 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
    maxWidth: 420,
  },
  kasBadgeRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    font: '600 11.5px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  colLinks: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  colTitle: {
    font: '600 10.5px/1 var(--g4-font-mono)',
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
    justifyContent: 'space-between',
    gap: 8,
    font: '500 11.5px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-muted)',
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
