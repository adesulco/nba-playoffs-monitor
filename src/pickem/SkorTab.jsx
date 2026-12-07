/**
 * /skor — Skor tab v1 · R2 screen 5 (v0.83.0).
 *
 * Live scores, but with stakes: every tile carries YOUR pick status, which
 * is the whole difference between this and any other scoreboard. Faithful
 * to #t4 — title + live count, sport filter pills, live tiles with the
 * 4px sport left border, a finished list with +pts / 0 pills, and upcoming
 * rows that link into the pick sheet.
 *
 * v1 scope per 13 §2: this reads the existing Pick'em fixtures the cron
 * already keeps fresh. Migrating the full multi-sport hubs onto this
 * surface is R4 (Phase B, when hubs move to skor.gibol.co).
 *
 * "pickmu unggul / tertinggal" is computed against the live score rather
 * than the final outcome, so it updates as the match moves — that's the
 * bit that makes people keep the tab open.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listFixtures, listPredictions } from './api.js';
import { computeProvisional } from './useProvisionalPoints.js';
import { listGuestPredictions } from './guestStore.js';
import { COMPETITIONS } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import useLiveScoreboard from './useLiveScoreboard.js';
import { LiveTile } from './components/primitives4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import ClubShield4a from './components/ClubShield4a.jsx';
import { IconLiveDot } from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { formatMatchDayTime } from '../lib/timezone.js';
import SEO from '../components/SEO.jsx';

const POLL_MS = 60_000;

/**
 * Which competitions the board should poll: those whose window is open, or
 * closed within the last week so yesterday's results still show.
 *
 * Polling everything in the registry meant fetching EPL's 380 seeded
 * fixtures every minute months before kickoff — slow, and pure waste.
 */
function boardCompetitions(nowMs = Date.now()) {
  const GRACE = 7 * 86400 * 1000;
  const keys = Object.keys(COMPETITIONS).filter((k) => {
    const c = COMPETITIONS[k];
    const opens = c.openAt ? new Date(c.openAt).getTime() : -Infinity;
    const closes = c.closeAt ? new Date(c.closeAt).getTime() : Infinity;
    return nowMs >= opens && nowMs <= closes + GRACE;
  });
  // Never render an empty board just because every window has lapsed.
  return keys.length ? keys : Object.keys(COMPETITIONS);
}

export default function SkorTab() {
  return (
    <AuthProvider>
      <SkorTabInner />
    </AuthProvider>
  );
}

function SkorTabInner() {
  const navigate = useNavigate();
  const { lang, effectiveTimeZone } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [rows, setRows] = useState([]);
  const [predictions, setPredictions] = useState(new Map());
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const { overlayByMatchKey } = useLiveScoreboard({ enabled: true });

  // Fixtures across every board competition, refreshed on a poll so a live
  // score moves without a manual reload.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // Parallel, not sequential: four chained round-trips left the board
        // on "Loading scores…" for seconds at a time.
        const results = await Promise.all(
          boardCompetitions().map((key) => listFixtures({ league: key, limit: 500 }))
        );
        if (cancelled) return;
        setRows(results.flatMap((r) => r?.fixtures || []));
      } finally {
        // Always clear the spinner — an early return here previously left
        // the board loading forever if one request failed.
        if (!cancelled) setLoading(false);
      }
    }
    load();
    // Paused while the tab is hidden (doc 17 S2); a return to the tab
    // refreshes immediately instead of waiting out the interval.
    const tick = () => { if (typeof document === 'undefined' || !document.hidden) load(); };
    const id = setInterval(tick, POLL_MS);
    const onVisible = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  // My picks, keyed by fixture — server when signed in, device otherwise.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const map = new Map();
      if (user) {
        const results = await Promise.all(
          boardCompetitions().map((key) => listPredictions({ competition: key, limit: 500 }))
        );
        if (cancelled) return;
        for (const res of results) {
          for (const p of res?.predictions || []) map.set(p.fixture_id, p);
        }
      } else {
        for (const p of listGuestPredictions()) map.set(p.fixture_id, p);
      }
      if (!cancelled) setPredictions(map);
    })();
    return () => { cancelled = true; };
  }, [user]);

  // Overlay 25s real-time edge scoreboard onto DB fixtures so live clocks, in-play scores,
  // and just-finished FT games update immediately between Supabase cron sweeps.
  const enrichedRows = useMemo(() => {
    if (!overlayByMatchKey || overlayByMatchKey.size === 0) return rows;
    return rows.map((f) => {
      const day = String(f.kickoff_at || '').slice(0, 10);
      const ov = overlayByMatchKey.get(`${f.home_team}:${f.away_team}:${day}`);
      if (!ov) return f;
      if (ov.state === 'live') {
        return {
          ...f,
          status: 'live',
          home_score: ov.homeScore ?? f.home_score,
          away_score: ov.awayScore ?? f.away_score,
          liveClock: ov.clockLabel,
        };
      }
      if (ov.state === 'final' && f.status !== 'final' && ov.homeScore != null && ov.awayScore != null) {
        const outcome = ov.homeScore > ov.awayScore ? 'H' : ov.awayScore > ov.homeScore ? 'A' : 'D';
        return {
          ...f,
          status: 'final',
          home_score: ov.homeScore,
          away_score: ov.awayScore,
          outcome: f.outcome || outcome,
        };
      }
      return f;
    });
  }, [rows, overlayByMatchKey]);

  const filtered = useMemo(() => {
    if (filter === 'all') return enrichedRows;
    return enrichedRows.filter((f) => {
      const comp = COMPETITIONS[f.league];
      return skinForCompetition(f.league, comp).key === filter;
    });
  }, [enrichedRows, filter]);

  const live = filtered.filter((f) => f.status === 'live');
  const finished = filtered
    .filter((f) => f.status === 'final')
    .sort((a, b) => new Date(b.kickoff_at) - new Date(a.kickoff_at))
    .slice(0, 8);
  const upcoming = filtered
    .filter((f) => f.status === 'scheduled' && new Date(f.kickoff_at).getTime() > Date.now())
    .sort((a, b) => new Date(a.kickoff_at) - new Date(b.kickoff_at))
    .slice(0, 6);

  // Which sport pills to offer — only sports actually on the board.
  const sportsPresent = useMemo(() => {
    const set = new Map();
    for (const f of rows) {
      const s = skinForCompetition(f.league, COMPETITIONS[f.league]);
      set.set(s.key, s);
    }
    return [...set.values()];
  }, [rows]);

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO
        title={tx(
          'Live Scores & Matchday Schedule (WIB · SGT · AEST) | Gibol',
          'Skor Live & Jadwal Laga Hari Ini (WIB · SGT · AEST) | Gibol'
        )}
        description={tx(
          'Real-time multi-sport scores and upcoming fixtures with live provisional status on your Gibol predictions.',
          'Skor pertandingan live multi-cabang dan jadwal laga berikutnya lengkap dengan pantauan poin sementara tebakanmu di Gibol.'
        )}
      />

      <header style={S.header}>
        <div>
          <div style={S.eyebrow}>{tx('MATCHDAY SCOREBOARD', 'PAPAN SKOR MULTI-CABANG')}</div>
          <h1 style={S.title}>{tx('Live Scores', 'Skor Live')}</h1>
        </div>
        {live.length > 0 && (
          <span style={S.liveCount}>
            <IconLiveDot size={7} /> {live.length} live
          </span>
        )}
      </header>

      {sportsPresent.length > 1 && (
        <div className="g4-pills-bar" style={S.pills}>
          <Pill active={filter === 'all'} onClick={() => setFilter('all')}>
            {tx('All', 'Semua')}
          </Pill>
          {sportsPresent.map((s) => (
            <Pill key={s.key} active={filter === s.key} onClick={() => setFilter(s.key)}>
              {s.label}
            </Pill>
          ))}
        </div>
      )}

      <div className="g4-body" style={S.body}>
        {loading && <p style={S.muted}>{tx('Loading scores…', 'Memuat skor…')}</p>}

        {!loading && live.length === 0 && finished.length === 0 && upcoming.length === 0 && (
          <p style={S.muted}>{tx('Nothing on the board right now.', 'Belum ada yang tayang sekarang.')}</p>
        )}

        {(live.length > 0 || upcoming.length > 0 || finished.length > 0) && (
          <div className="g4-split-scoreboard">
            {/* LEFT COLUMN: LIVE NOW + UPCOMING */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {live.length > 0 && (
                <>
                  <SectionLabel accent>{tx('LIVE NOW', 'LIVE SEKARANG')}</SectionLabel>
                  {live.map((f) => (
                    <ScoreTile key={f.id} fixture={f} prediction={predictions.get(f.id)} lang={lang} live />
                  ))}
                </>
              )}

              {upcoming.length > 0 && (
                <>
                  <SectionLabel>{tx('UPCOMING', 'BERIKUTNYA')}</SectionLabel>
                  {upcoming.map((f) => {
                    const picked = predictions.has(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => navigate(`/pick/${f.id}?league=${encodeURIComponent(f.league)}`)}
                        style={S.upcomingRow}
                      >
                        <span style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                          <span style={S.finishedMeta}>
                            {COMPETITIONS[f.league]?.label || f.league} ·{' '}
                            {formatMatchDayTime(f.kickoff_at, lang, effectiveTimeZone)}
                          </span>
                          <span style={{ ...S.finishedScore, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            <ClubShield4a name={f.home_team} size={19} />
                            <span>{f.home_team}</span>
                            <span style={{ color: 'var(--g4-text-muted)', fontSize: 11 }}>vs</span>
                            <span>{f.away_team}</span>
                            <ClubShield4a name={f.away_team} size={19} />
                          </span>
                        </span>
                        <span style={{ ...S.linkPill, color: picked ? 'var(--g4-win)' : 'var(--g4-accent)' }}>
                          {picked ? tx('picked ✓', 'sudah tebak ✓') : tx('pick →', 'tebak →')}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>

            {/* RIGHT COLUMN: FINISHED & PICK RESULTS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {finished.length > 0 && (
                <>
                  <SectionLabel>{tx('FINISHED & PICK RESULTS', 'SELESAI & HASIL TEBAKAN')}</SectionLabel>
                  {finished.map((f) => {
                    const p = predictions.get(f.id);
                    const correct = p && f.outcome && p.picked_outcome === f.outcome;
                    return (
                      <div key={f.id} style={S.finishedRow}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={S.finishedMeta}>
                            {COMPETITIONS[f.league]?.label || f.league} · {tx('FT', 'FT')}
                          </div>
                          <div className="g4-tabular" style={{ ...S.finishedScore, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            <ClubShield4a name={f.home_team} size={19} />
                            <span>{f.home_team}</span>
                            <strong style={{ color: 'var(--g4-accent)' }}>{f.home_score}–{f.away_score}</strong>
                            <span>{f.away_team}</span>
                            <ClubShield4a name={f.away_team} size={19} />
                          </div>
                        </div>
                        {p ? (
                          <span
                            className="g4-tabular"
                            style={{
                              ...S.ptsPill,
                              background: correct ? 'var(--g4-win)' : 'var(--g4-lose-bg)',
                              color: correct ? '#fff' : 'var(--g4-lose)',
                            }}
                          >
                            {p.awarded_points != null ? (correct ? `+${p.awarded_points}` : '0') : (correct ? '✓' : '0')}
                          </span>
                        ) : (
                          <span style={S.noPick}>{tx('no pick', 'belum tebak')}</span>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        )}

        {/* doc 17 S2 "hub link in Skor": the sport hubs (full fixtures,
            standings, other sports) live behind /beranda now that the
            hub footer is gated off the shell. */}
        <button type="button" onClick={() => navigate('/beranda')} style={S.hubLink}>
          {tx('Open Full Multi-Sport Dashboards (NBA · F1 · EPL · Tennis) →', 'Buka Dashboard Lengkap Multi-Cabang (NBA · F1 · EPL · Tenis) →')}
        </button>

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="skor" lang={lang} />
    </div>
  );
}

/** A live tile with the personal pick status strip. */
function ScoreTile({ fixture: f, prediction, lang, live }) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const skin = skinForCompetition(f.league, COMPETITIONS[f.league]);

  // Ahead/behind is judged against the CURRENT score, not the final
  // outcome, so the strip moves with the match.
  let pickStatus = null;
  let pickStatusLabel = null;
  if (prediction && f.home_score != null && f.away_score != null) {
    const leading = f.home_score > f.away_score ? 'H' : f.home_score < f.away_score ? 'A' : 'D';
    const winning = prediction.picked_outcome === leading;
    pickStatus = winning ? 'ahead' : 'behind';
    // Provisional points (doc 17 S1-6): what this pick pays if the score
    // stays. Competition config; the grup's template may differ slightly.
    const prov = live ? computeProvisional([f], [prediction], null, null) : null;
    const pts = prov?.perFixture?.[0]?.awarded ?? 0;
    const provLabel = live && pts > 0 ? tx(` · +${pts} provisional`, ` · +${pts} sementara`) : '';
    pickStatusLabel = (winning
      ? tx('your pick is ahead ✓', 'pickmu unggul ✓')
      : tx('your pick is behind', 'pickmu tertinggal')) + provLabel;
  }

  return (
    <LiveTile
      skin={skin}
      live={live}
      statusLabel={`${COMPETITIONS[f.league]?.label || f.league} · ${
        f.liveClock ? f.liveClock : f.stage === 'regular' ? `MD${f.matchday}` : f.stage
      }`}
      homeTeam={f.home_team}
      awayTeam={f.away_team}
      homeScore={f.home_score ?? 0}
      awayScore={f.away_score ?? 0}
      pickStatus={pickStatus}
      pickStatusLabel={pickStatusLabel}
      style={{ marginBottom: 'var(--g4-gap-card-sm)' }}
    />
  );
}

function SectionLabel({ children, accent }) {
  return (
    <div
      style={{
        font: '700 10px/1 var(--g4-font-ui)',
        letterSpacing: '0.5px',
        color: accent ? 'var(--g4-accent)' : 'var(--g4-text-muted)',
        margin: '6px 0 2px',
      }}
    >
      {children}
    </div>
  );
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        appearance: 'none',
        border: active ? '1px solid transparent' : '1px solid var(--g4-border-strong)',
        background: active ? 'var(--g4-ink-block)' : 'var(--g4-surface)',
        color: active ? 'var(--g4-paper)' : 'var(--g4-text-2)',
        font: '600 12px/1 var(--g4-font-ui)',
        padding: '7px 13px',
        borderRadius: 'var(--g4-radius-pill)',
        cursor: 'pointer',
        flex: 'none',
      }}
    >
      {children}
    </button>
  );
}

const S = {
  hubLink: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    boxShadow: 'var(--g4-shadow-card)',
    font: '700 13px/1.2 var(--g4-font-ui)',
    padding: '14px 18px',
    borderRadius: 'var(--g4-radius-card)',
    cursor: 'pointer',
    width: '100%',
    marginTop: 14,
    boxSizing: 'border-box',
  },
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
  liveCount: {
    font: '700 10px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
  },
  pills: {
    display: 'flex',
    gap: 6,
    padding: '12px var(--g4-gutter)',
    overflowX: 'auto',
  },
  body: { padding: '0 var(--g4-gutter)' },
  finishedRow: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card-sm)',
    padding: '11px var(--g4-pad-card)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 'var(--g4-gap-card-sm)',
  },
  upcomingRow: {
    appearance: 'none',
    width: '100%',
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card-sm)',
    padding: '11px var(--g4-pad-card)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 'var(--g4-gap-card-sm)',
    cursor: 'pointer',
    boxSizing: 'border-box',
    color: 'var(--g4-text)',
  },
  finishedMeta: {
    display: 'block',
    font: '600 9px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  finishedScore: {
    display: 'block',
    font: '700 13px/1.3 var(--g4-font-ui)',
    marginTop: 2,
  },
  ptsPill: {
    font: '700 11px/1 var(--g4-font-ui)',
    padding: '5px 10px',
    borderRadius: 'var(--g4-radius-pill)',
    flex: 'none',
  },
  noPick: {
    font: '600 10px/1 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    flex: 'none',
  },
  linkPill: { font: '700 11px/1 var(--g4-font-ui)', flex: 'none' },
  muted: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    padding: '30px 0',
    textAlign: 'center',
  },
};
