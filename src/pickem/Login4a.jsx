/**
 * /masuk (alias /login) — Gibol × KAS Studio Passwordless Sign-In (v2.0.0).
 */
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { isGoogleAuthEnabled, sendMagicLink, signInWithGoogle } from './api.js';
import Logo4a, { LogoLockup } from './components/Logo4a.jsx';
import { WebMasthead4a } from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import { IconChevronLeft } from './components/icons4a.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export default function Login4a() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const { lang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const rawNext = search.get('next') || '/';
  const next = /^\/(?![/\\])/.test(rawNext) ? rawNext : '/';

  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState(search.get('msg') || null);

  useEffect(() => {
    let alive = true;
    isGoogleAuthEnabled().then((ok) => {
      if (alive) setGoogleReady(Boolean(ok));
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleGoogle = async () => {
    if (oauthBusy || sending) return;
    setOauthBusy(true);
    setErr(null);
    const res = await signInWithGoogle({ next });
    if (!res?.ok) {
      setOauthBusy(false);
      setErr(String(res?.error || tx('Google sign-in unavailable right now', 'Masuk Google belum siap saat ini')));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const addr = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
      setErr(tx('Please enter a valid email address.', 'Mohon masukkan alamat email yang valid.'));
      return;
    }
    setSending(true);
    setErr(null);
    const res = await sendMagicLink({ email: addr, next });
    setSending(false);
    if (!res?.ok) setErr(String(res?.error || tx('Could not send the link', 'Gagal kirim link')));
    else setSent(true);
  };

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO
        title={tx('Sign in · Gibol | KAS Studio', 'Masuk · Gibol | KAS Studio')}
        description={tx('Sign in to Gibol — 1-tap Google or email link, no password.', 'Masuk ke Gibol — 1-tap Google atau link email, tanpa password.')}
        noindex
      />
      <WebMasthead4a />
      <header className="g4-mobile-only-header" style={S.header}>
        <button type="button" onClick={() => navigate(-1)} aria-label={tx('Back', 'Kembali')} style={S.back}>
          <IconChevronLeft size={20} />
        </button>
        <Logo4a size={13} />
      </header>

      <div className="g4-body" style={S.body}>
        {sent ? (
          <div style={S.card}>
            <div style={S.eyebrow}>{tx('CHECK YOUR INBOX', 'CEK KOTAK MASUK EMAILMU')}</div>
            <h1 style={S.h1}>{tx('Login link sent.', 'Tautan masuk terkirim.')}</h1>
            <p style={S.p}>
              {tx(
                `We sent a one-click sign-in link to ${email.trim()}. Valid for 60 minutes — any picks saved on this device are claimed automatically.`,
                `Kami telah mengirim tautan masuk ke ${email.trim()}. Berlaku 60 menit — semua prediksi di perangkat ini otomatis diklaim begitu kamu membukanya.`
              )}
            </p>
            <button type="button" onClick={() => setSent(false)} style={S.ghost}>
              {tx('Use another email', 'Gunakan email lain')}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} style={S.card}>
            <LogoLockup size={20} style={{ marginBottom: 4 }} />
            <div style={S.eyebrow}>{tx('PASSWORDLESS ACCESS', 'MASUK TANPA PASSWORD')}</div>
            <h1 style={S.h1}>{tx('Sign in to your Arena', 'Masuk ke Arena Gibol')}</h1>
            <p style={S.p}>
              {tx(
                'Sync your bracket, standings table, and match picks to your WhatsApp grup.',
                'Sinkronkan bagan playoff, klasemen musim, dan prediksi lagamu ke grup WhatsApp.'
              )}
            </p>

            {googleReady && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={oauthBusy || sending}
                  style={{ ...S.googleBtn, opacity: oauthBusy ? 0.65 : 1 }}
                >
                  <GoogleMark />
                  <span>
                    {oauthBusy
                      ? tx('Opening Google…', 'Membuka Google…')
                      : tx('Continue with Google', 'Lanjutkan dengan Google')}
                  </span>
                </button>

                <div style={S.dividerRow}>
                  <span style={S.dividerLine} />
                  <span style={S.dividerText}>{tx('or magic link via email', 'atau tautan email instan')}</span>
                  <span style={S.dividerLine} />
                </div>
              </>
            )}

            <label style={S.label}>
              Email
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                style={S.input}
              />
            </label>
            {err && <p style={S.error}>{err}</p>}
            <button type="submit" disabled={sending || oauthBusy} style={{ ...S.cta, opacity: sending ? 0.6 : 1 }}>
              {sending ? tx('Sending…', 'Mengirim…') : tx('Send Sign-In Link →', 'Kirim Tautan Masuk →')}
            </button>
            <p style={S.terms}>
              {tx('Managed by KAS Studio (South Jakarta). See ', 'Dikelola oleh KAS Studio (Jakarta Selatan). Lihat ')}
              <a href="/terms" style={S.a}>{tx('Terms', 'Ketentuan')}</a>
              {tx(' & ', ' & ')}
              <a href="/privacy.html" style={S.a}>{tx('Privacy Policy (UU PDP)', 'Kebijakan Privasi (UU PDP)')}</a>.
            </p>
          </form>
        )}
      </div>
      <div style={{ maxWidth: 920, margin: '0 auto', padding: '0 16px 32px' }}>
        <KasFooter4a lang={lang} />
      </div>
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    maxWidth: 480,
    margin: '0 auto',
    paddingTop: 12,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 0 12px',
    margin: '0 var(--g4-gutter)',
    borderBottom: '1px solid var(--g4-border)',
  },
  back: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: 4,
    cursor: 'pointer',
    display: 'flex',
  },
  body: {
    padding: '28px var(--g4-gutter) 40px',
    maxWidth: 440,
    margin: '0 auto',
  },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 16,
    padding: '24px 22px',
    boxShadow: 'var(--g4-shadow-elev)',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  eyebrow: {
    font: '600 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.09em',
    color: 'var(--g4-accent)',
  },
  h1: {
    font: '700 24px/1.15 var(--g4-font-display)',
    letterSpacing: '-0.025em',
    margin: 0,
  },
  p: {
    font: '400 13.5px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  label: {
    font: '600 11px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'var(--g4-text-muted)',
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
  },
  input: {
    font: '500 15px/1.3 var(--g4-font-ui)',
    padding: '11px 13px',
    borderRadius: 9,
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    textTransform: 'none',
    letterSpacing: 0,
  },
  error: { font: '600 12.5px/1.35 var(--g4-font-ui)', color: 'var(--g4-lose)', margin: 0 },
  googleBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    font: '600 14px/1 var(--g4-font-ui)',
    padding: '13px 16px',
    borderRadius: 10,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  dividerRow: { display: 'flex', alignItems: 'center', gap: 10, margin: '2px 0' },
  dividerLine: { flex: 1, height: 1, background: 'var(--g4-border)' },
  dividerText: { font: '500 11.5px/1 var(--g4-font-ui)', color: 'var(--g4-muted)' },
  cta: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    font: '600 14.5px/1 var(--g4-font-ui)',
    padding: '14px 16px',
    borderRadius: 10,
    cursor: 'pointer',
  },
  ghost: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'transparent',
    color: 'var(--g4-text)',
    font: '600 13px/1 var(--g4-font-ui)',
    padding: '11px 16px',
    borderRadius: 10,
    cursor: 'pointer',
  },
  terms: { font: '400 11.5px/1.45 var(--g4-font-ui)', color: 'var(--g4-muted)', margin: 0 },
  a: { color: 'var(--g4-text)', textDecoration: 'underline' },
};
