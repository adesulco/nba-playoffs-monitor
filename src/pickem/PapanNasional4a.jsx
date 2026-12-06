/**
 * /papan — Papan Nasional (KAS Arena v2.1).
 *
 * Competition-wide points and streak leaderboards. Public and indexable;
 * your own row is pinned when signed in even if outside the top 100.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { leaderboardNational } from './api.js';
import { COMPETITIONS, COMPETITION_ORDER, defaultCompetitionKey } from './competitions.js';
import { LeaderboardRow } from './components/primitives4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import { IconChevronLeft, IconTrophy } from './components/icons4a.jsx';
import { IconCrownChamp } from './components/ArenaBadges4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';
import { avatarColor } from './avatar.js';

export default function PapanNasional4a() {
  return (
    <AuthProvider>
      <PapanInner />
    </AuthProvider>
  );
}

function PapanInner() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { lang } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const competitions = useMemo(() => {
    const t = Date.now();
    return COMPETITION_ORDER.map((k) => COMPETITIONS[k]).filter(
      (c) => c && new Date(c.openAt).getTime() <= t
    );
  }, []);
  const league =
    params.get('league') && COMPETITIONS[params.get('league')]
      ? params.get('league')
      : defaultCompetitionKey();
  const board = params.get('board') === 'streak' ? 'streak' : 'points';

  const [rows, setRows] = useState([]);
  const [me, setMe] = useState(null);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const res = await leaderboardNational({ league, board, limit: 100 });
      if (cancelled) return;
      if (res?.ok) {
        setRows(res.rows);
        setMe(res.me);
        setTotal(res.total);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [league, board, user]);

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    setParams(next, { replace: true });
  };
  const comp = COMPETITIONS[league];
  const meOffPage = me && !rows.some((r) => r.user_id === me.user_id);

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO
        title={tx(
          `National Leaderboard · ${comp?.label || league} | Gibol · KAS Studio`,
          `Papan Peringkat Nasional · ${comp?.label || league} | Gibol · KAS Studio`
        )}
        description={tx(
          'National pick’em rankings, accuracy leaders, and consecutive streak records across Gibol competitions.',
          'Papan peringkat nasional, akurasi tebakan, dan rekor streak beruntun di seluruh kompetisi Gibol.'
        )}
      />
      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label={tx('Back', 'Kembali')}
            className="g4-mobile-only"
            style={S.back}
          >
            <IconChevronLeft size={20} />
          </button>
          <span className="g4-mobile-only" style={{ display: 'inline-flex' }}>
            <Logo4a size={12} />
          </span>
          <div>
            <div style={S.eyebrow}>{tx('GLOBAL & NATIONAL STANDINGS', 'KLASEMEN KOMUNITAS NASIONAL')}</div>
            <h1 style={S.title}>{tx('National Leaderboard', 'Papan Nasional')}</h1>
          </div>
        </div>
        <button type="button" onClick={() => navigate('/aturan')} style={S.rulesPill}>
          {tx('Scoring Rules →', 'Sistem Poin →')}
        </button>
      </header>

      <div className="g4-body" style={S.body}>
        <div style={S.filterBar}>
          <div style={S.pills}>
            {competitions.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => set('league', c.key)}
                style={{ ...S.pill, ...(league === c.key ? S.pillOn : {}) }}
              >
                {lang === 'id' ? c.labelI18n.id : c.labelI18n.en}
              </button>
            ))}
          </div>
          <div style={S.segmented}>
            <button
              type="button"
              onClick={() => set('board', 'points')}
              style={{ ...S.segBtn, ...(board === 'points' ? S.segBtnOn : {}) }}
            >
              {tx('Total Points', 'Total Poin')}
            </button>
            <button
              type="button"
              onClick={() => set('board', 'streak')}
              style={{ ...S.segBtn, ...(board === 'streak' ? S.segBtnOn : {}) }}
            >
              {tx('Hot Streak', 'Rekor Streak')}
            </button>
          </div>
        </div>

        {board === 'streak' && (
          <p style={S.muted}>
            {tx(
              'Consecutive accurate picks. Active streak ranks first, all-time record breaks ties.',
              'Tebakan tepat beruntun. Streak yang sedang aktif dihitung lebih dulu, rekor terbaik sebagai pembeda.'
            )}
          </p>
        )}

        {!loading && rows.length >= 3 && (
          <div className="g4-podium-3" aria-label={tx('Top 3 podium', 'Podium 3 teratas')}>
            {rows.slice(0, 3).map((r, idx) => {
              const medalTone = idx === 0 ? 'var(--g4-gold)' : idx === 1 ? '#CBD5E1' : '#D97706';
              const val = board === 'points' ? `${r.points ?? 0} pts` : `${r.current_streak ?? 0}x`;
              return (
                <div
                  key={r.user_id}
                  style={{
                    background: 'var(--g4-obsidian-card)',
                    border: idx === 0 ? '1.5px solid var(--g4-gold)' : '1px solid var(--g4-obsidian-line)',
                    borderRadius: 14,
                    padding: '14px 14px',
                    color: 'var(--g4-obsidian-ink)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ font: '700 11px/1 var(--g4-font-mono)', color: medalTone, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {idx === 0 && <IconCrownChamp size={13} />}
                      <span>#{r.rank ?? idx + 1}</span>
                    </span>
                    <span className="g4-tabular" style={{ font: '800 15px/1 var(--g4-font-display)', color: medalTone }}>
                      {val}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: avatarColor(r.user_id),
                        color: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        font: '700 11px/1 var(--g4-font-ui)',
                        flexShrink: 0,
                      }}
                    >
                      {(r.username || 'P').charAt(0).toUpperCase()}
                    </span>
                    <span style={{ font: '700 14px/1.2 var(--g4-font-ui)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.username || `Pemain ${String(r.user_id).slice(0, 4)}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={S.list}>
          {loading && (
            <p style={{ ...S.muted, padding: 24, textAlign: 'center' }}>
              {tx('Loading standings…', 'Memuat papan peringkat…')}
            </p>
          )}
          {!loading && rows.length === 0 && (
            <div style={S.emptyBox}>
              <div style={S.emptyIcon}>
                <IconTrophy size={18} />
              </div>
              <div style={S.emptyTitle}>
                {tx('Season Standings Open After First Kickoff', 'Papan Terbuka Saat Pekan Pertama Tuntas')}
              </div>
              <p style={{ ...S.muted, maxWidth: 420, margin: '6px auto 14px' }}>
                {tx(
                  'Make your opening picks in the Arena or simulate a Playoff bracket now to claim an early spot.',
                  'Kunci tebakan pertamamu di Arena atau simulasikan bagan Playoff sekarang untuk mengamankan posisi awal.'
                )}
              </p>
              <button type="button" onClick={() => navigate('/')} style={S.emptyCta}>
                {tx('Go to Arena →', 'Buka Arena →')}
              </button>
            </div>
          )}
          {!loading &&
            rows.map((r, i) => (
              <LeaderboardRow
                key={r.user_id}
                rank={r.rank ?? i + 1}
                name={r.username || `Pemain ${String(r.user_id).slice(0, 4)}`}
                avatarColor={avatarColor(r.user_id)}
                points={board === 'points' ? r.points : r.current_streak}
                streak={board === 'streak' ? r.longest_streak : undefined}
                nyaris={board === 'points' ? r.nyaris_count : undefined}
                isYou={!!user && r.user_id === user.id}
                last={i === rows.length - 1 && !meOffPage}
              />
            ))}
          {!loading && meOffPage && (
            <LeaderboardRow
              rank={me.rank ?? '—'}
              name={me.username || tx('You', 'Kamu')}
              avatarColor={avatarColor(me.user_id)}
              points={board === 'points' ? me.points : me.current_streak}
              streak={board === 'streak' ? me.longest_streak : undefined}
              nyaris={board === 'points' ? me.nyaris_count : undefined}
              isYou
              last
            />
          )}
        </div>
        {total != null && total > rows.length && (
          <p style={S.muted}>{tx(`Showing top ${rows.length} of ${total} players.`, `Menampilkan ${rows.length} teratas dari ${total} pemain.`)}</p>
        )}

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="papan" lang={lang} />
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
    gap: 10,
    padding: '18px 0 12px',
    borderBottom: '1px solid var(--g4-border)',
    margin: '0 var(--g4-gutter)',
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
  rulesPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '8px 13px',
    font: '600 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    flex: 'none',
  },
  body: {
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  filterBar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pills: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  pill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text-2)',
    font: '600 12px/1 var(--g4-font-ui)',
    padding: '8px 13px',
    borderRadius: 'var(--g4-radius-pill)',
    cursor: 'pointer',
  },
  pillOn: {
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderColor: 'var(--g4-accent)',
  },
  segmented: {
    display: 'inline-flex',
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: 3,
    gap: 2,
  },
  segBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text-muted)',
    font: '700 12px/1 var(--g4-font-ui)',
    padding: '7px 13px',
    borderRadius: 'var(--g4-radius-pill)',
    cursor: 'pointer',
  },
  segBtnOn: {
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    boxShadow: 'var(--g4-shadow-card)',
  },
  list: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    overflow: 'hidden',
  },
  emptyBox: {
    padding: '36px 20px',
    textAlign: 'center',
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    margin: '0 auto 12px',
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border)',
    color: 'var(--g4-scarlet)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    font: '700 16px/1.25 var(--g4-font-display)',
    color: 'var(--g4-text)',
  },
  emptyCta: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '10px 18px',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  muted: {
    font: '500 12px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
};
