/**
 * /grup — Grup & Watch-Party Hub (KAS Arena v2.1).
 *
 * Lists the user's private WhatsApp grups, lets anyone jump straight to an
 * invite code (`/g/:code`), and showcases Verified Partner Watch-Party ("Nobar")
 * pools (`/p/demo-nobar`) across both Desktop Web and Mobile Native viewports.
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listMyGrups } from './api.js';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import {
  IconChevronRight,
  IconShield,
  IconGrup,
  IconTrophy,
} from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';
import { avatarColor } from './avatar.js';

export default function GrupList() {
  return (
    <AuthProvider>
      <GrupListInner />
    </AuthProvider>
  );
}

function GrupListInner() {
  const navigate = useNavigate();
  const { lang } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [grups, setGrups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const res = await listMyGrups();
      if (cancelled) return;
      if (res?.ok) setGrups(res.grups || []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleOpenCode = (e) => {
    e.preventDefault();
    const clean = joinCode.trim().replace(/^.*\/(g|grup)\//i, '').trim();
    if (!clean) return;
    navigate(`/g/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO
        title={tx('Your Grups & Watch-Party Pools | Gibol · KAS Studio', 'Grup Kamu & Komunitas Nobar | Gibol · KAS Studio')}
        description={tx(
          'Create a private WhatsApp pick’em grup, enter an invite code, or join verified community watch-party pools.',
          'Buat grup tebak skor WhatsApp privat, masukkan kode undangan, atau gabung ke grup nobar komunitas resmi.'
        )}
        noindex
      />

      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="g4-mobile-only" style={{ display: 'inline-flex' }}>
            <Logo4a size={12} />
          </span>
          <div>
            <div style={S.eyebrow}>{tx('PRIVATE POOLS & WATCH PARTIES', 'GRUP PRIVAT & KOMUNITAS NOBAR')}</div>
            <h1 style={S.title}>{tx('Your Grups', 'Grup Kamu')}</h1>
          </div>
        </div>
        {user && (
          <button type="button" onClick={() => navigate('/grup/baru')} style={S.newBtn}>
            + {tx('New Grup', 'Grup Baru')}
          </button>
        )}
      </header>

      <div className="g4-body" style={S.body}>
        {loading && <p style={S.muted}>{tx('Loading your grups…', 'Memuat daftar grupmu…')}</p>}

        {!loading && grups.length > 0 && (
          <div style={S.listStack}>
            {grups.map((g) => (
              <button
                key={g.id || g.invite_code}
                type="button"
                onClick={() => navigate(`/grup/${g.invite_code}`)}
                className="g4-interactive-card"
                style={S.row}
              >
                <span style={{ ...S.avatar, background: avatarColor(g.id || g.name) }}>
                  {(g.name || '?').charAt(0).toUpperCase()}
                </span>
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <span style={S.name}>{g.name}</span>
                  <span style={S.meta}>
                    {g.my_rank ? tx(`Rank #${g.my_rank}`, `Peringkat #${g.my_rank}`) : tx('Open standings', 'Lihat klasemen')}
                    {g.member_count ? tx(` · ${g.member_count} members`, ` · ${g.member_count} anggota`) : ''}
                  </span>
                </span>
                <IconChevronRight size={18} />
              </button>
            ))}
          </div>
        )}

        <div className="g4-cards-grid" style={{ marginTop: grups.length > 0 ? 6 : 0 }}>
          {/* Left card: Create Grup or Sign-In + Quick Code Entry */}
          <section style={S.card}>
            <div style={S.cardIconBadge}>
              <IconGrup size={16} />
            </div>
            <h2 style={S.cardTitle}>
              {user
                ? tx('Start a Private WhatsApp Grup', 'Bikin Grup WhatsApp Baru')
                : tx('Compete With Your Own Grup', 'Adu Prediksi Bareng Grup Sendiri')}
            </h2>
            <p style={S.cardDesc}>
              {tx(
                'Pick match scores in 3 taps, lock playoff brackets, and crown a weekly Topi Pekan winner — 100% free with zero ads.',
                'Tebak skor laga dalam 3 tap, kunci bagan playoff, dan rebut Topi Pekan bersama tongkrongan kantor atau kampusmu — 100% gratis.'
              )}
            </p>
            <button
              type="button"
              style={S.primaryCta}
              onClick={() => navigate(user ? '/grup/baru' : '/masuk?next=/grup/baru')}
            >
              {user ? tx('Create New Grup →', 'Buat Grup Baru →') : tx('Sign In to Create Grup →', 'Masuk & Buat Grup →')}
            </button>

            <form onSubmit={handleOpenCode} style={S.codeForm}>
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder={tx('Have an invite code? e.g. FgdGibol', 'Punya kode undangan? mis. FgdGibol')}
                aria-label={tx('Invite code', 'Kode undangan')}
                style={S.codeInput}
              />
              <button type="submit" disabled={!joinCode.trim()} style={{ ...S.codeBtn, opacity: joinCode.trim() ? 1 : 0.45 }}>
                {tx('Open', 'Buka')}
              </button>
            </form>
          </section>

          {/* Right card: Featured Partner Watch-Party Showcase */}
          <section style={S.partnerCard}>
            <div style={S.partnerBadgeRow}>
              <span style={S.partnerPill}>
                <IconShield size={12} />
                <span>{tx('VERIFIED PARTNER POOL', 'GRUP NOBAR RESMI')}</span>
              </span>
              <span style={S.freeMono}>{tx('OPEN', 'TERBUKA')}</span>
            </div>
            <h2 style={S.partnerTitle}>
              {tx('Nobar Komunitas · KAS Studio Showcase', 'Nobar Komunitas · KAS Studio Showcase')}
            </h2>
            <p style={S.partnerDesc}>
              {tx(
                'See how cafes, creators, and supporter clubs host co-branded watch-party pools with instant WhatsApp onboarding.',
                'Lihat contoh ruang nobar resmi untuk kafe, kreator, dan komunitas suporter lengkap dengan klasemen live & lencana juara pekan.'
              )}
            </p>
            <div style={S.partnerMetaRow}>
              <IconTrophy size={14} style={{ color: 'var(--g4-gold)' }} />
              <span>{tx('Official Merchandise & Champion Badge', 'Merchandise Resmi & Lencana Juara Pekan')}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/p/demo-nobar')}
              style={S.partnerCta}
            >
              {tx('Explore Live Partner Pool →', 'Lihat Grup Nobar Resmi →')}
            </button>
          </section>
        </div>

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="grup" grupCode={grups[0]?.invite_code} lang={lang} />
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
    paddingBottom: 96,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '18px 0 12px',
    borderBottom: '1px solid var(--g4-border)',
    margin: '0 var(--g4-gutter)',
  },
  eyebrow: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-text-muted)',
    marginBottom: 4,
  },
  title: {
    font: '700 22px/1.12 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
  },
  newBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '9px 14px',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    flex: 'none',
  },
  body: {
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  listStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  row: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    width: '100%',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    color: '#fff',
    font: '700 13px/1 var(--g4-font-display)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  name: { display: 'block', font: '700 15px/1.2 var(--g4-font-display)' },
  meta: { display: 'block', font: '500 12px/1.35 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border)',
    color: 'var(--g4-scarlet)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    font: '700 18px/1.2 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
  },
  cardDesc: {
    font: '500 13px/1.55 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  primaryCta: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    marginTop: 4,
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '13px 16px',
    font: '700 13px/1.2 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  codeForm: {
    display: 'flex',
    gap: 8,
    paddingTop: 10,
    borderTop: '1px solid var(--g4-border-soft)',
  },
  codeInput: {
    flex: 1,
    minWidth: 0,
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 10,
    padding: '10px 12px',
    font: '500 12px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  codeBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '0 14px',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  partnerCard: {
    background: 'var(--g4-obsidian)',
    color: 'var(--g4-obsidian-ink)',
    border: '1px solid var(--g4-obsidian-line)',
    borderTop: '3px solid var(--g4-scarlet)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 10,
  },
  partnerBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  partnerPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '5px 10px',
    borderRadius: 'var(--g4-radius-pill)',
    background: 'rgba(255, 68, 41, 0.16)',
    color: '#FF6B52',
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
  },
  freeMono: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-obsidian-muted)',
  },
  partnerTitle: {
    font: '700 18px/1.2 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
    color: '#F8FAFC',
  },
  partnerDesc: {
    font: '500 13px/1.55 var(--g4-font-ui)',
    color: 'var(--g4-obsidian-muted)',
    margin: 0,
  },
  partnerMetaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '9px 12px',
    borderRadius: 10,
    background: 'var(--g4-obsidian-card)',
    border: '1px solid var(--g4-obsidian-line)',
    font: '600 12px/1.3 var(--g4-font-ui)',
    color: '#E2E8F0',
  },
  partnerCta: {
    appearance: 'none',
    border: '1px solid rgba(255,255,255,0.18)',
    width: '100%',
    marginTop: 4,
    background: '#FFFFFF',
    color: '#080A0F',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '13px 16px',
    font: '700 13px/1.2 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  muted: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    textAlign: 'center',
    padding: '24px 0',
  },
};
