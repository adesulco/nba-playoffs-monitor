/**
 * Bottom tab bar on mobile (<900px) · Persistent left navigation rail on desktop (>=900px).
 *
 * Mobile keeps the focused 3-tab thumb bar (Main · Grup · Skor).
 * Desktop unlocks `.g4-rail-only` sections via CSS (brand lockup, direct links
 * to Predictor Tools, Bracket Simulator, Official Bracket, National Board,
 * Scoring Rules, and 1-click WhatsApp Grup creation) with zero layout flash.
 */

import { useLocation, useNavigate } from 'react-router-dom';
import Logo4a, { TAGLINE_SUPPORT } from './Logo4a.jsx';
import { IconMain, IconGrup, IconSkor, IconStar, IconCheck, IconKabar } from './icons4a.jsx';

export default function TabBar4a({ active = 'main', grupCode, lang = 'id' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const path = location?.pathname || '/';

  const isTools = path.startsWith('/tools');
  const isSim = path.startsWith('/simulasi');
  const isBagan = path.startsWith('/bagan');
  const isPapan = path.startsWith('/papan');
  const isAturan = path.startsWith('/aturan');
  const secondaryActive = isTools || isSim || isBagan || isPapan || isAturan;

  const tabs = [
    { key: 'main', Icon: IconMain, label: tx('Home', 'Main'), to: '/' },
    {
      key: 'grup',
      Icon: IconGrup,
      label: tx('Grup', 'Grup'),
      to: grupCode ? `/grup/${grupCode}` : '/grup',
    },
    { key: 'skor', Icon: IconSkor, label: tx('Scores', 'Skor'), to: '/skor' },
  ];

  const desktopTools = [
    { key: 'tools', Icon: IconStar, label: tx('Predictors', 'Alat Prediksi'), to: '/tools', on: isTools },
    { key: 'simulasi', Icon: IconCheck, label: tx('Bracket Sim', 'Simulasi Bagan'), to: '/simulasi', on: isSim },
    { key: 'bagan', Icon: IconSkor, label: tx('Lock Bracket', 'Bagan Resmi'), to: '/bagan', on: isBagan },
    { key: 'papan', Icon: IconGrup, label: tx('National Board', 'Papan Nasional'), to: '/papan', on: isPapan },
    { key: 'aturan', Icon: IconKabar, label: tx('Rules & Points', 'Aturan & Poin'), to: '/aturan', on: isAturan },
  ];

  return (
    <nav className="g4-tabbar" style={S.bar} aria-label={tx('Main navigation', 'Navigasi utama')}>
      {/* Desktop-only brand lockup at top of left rail */}
      <div
        className="g4-rail-only"
        onClick={() => navigate('/')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate('/');
          }
        }}
        style={S.railBrand}
      >
        <Logo4a size={16} />
        <div style={{ minWidth: 0 }}>
          <div style={S.railBrandName}>gibol.co</div>
          <div style={S.railBrandSub}>{TAGLINE_SUPPORT}</div>
        </div>
      </div>

      {/* Primary 3 tabs (visible on both mobile bottom bar and desktop left rail) */}
      {tabs.map(({ key, Icon, label, to, soon }) => {
        // On mobile, secondary pages keep 'main' highlighted; on desktop, the
        // exact secondary item lights up via aria-current below.
        const isActive = key === active && !secondaryActive;
        const isMobileFallback = key === active && secondaryActive;
        const inert = soon || !to;
        return (
          <button
            key={key}
            type="button"
            disabled={inert}
            aria-current={isActive ? 'page' : undefined}
            onClick={inert ? undefined : () => navigate(to)}
            style={{
              ...S.tab,
              color: isActive || isMobileFallback ? 'var(--g4-accent)' : 'var(--g4-muted)',
              opacity: inert ? 0.45 : 1,
              cursor: inert ? 'default' : 'pointer',
            }}
          >
            <Icon size={20} />
            <span style={{ ...S.label, fontWeight: isActive || isMobileFallback ? 700 : 600 }}>{label}</span>
          </button>
        );
      })}

      {/* Desktop-only Arena & Tools links */}
      <div className="g4-rail-only" style={S.railSectionHead}>
        {tx('PLAY & STANDINGS', 'ARENA & ALAT')}
      </div>

      {desktopTools.map(({ key, Icon, label, to, on }) => (
        <button
          key={key}
          type="button"
          className="g4-rail-only g4-rail-btn"
          aria-current={on ? 'page' : undefined}
          onClick={() => navigate(to)}
          style={{
            ...S.railBtn,
            color: on ? 'var(--g4-accent)' : 'var(--g4-text)',
          }}
        >
          <Icon size={18} />
          <span style={{ font: `${on ? 700 : 600} 14px/1.1 var(--g4-font-ui)` }}>{label}</span>
        </button>
      ))}

      {/* Desktop-only bottom CTA: Create WhatsApp Grup */}
      <div className="g4-rail-only" style={S.railFooter}>
        <button
          type="button"
          onClick={() => navigate('/grup/baru')}
          style={S.railCreateCta}
        >
          + {tx('New WhatsApp Grup', 'Bikin Grup WA')}
        </button>
      </div>
    </nav>
  );
}

const S = {
  bar: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 480,
    margin: '0 auto',
    display: 'flex',
    borderTop: 'var(--g4-rule-strong) solid var(--g4-text)',
    background: 'var(--g4-tabbar-bg)',
    padding: '10px 8px var(--g4-safe-bottom)',
    boxSizing: 'border-box',
    zIndex: 40,
  },
  tab: {
    appearance: 'none',
    background: 'none',
    border: 'none',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    padding: 0,
  },
  label: { font: '600 11px/1 var(--g4-font-ui)' },
  railBrand: {
    alignItems: 'center',
    gap: 10,
    padding: '2px 6px 14px',
    marginBottom: 8,
    borderBottom: '1.5px solid var(--g4-border)',
    cursor: 'pointer',
  },
  railBrandName: {
    font: '800 16px/1.1 var(--g4-font-display)',
    letterSpacing: '-0.3px',
    color: 'var(--g4-text)',
  },
  railBrandSub: {
    font: '500 10px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  railSectionHead: {
    font: '800 9px/1 var(--g4-font-ui)',
    letterSpacing: '0.7px',
    color: 'var(--g4-text-muted)',
    padding: '14px 10px 4px',
    marginTop: 6,
    borderTop: '1px solid var(--g4-border)',
  },
  railBtn: {
    appearance: 'none',
    background: 'transparent',
    border: '1.5px solid transparent',
    cursor: 'pointer',
  },
  railFooter: {
    marginTop: 'auto',
    paddingTop: 14,
    flexDirection: 'column',
  },
  railCreateCta: {
    appearance: 'none',
    width: '100%',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#fff',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '10px 12px',
    font: '700 12px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
    textAlign: 'center',
  },
};
