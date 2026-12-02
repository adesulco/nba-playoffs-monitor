/**
 * TabBar4a — Unified Dual-Surface Navigation (v2.0.0).
 *
 *   - Desktop Web (>=900px): `.g4-web-masthead` sticky full-bleed frosted
 *     header with Gibol × KAS Studio mark, horizontal web navigation,
 *     timezone/language/theme controls, and account action.
 *   - Mobile App (<900px): `.g4-mobile-bar` frosted 4-tab thumb navigation
 *     (Arena · Prediksi · Grup · Skor).
 *
 * Also exports `<WebMasthead4a />` for standalone public landing routes
 * (`/g/:code` & `/p/:slug`) so every page shares identical desktop web chrome.
 */

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Logo4a from './Logo4a.jsx';
import {
  IconMain,
  IconGrup,
  IconSkor,
  IconTable,
  IconMoon,
  IconSun,
} from './icons4a.jsx';
import { useApp } from '../../lib/AppContext.jsx';
import { useOptionalAuth } from '../../lib/AuthContext.jsx';
import { resolveTheme, toggleTheme } from '../../lib/theme4a.js';

export function WebMasthead4a({ grupCode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, toggleLang, tzLabel, tzPref, cycleTzPref } = useApp();
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  useEffect(() => {
    setTheme4aState(resolveTheme());
  }, [location?.pathname]);

  const isNight = theme4a === 'dark';
  const handleToggleTheme = () => {
    const next = toggleTheme();
    setTheme4aState(next);
  };

  const path = location?.pathname || '/';
  const grupTarget = grupCode ? `/grup/${grupCode}` : '/grup';

  const navItems = [
    { key: 'arena', label: tx('Arena', 'Arena'), to: '/', match: (p) => p === '/' || p === '/main' },
    { key: 'simulasi', label: tx('Bracket Sim', 'Simulasi Bagan'), to: '/simulasi', match: (p) => p.startsWith('/simulasi') },
    { key: 'tools', label: tx('Standings', 'Prediksi Klasemen'), to: '/tools', match: (p) => p.startsWith('/tools') },
    { key: 'bagan', label: tx('Official Bracket', 'Bagan Resmi'), to: '/bagan', match: (p) => p.startsWith('/bagan') },
    { key: 'grup', label: tx('WA Grups', 'Grup WA'), to: grupTarget, match: (p) => p === '/grup' || p.startsWith('/grup/') || p.startsWith('/g/') || p.startsWith('/p/') },
    { key: 'skor', label: tx('Live Scores', 'Skor Live'), to: '/skor', match: (p) => p.startsWith('/skor') },
    { key: 'papan', label: tx('Leaderboard', 'Papan Nasional'), to: '/papan', match: (p) => p.startsWith('/papan') },
    { key: 'aturan', label: tx('Rules', 'Aturan'), to: '/aturan', match: (p) => p.startsWith('/aturan') },
  ];

  return (
    <div className="g4-web-masthead" role="banner">
      <div style={S.webInner}>
        <div style={S.webLeft}>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={S.brandBtn}
            aria-label={tx('Gibol Home', 'Beranda Gibol')}
          >
            <Logo4a size={14} showKasBadge />
          </button>

          <nav aria-label={tx('Primary web navigation', 'Navigasi utama web')} style={S.webNav}>
            {navItems.map((item) => {
              const active = item.match(path);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.to)}
                  aria-current={active ? 'page' : undefined}
                  className="g4-nav-pill"
                  style={{
                    ...S.webNavLink,
                    ...(active ? S.webNavLinkActive : null),
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={S.webRight}>
          <button
            type="button"
            onClick={cycleTzPref}
            title={tx(
              `Kickoff timezone: ${tzLabel} (${tzPref === 'auto' ? 'Auto' : tzPref})`,
              `Zona waktu: ${tzLabel} (${tzPref === 'auto' ? 'Otomatis' : tzPref})`
            )}
            style={S.monoPill}
          >
            {tzLabel}
          </button>
          <button
            type="button"
            onClick={toggleLang}
            aria-label={tx('Switch language', 'Ganti bahasa')}
            style={S.monoPill}
          >
            {lang === 'id' ? 'ID' : 'EN'}
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={tx('Toggle theme', 'Ganti tema gelap/terang')}
            style={S.iconBtn}
          >
            {isNight ? <IconSun size={15} /> : <IconMoon size={15} />}
          </button>
          <button
            type="button"
            onClick={() => navigate('/grup/baru')}
            style={S.newGrupBtn}
          >
            + {tx('New Grup', 'Buat Grup')}
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => navigate('/profil')}
              aria-label={tx('Your profile', 'Profilmu')}
              style={S.avatarBtn}
            >
              {(user.email || 'G').charAt(0).toUpperCase()}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(`/masuk?next=${encodeURIComponent(path)}`)}
              style={S.signInBtn}
            >
              {tx('Sign in', 'Masuk')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TabBar4a({ active = 'main', grupCode, lang: propLang }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang: ctxLang } = useApp();
  const lang = propLang || ctxLang || 'id';
  const tx = (en, id) => (lang === 'id' ? id : en);
  const path = location?.pathname || '/';

  const mobileTabs = [
    {
      key: 'main',
      Icon: IconMain,
      label: tx('Arena', 'Arena'),
      to: '/',
      on: path === '/' || path === '/main' || path.startsWith('/simulasi') || path.startsWith('/bagan'),
    },
    {
      key: 'tools',
      Icon: IconTable,
      label: tx('Tables', 'Klasemen'),
      to: '/tools',
      on: path.startsWith('/tools'),
    },
    {
      key: 'grup',
      Icon: IconGrup,
      label: tx('Grup', 'Grup'),
      to: grupCode ? `/grup/${grupCode}` : '/grup',
      on: active === 'grup' || path === '/grup' || path.startsWith('/grup/'),
    },
    {
      key: 'skor',
      Icon: IconSkor,
      label: tx('Scores', 'Skor'),
      to: '/skor',
      on: active === 'skor' || path.startsWith('/skor'),
    },
  ];

  return (
    <>
      <WebMasthead4a grupCode={grupCode} />

      <nav
        className="g4-tabbar g4-mobile-bar"
        style={S.mobileBar}
        aria-label={tx('Mobile navigation', 'Navigasi utama')}
      >
        {mobileTabs.map(({ key, Icon, label, to, on }) => (
          <button
            key={key}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => navigate(to)}
            style={{
              ...S.mobileTab,
              color: on ? 'var(--g4-accent)' : 'var(--g4-muted)',
            }}
          >
            <Icon size={20} />
            <span style={{ ...S.mobileLabel, fontWeight: on ? 700 : 500 }}>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

const S = {
  webInner: {
    maxWidth: 1320,
    height: 62,
    margin: '0 auto',
    padding: '0 32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    boxSizing: 'border-box',
  },
  webLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    minWidth: 0,
  },
  brandBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    padding: 0,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
  },
  webNav: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    overflowX: 'auto',
    scrollbarWidth: 'none',
  },
  webNavLink: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text-muted)',
    font: '600 13px/1 var(--g4-font-ui)',
    padding: '8px 11px',
    borderRadius: 8,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  webNavLinkActive: {
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    fontWeight: 700,
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
    border: '1px solid var(--g4-border)',
  },
  webRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  monoPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '6px 9px',
    font: '600 11px/1 var(--g4-font-mono)',
    letterSpacing: '0.03em',
    cursor: 'pointer',
  },
  iconBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    width: 32,
    height: 32,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer',
  },
  newGrupBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '7px 12px',
    font: '600 12.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  signInBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 8,
    padding: '8px 13px',
    font: '600 12.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  avatarBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  mobileBar: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 480,
    margin: '0 auto',
    display: 'flex',
    borderTop: '1px solid var(--g4-border)',
    background: 'var(--g4-tabbar-bg)',
    backdropFilter: 'blur(18px) saturate(150%)',
    WebkitBackdropFilter: 'blur(18px) saturate(150%)',
    padding: '8px 8px var(--g4-safe-bottom)',
    boxSizing: 'border-box',
    zIndex: 50,
  },
  mobileTab: {
    appearance: 'none',
    background: 'none',
    border: 'none',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    padding: '2px 0',
    cursor: 'pointer',
  },
  mobileLabel: {
    font: '500 10.5px/1.1 var(--g4-font-ui)',
  },
};
