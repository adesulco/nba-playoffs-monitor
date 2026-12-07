/**
 * `/` & `/main` — Gibol Home Arena (v3.1.0).
 *
 * Designed for instant first-visit clarity & live matchday action:
 *   1. Clear Gibol Brand Hero & 3-Mode Action Switcher (Matchday Picks · Playoff Brackets · Club Tables)
 *   2. Real-Time 25s Live & Today Scoreboard Strip (Champions League · Premier League · NBA · Super League)
 *   3. Live-First Matchday Arena (defaults to active in-season matches with immediate 15s Rapid-Pick Deck,
 *      followed by upcoming Playoff Bracket tentpoles) + Private WhatsApp Grup Command Card
 *   4. 4-Column Club Standings Predictors & Playoff Bracket Studio Showcases
 *   5. Gibol Footer with subtle bottom KAS Studio · South Jakarta signature
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listFixtures, listPredictions, listMyGrups } from './api.js';
import { listGuestPredictions, getGuestBracket } from './guestStore.js';
import {
  COMPETITIONS,
  getHomeCompetitions,
} from './competitions.js';
import {
  TABLE_PREDICTOR_ORDER,
  TABLE_PREDICTORS,
  loadGuestTableOrder,
} from './tablePredictor.js';
import { skinForCompetition } from './sportSkins.js';
import { getTopology } from './playoffTopology.js';
import useLiveScoreboard from './useLiveScoreboard.js';
import { MatchCard } from './components/primitives4a.jsx';
import Countdown4a from './components/Countdown4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import NicknameNudge4a from './components/NicknameNudge4a.jsx';
import RapidPickDeck4a from './components/RapidPickDeck4a.jsx';
import ClubShield4a, { dualClubMeshStyle } from './components/ClubShield4a.jsx';
import WhatsNewModal4a, { useWhatsNewAutoTrigger } from './components/WhatsNewModal4a.jsx';
import {
  IconChevronRight,
  IconMoon,
  IconSun,
  IconSpark,
  IconBracket,
  IconTrophy,
  IconCheck,
  IconShield,
  IconLiveDot,
  IconTable,
  SportIcon,
} from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { resolveTheme, toggleTheme } from '../lib/theme4a.js';
import { formatMatchTime, formatShortDate } from '../lib/timezone.js';
import SEO from '../components/SEO.jsx';
import { avatarColor } from './avatar.js';

const SPOTLIGHT_SIMULATORS = [
  'M8-KO-2027',
  'UCL-KO-2026-27',
  'ID-Masters-2027',
  'AFL-FINALS-2027',
];

export default function MainShell() {
  return (
    <AuthProvider>
      <MainShellInner />
    </AuthProvider>
  );
}

function MainShellInner() {
  const navigate = useNavigate();
  const arenaRef = useRef(null);
  const { lang, toggleLang, effectiveTimeZone, tzLabel, tzPref, cycleTzPref } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const handleToggleTheme = () => {
    const next = toggleTheme();
    setTheme4aState(next);
  };

  const homeComps = useMemo(() => getHomeCompetitions(), []);
  const liveNowSet = useMemo(() => new Set(homeComps.liveNowKeys), [homeComps]);

  const [competitionKey, setCompetitionKey] = useState(() => homeComps.defaultKey);
  const competition = COMPETITIONS[competitionKey];
  const topology = getTopology(competitionKey);
  const skin = useMemo(
    () => skinForCompetition(competitionKey, competition),
    [competitionKey, competition]
  );

  const { games: liveGames, liveCount } = useLiveScoreboard({ enabled: true });

  const [openFixtures, setOpenFixtures] = useState([]);
  const [pickedIds, setPickedIds] = useState(() => new Set());
  const [grups, setGrups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [pickMode, setPickMode] = useState('rapid');
  const { open: whatsNewOpen, dismiss: dismissWhatsNew } = useWhatsNewAutoTrigger({
    hasSession: Boolean(user),
  });

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const nowMs = Date.now();
      const res = await listFixtures({ league: competitionKey, status: 'scheduled', limit: 200 });
      if (cancelled) return;
      const open = (res?.fixtures || [])
        .filter((f) => new Date(f.lock_at || f.kickoff_at).getTime() > nowMs)
        .sort((a, b) => new Date(a.kickoff_at) - new Date(b.kickoff_at));

      // If default live competition happens to have 0 scheduled rows in DB yet, auto-advance once to the next live key with open fixtures.
      if (open.length === 0 && competitionKey === homeComps.defaultKey && homeComps.liveNowKeys.length > 1) {
        for (const altKey of homeComps.liveNowKeys.slice(1)) {
          const altRes = await listFixtures({ league: altKey, status: 'scheduled', limit: 60 });
          if (cancelled) return;
          const altOpen = (altRes?.fixtures || []).filter(
            (f) => new Date(f.lock_at || f.kickoff_at).getTime() > nowMs
          );
          if (altOpen.length > 0) {
            setCompetitionKey(altKey);
            return;
          }
        }
      }

      setOpenFixtures(open);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [competitionKey, homeComps]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (user) {
        const res = await listPredictions({ competition: competitionKey, limit: 300 });
        if (cancelled) return;
        setPickedIds(new Set((res?.predictions || []).map((p) => p.fixture_id)));
      } else {
        setPickedIds(new Set(listGuestPredictions(competitionKey).map((p) => p.fixture_id)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, competitionKey]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const res = await listMyGrups();
      if (!cancelled && res?.ok) setGrups(res.grups || []);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const nextFixture = openFixtures[0] || null;
  const currentMatchday = nextFixture?.matchday ?? null;
  const unpicked = openFixtures.filter(
    (f) => f.matchday === currentMatchday && !pickedIds.has(f.id)
  );

  const tonight = useMemo(() => {
    const cutoff = now + 24 * 3600 * 1000;
    const soon = openFixtures.filter((f) => new Date(f.kickoff_at).getTime() <= cutoff);
    return (soon.length ? soon : openFixtures).slice(0, 4);
  }, [openFixtures, now]);

  const matchdayDeck = useMemo(() => {
    const sameRound =
      currentMatchday != null
        ? openFixtures.filter((f) => f.matchday === currentMatchday)
        : openFixtures;
    return (sameRound.length ? sameRound : openFixtures).slice(0, 10);
  }, [openFixtures, currentMatchday]);

  const primaryGrup = grups[0] || null;
  const isNight = theme4a === 'dark';

  const guestBracket = useMemo(
    () => (topology ? getGuestBracket(competitionKey, 'full') : null),
    [topology, competitionKey]
  );

  const opensDateLabel = useMemo(() => {
    if (!competition?.openAt) return '';
    return formatShortDate(
      competition.openAt,
      lang,
      { day: 'numeric', month: 'short', year: 'numeric' },
      effectiveTimeZone
    );
  }, [competition?.openAt, lang, effectiveTimeZone]);

  function shapeBadgeLabel(topo) {
    if (!topo) return '';
    if (topo.shape === 'double-elim') return tx('Upper + Lower Bracket', 'Bagan Upper + Lower');
    if (topo.nodes?.some((n) => n.doubleChance)) return tx('Top-8 Double Chance', 'Final Top-8');
    if (topo.shape === 'playoff-series') return tx('Playoff Series', 'Seri Playoff');
    if (topo.shape === 'groups-knockout') return tx('Groups + Knockout', 'Fase Grup + Gugur');
    return tx('Knockout Bracket', 'Fase Gugur');
  }

  function goPick(f) {
    navigate(`/pick/${f.id}?league=${encodeURIComponent(competitionKey)}`);
  }

  function jumpToLiveMatchday() {
    if (!liveNowSet.has(competitionKey) && homeComps.liveNowKeys[0]) {
      setCompetitionKey(homeComps.liveNowKeys[0]);
    }
    arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const tickerGames = useMemo(() => liveGames.slice(0, 8), [liveGames]);

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO
        title={tx(
          "Gibol — Match Predictions, Playoff Brackets & Club Standings",
          "Gibol — Tebak Skor, Bagan Playoff & Prediksi Klasemen Grup WA"
        )}
        description={tx(
          'Predict today’s matchday scores in 15 seconds, simulate playoff brackets in 30 seconds, and rank club standings with your WhatsApp grup. 100% free.',
          'Kunci tebakan skor hari ini dalam 15 detik, simulasikan bagan playoff dalam 30 detik, dan susun prediksi klasemen klub bareng grup WhatsApp kamu. 100% gratis.'
        )}
      />

      {/* Mobile-only compact header (Desktop uses the sticky WebMasthead4a) */}
      <header className="g4-mobile-only-header" style={S.mobileHeader}>
        <Logo4a size={13} />
        <div style={S.headerRight}>
          <button
            type="button"
            onClick={cycleTzPref}
            title={tx(
              `Kickoff timezone: ${tzLabel} (${tzPref === 'auto' ? 'Auto' : tzPref})`,
              `Zona waktu: ${tzLabel} (${tzPref === 'auto' ? 'Otomatis' : tzPref})`
            )}
            style={S.ctrlPill}
          >
            {tzLabel}
          </button>
          <button type="button" onClick={toggleLang} style={S.ctrlPill}>
            {lang === 'id' ? 'ID' : 'EN'}
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={tx('Toggle dark mode', 'Ganti mode gelap/terang')}
            style={S.iconPill}
          >
            {isNight ? <IconSun size={14} /> : <IconMoon size={14} />}
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => navigate('/profil')}
              aria-label={tx('Your profile', 'Profilmu')}
              style={S.avatar}
            >
              {(user.email || 'G').charAt(0).toUpperCase()}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/masuk?next=/')}
              style={S.loginPill}
            >
              {tx('Sign in', 'Masuk')}
            </button>
          )}
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        {/* 1. INSTANT CLARITY BRAND HERO — What Gibol Is & 3 Ways to Play */}
        <section style={S.brandHero} aria-label={tx('Welcome to Gibol', 'Selamat datang di Gibol')}>
          <div style={S.brandHeroTop}>
            <div style={S.brandHeroCopy}>
              <div style={S.brandKicker}>
                <IconLiveDot size={7} style={{ color: 'var(--g4-scarlet-soft)' }} />
                <span>
                  {tx(
                    'SOCIAL SPORTS PREDICTIONS · 100% FREE · ZERO WAGERING',
                    'ARENA PREDIKSI OLAHRAGA SOSIAL · 100% GRATIS · MURNI GENGSI'
                  )}
                </span>
              </div>
              <h1 style={S.brandTitle}>
                {tx(
                  'Predict Today’s Matches. Build Brackets. Rule Your Grup.',
                  'Tebak Skor Hari Ini. Rakit Bagan Juara. Rajai Grup WA-mu.'
                )}
              </h1>
              <p style={S.brandSub}>
                {tx(
                  'Gibol is your free sports prediction clubhouse for Football, NBA, Esports & Badminton — play right away without an account, then invite friends into a private WhatsApp grup.',
                  'Gibol adalah rumah prediksi olahraga gratis untuk Sepak Bola, NBA, Esports & Bulu Tangkis — langsung main tanpa akun, lalu ajak teman adu akurasi di grup WhatsApp.'
                )}
              </p>
            </div>

            <div style={S.brandCtaBox}>
              {primaryGrup ? (
                <button
                  type="button"
                  onClick={() => navigate(`/grup/${primaryGrup.invite_code}`)}
                  style={S.heroGrupCard}
                >
                  <div style={S.grupPanelEyebrow}>{tx('YOUR ACTIVE GRUP', 'GRUP AKTIFMU')}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                    <span
                      style={{
                        ...S.grupAvatar,
                        background: avatarColor(primaryGrup.id || primaryGrup.name),
                      }}
                    >
                      {(primaryGrup.name || 'G').charAt(0).toUpperCase()}
                    </span>
                    <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                      <div style={S.grupPanelTitle}>{primaryGrup.name}</div>
                      <div style={S.grupPanelSub}>
                        {primaryGrup.my_rank
                          ? tx(`Rank #${primaryGrup.my_rank}`, `Peringkat #${primaryGrup.my_rank}`)
                          : tx('Open standings & matrix', 'Buka klasemen & matrix')}
                        {primaryGrup.member_count
                          ? tx(` · ${primaryGrup.member_count} players`, ` · ${primaryGrup.member_count} anggota`)
                          : ''}
                      </div>
                    </div>
                    <IconChevronRight size={16} />
                  </div>
                </button>
              ) : (
                <div style={S.heroNewGrupCard}>
                  <div style={S.grupPanelEyebrow}>{tx('PLAY WITH FRIENDS', 'MAIN BARENG TEMAN')}</div>
                  <div style={S.heroNewGrupTitle}>
                    {tx('Start a private WhatsApp grup in 10 seconds', 'Buat grup WhatsApp pribadi dalam 10 detik')}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button
                      type="button"
                      onClick={() => navigate(`/grup/baru?competition=${encodeURIComponent(competitionKey)}`)}
                      style={S.panelPrimaryBtn}
                    >
                      + {tx('Create Free Grup', 'Buat Grup Gratis')}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/pickem/grup/join')}
                      style={S.panelOutlineBtn}
                    >
                      {tx('Enter Code', 'Pakai Kode')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3 Crystal-Clear Pillar Cards */}
          <div style={S.pillarsGrid}>
            <button type="button" onClick={jumpToLiveMatchday} className="g4-interactive-card" style={S.pillarCard}>
              <div style={S.pillarHead}>
                <span style={{ ...S.pillarBadge, background: 'rgba(255, 82, 56, 0.14)', color: 'var(--g4-scarlet-soft)' }}>
                  <IconSpark size={14} /> 01 · {tx('15 SECONDS', '15 DETIK')}
                </span>
                <span style={S.pillarGo}>{tx('Play below ↓', 'Main di bawah ↓')}</span>
              </div>
              <div style={S.pillarTitle}>{tx('Matchday Score Picks', 'Tebak Skor Pekan Ini')}</div>
              <div style={S.pillarDesc}>
                {tx(
                  'Lock exact scores (+5 pts) & your Jagoan ×2 captain star before kickoff. Sealed till whistle!',
                  'Kunci skor laga hari ini (+5 poin) & bintang Jagoan ×2 sebelum kick-off. Anti-contek!'
                )}
              </div>
            </button>

            <button type="button" onClick={() => navigate('/simulasi')} className="g4-interactive-card" style={S.pillarCard}>
              <div style={S.pillarHead}>
                <span style={{ ...S.pillarBadge, background: 'rgba(56, 189, 248, 0.14)', color: '#38BDF8' }}>
                  <IconBracket size={14} /> 02 · {tx('ZERO LOGIN', 'TANPA AKUN')}
                </span>
                <span style={S.pillarGo}>{tx('Simulate →', 'Buka studio →')}</span>
              </div>
              <div style={S.pillarTitle}>{tx('30s Playoff Brackets', 'Simulasi Bagan Playoff')}</div>
              <div style={S.pillarDesc}>
                {tx(
                  'Map champions across M8 MLBB, Champions League, NBA & BWF trees and export a 9:16 Story Card.',
                  'Rakit skenario juara M8 MLBB, Liga Champions, NBA & BWF lalu unduh kartu Story 9:16.'
                )}
              </div>
            </button>

            <button type="button" onClick={() => navigate('/tools')} className="g4-interactive-card" style={S.pillarCard}>
              <div style={S.pillarHead}>
                <span style={{ ...S.pillarBadge, background: 'rgba(16, 185, 129, 0.14)', color: '#10B981' }}>
                  <IconTable size={14} /> 03 · {tx('4 COMPETITIONS', '4 KOMPETISI')}
                </span>
                <span style={S.pillarGo}>{tx('Rank clubs →', 'Susun tabel →')}</span>
              </div>
              <div style={S.pillarTitle}>{tx('Club Standings Predictor', 'Prediksi Klasemen Klub')}</div>
              <div style={S.pillarDesc}>
                {tx(
                  'Drag & rank clubs from #1 champion to relegation in Super League, Premier League, SPL & AFL.',
                  'Urutkan klub #1 juara sampai zona bawah di Super League, Premier League, SPL & AFL.'
                )}
              </div>
            </button>
          </div>
        </section>

        {/* 2. REAL-TIME 25s LIVE & TODAY SCOREBOARD STRIP */}
        {tickerGames.length > 0 && (
          <section aria-label={tx('Live and today scores', 'Skor live dan jadwal hari ini')}>
            <div style={S.ribbonBar}>
              <span style={S.monoEyebrow}>
                <IconLiveDot size={7} style={{ color: liveCount > 0 ? '#10B981' : 'var(--g4-scarlet-soft)' }} />
                {liveCount > 0
                  ? tx(`LIVE SCOREBOARD · ${liveCount} IN PLAY (AUTO-UPDATES 25s)`, `SKOR LIVE · ${liveCount} SEDANG BERMAIN (UPDATE 25d)`)
                  : tx('TODAY & THIS WEEK SCOREBOARD (LIVE FEED)', 'SKOR & JADWAL HARI INI (UMPAN LIVE)')}
              </span>
              <Link to="/skor" style={S.subtleLink}>
                {tx('Full live scoreboard →', 'Buka semua skor live →')}
              </Link>
            </div>

            <div style={S.tickerStrip}>
              {tickerGames.map((g) => {
                const isLive = g.state === 'live';
                const isFinal = g.state === 'final';
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate('/skor')}
                    style={{
                      ...S.tickerCard,
                      borderLeft: isLive ? '3px solid #10B981' : '1px solid var(--g4-border)',
                    }}
                  >
                    <div style={S.tickerMeta}>
                      <span style={S.tickerComp}>{g.leagueShort}</span>
                      <span
                        style={{
                          ...S.tickerStatus,
                          color: isLive ? '#10B981' : isFinal ? 'var(--g4-muted)' : 'var(--g4-scarlet-soft)',
                        }}
                      >
                        {isLive
                          ? `● ${g.clockLabel}`
                          : isFinal
                          ? 'FT'
                          : formatMatchTime(g.kickoffAt, lang, effectiveTimeZone)}
                      </span>
                    </div>
                    <div style={S.tickerTeamsRow}>
                      <div style={S.tickerTeamLine}>
                        <ClubShield4a name={g.homeName} code={g.homeCode} size={16} />
                        <span style={S.tickerTeamCode}>{g.homeCode}</span>
                        <span style={S.tickerScore}>{g.homeScore ?? '–'}</span>
                      </div>
                      <div style={S.tickerTeamLine}>
                        <ClubShield4a name={g.awayName} code={g.awayCode} size={16} />
                        <span style={S.tickerTeamCode}>{g.awayCode}</span>
                        <span style={S.tickerScore}>{g.awayScore ?? '–'}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Nickname nudge for signed-in users */}
        {user && (
          <NicknameNudge4a user={user} competitionKey={competitionKey} lang={lang} />
        )}

        {/* 3. ACTIVE MATCHDAY & TOURNAMENT ARENA (LIVE COMPETITIONS FIRST!) */}
        <section ref={arenaRef} id="matchday-arena" aria-label={tx('Active matchday and tournaments', 'Laga aktif dan turnamen')}>
          <div style={S.ribbonBar}>
            <span style={S.monoEyebrow}>
              <IconLiveDot size={7} style={{ color: '#10B981' }} />
              {tx('SELECT COMPETITION — LIVE IN-SEASON FIRST', 'PILIH KOMPETISI — LAGA AKTIF HARI INI DI DEPAN')}
            </span>
            <Link to="/aturan" style={S.subtleLink}>
              {tx('Scoring rules (+5 / ×2) →', 'Aturan hitung poin (+5 / ×2) →')}
            </Link>
          </div>

          <div style={S.tentpoleRibbon} role="tablist">
            {homeComps.allKeys.map((k) => {
              const c = COMPETITIONS[k];
              if (!c) return null;
              const active = k === competitionKey;
              const isLiveWindow = liveNowSet.has(k);
              const cSkin = skinForCompetition(k, c);
              const startShort = formatShortDate(
                c.openAt,
                lang,
                { day: 'numeric', month: 'short' },
                effectiveTimeZone
              );
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCompetitionKey(k)}
                  style={{
                    ...S.tentpoleTab,
                    ...(active
                      ? {
                          background: 'var(--g4-ink-block)',
                          color: 'var(--g4-on-ink)',
                          borderColor: 'var(--g4-scarlet-soft)',
                        }
                      : {}),
                  }}
                >
                  <span style={{ color: active ? 'var(--g4-scarlet-soft)' : cSkin.accentHex, display: 'inline-flex' }}>
                    <SportIcon sport={cSkin.key} size={14} />
                  </span>
                  <span>{lang === 'id' ? c.labelI18n.id : c.labelI18n.en}</span>
                  {isLiveWindow ? (
                    <span style={S.livePillBadge}>{tx('LIVE', 'AKTIF')}</span>
                  ) : (
                    <span style={S.tentpoleDate}>{startShort}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Main Interactive Arena Content */}
          <div style={{ marginTop: 14 }}>
            {loading ? (
              <div style={S.heroStage}>
                <p style={S.muted}>{tx('Loading matchday fixtures…', 'Memuat jadwal pertandingan…')}</p>
              </div>
            ) : openFixtures.length > 0 ? (
              <div style={S.liveDeckContainer}>
                <div style={{ ...S.sectionHead, marginBottom: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ ...S.stageTag, color: '#10B981' }}>
                        <SportIcon sport={skin.key} size={14} />
                        {tx('OPEN FOR PREDICTIONS', 'PREDIKSI LAGA DIBUKA')} · {(lang === 'id' ? competition?.labelI18n?.id : competition?.labelI18n?.en || competitionKey).toUpperCase()}
                      </span>
                      {nextFixture?.lock_at && <Countdown4a lockAt={nextFixture.lock_at} style={S.countdownChip} lang={lang} />}
                    </div>
                    <h2 style={S.sectionTitle}>
                      {tx(
                        `Lock ${matchdayDeck.length} Upcoming Match Picks in 15 Seconds`,
                        `Kunci ${matchdayDeck.length} Tebakan Skor Laga Terdekat dalam 15 Detik`
                      )}
                    </h2>
                    <p style={S.sectionSub}>
                      {tx(
                        'Tap + / − to set scores, star one Jagoan ×2 match for double points, and save instantly — no account required to start.',
                        'Ketuk + / − untuk atur skor, pilih satu bintang Jagoan ×2 untuk poin ganda, lalu simpan — langsung jalan tanpa daftar dulu.'
                      )}
                    </p>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {[
                      { key: 'rapid', label: tx('Rapid 15s Deck', 'Mode Cepat 15d') },
                      { key: 'cards', label: tx('Match Cards', 'Kartu Laga') },
                    ].map((m) => {
                      const active = pickMode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setPickMode(m.key)}
                          style={{
                            appearance: 'none',
                            border: active ? '1px solid var(--g4-accent)' : '1px solid var(--g4-border)',
                            background: active ? 'var(--g4-accent)' : 'var(--g4-surface)',
                            color: active ? '#FFFFFF' : 'var(--g4-text-muted)',
                            borderRadius: 8,
                            padding: '7px 12px',
                            font: '700 11.5px/1 var(--g4-font-ui)',
                            cursor: 'pointer',
                          }}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {pickMode === 'rapid' ? (
                  <RapidPickDeck4a
                    fixtures={matchdayDeck}
                    competitionKey={competitionKey}
                    skin={skin}
                    user={user}
                    lang={lang}
                    effectiveTimeZone={effectiveTimeZone}
                    onOpenDetail={goPick}
                    onSaved={(ids) => {
                      setPickedIds((prev) => {
                        const next = new Set(prev);
                        for (const id of ids || []) next.add(id);
                        return next;
                      });
                    }}
                  />
                ) : (
                  <div className="g4-cards-grid">
                    {tonight.map((f) => (
                      <MatchCard
                        key={f.id}
                        skin={skin}
                        eyebrow={`${(competition?.label || '').toUpperCase()} · R${f.matchday}`}
                        timeLabel={formatMatchTime(f.kickoff_at, lang, effectiveTimeZone)}
                        homeTeam={f.home_team}
                        awayTeam={f.away_team}
                        separator={skin.key === 'basket' ? '@' : 'vs'}
                        options={skin.primaryLabels}
                        selected={null}
                        onSelect={() => goPick(f)}
                        onToggleStar={() => goPick(f)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : topology ? (
              <div
                style={{
                  ...S.heroStage,
                  ...(nextFixture
                    ? dualClubMeshStyle(nextFixture.home_team, nextFixture.away_team, { alpha: 0.16 })
                    : null),
                }}
              >
                <div style={S.heroTopMeta}>
                  <span style={{ ...S.stageTag, color: skin.accentHex }}>
                    <SportIcon sport={skin.key} size={14} />
                    {tx('UPCOMING BRACKET PREVIEW', 'SIMULASI AWAL BAGAN')} · {shapeBadgeLabel(topology).toUpperCase()}
                  </span>
                  {topology.lockAt && <Countdown4a lockAt={topology.lockAt} style={S.countdownChip} lang={lang} />}
                </div>

                <h2 style={S.heroHeadline}>
                  {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
                </h2>

                <p style={S.heroSub}>
                  {topology.seedNote
                    ? lang === 'id'
                      ? topology.seedNote.id
                      : topology.seedNote.en
                    : tx(
                        `Official lock opens ${opensDateLabel}. Simulate your dream bracket in 30 seconds right now — zero sign-up required.`,
                        `Penguncian resmi dibuka ${opensDateLabel}. Simulasikan bagan impianmu dalam 30 detik sekarang juga — tanpa perlu akun.`
                      )}
                </p>

                {guestBracket?.slots?.length > 0 && (
                  <div style={S.savedDraftBanner}>
                    <IconCheck size={14} />
                    <span>
                      {tx('Draft bracket saved on this device', 'Draf bagan tersimpan di perangkat ini')}
                    </span>
                  </div>
                )}

                <div style={S.heroActions}>
                  <button
                    type="button"
                    onClick={() => navigate(`/simulasi/${encodeURIComponent(competitionKey)}`)}
                    style={S.primaryBtn}
                  >
                    <IconSpark size={15} />
                    <span>{tx('Simulate Bracket Free (30s)', 'Simulasi Bagan Gratis (30d)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                    style={S.secondaryBtn}
                  >
                    <IconBracket size={15} />
                    <span>{tx('Lock Official Grup Bracket', 'Kunci Bagan Resmi Grup')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div style={S.heroStage}>
                <div style={S.heroTopMeta}>
                  <span style={{ ...S.stageTag, color: skin.accentHex }}>
                    <SportIcon sport={skin.key} size={14} />
                    {tx('UPCOMING COMPETITION', 'KOMPETISI MENDATANG')}
                  </span>
                </div>
                <h2 style={S.heroHeadline}>
                  {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
                </h2>
                <p style={S.heroSub}>
                  {tx(
                    `Matchday window opens ${opensDateLabel}. Create your private WhatsApp grup early and invite friends for free.`,
                    `Jendela pertandingan dibuka ${opensDateLabel}. Siapkan grup WhatsApp pribadimu lebih awal secara gratis.`
                  )}
                </p>
                <div style={S.heroActions}>
                  <button
                    type="button"
                    onClick={() => navigate(`/grup/baru?competition=${encodeURIComponent(competitionKey)}`)}
                    style={S.primaryBtn}
                  >
                    {tx('Create WhatsApp Grup →', 'Buat Grup WhatsApp →')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. 4-COLUMN DESKTOP BENTO: Club Standings Predictors */}
        <section aria-label={tx('Season standings predictors', 'Prediksi klasemen musim')}>
          <div style={S.sectionHead}>
            <div>
              <h2 style={S.sectionTitle}>
                {tx('Season Club Standings Predictors', 'Prediksi Klasemen Klub Musim Penuh')}
              </h2>
              <p style={S.sectionSub}>
                {tx(
                  'Drag or tap to rank clubs from #1 champion to relegation — instant 9:16 share card & grup contest.',
                  'Susun urutan klub dari #1 juara hingga papan bawah — bagikan kartu 9:16 atau adu di grup.'
                )}
              </p>
            </div>
            <button type="button" onClick={() => navigate('/tools')} style={S.sectionLinkBtn}>
              {tx('View all 4 predictors →', 'Buka semua prediksi klasemen →')}
            </button>
          </div>

          <div className="g4-bento-4">
            {TABLE_PREDICTOR_ORDER.map((slug) => {
              const p = TABLE_PREDICTORS[slug];
              const saved = loadGuestTableOrder(slug);
              const clubsByCode = Object.fromEntries(p.clubs.map((c) => [c.code, c]));
              const previewCodes = (saved && saved.length >= 3 ? saved : p.clubs.map((c) => c.code)).slice(0, 3);
              const hasSaved = Boolean(saved && saved.length > 0);
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => navigate(`/tools/${slug}`)}
                  className="g4-interactive-card"
                  style={{ ...S.bentoTableCard, borderTop: `3px solid ${p.accent}` }}
                >
                  <div style={S.bentoTopMeta}>
                    <span
                      style={{
                        ...S.monoRegion,
                        color: isNight && p.slug === 'premier-league' ? '#C084FC' : p.accent,
                      }}
                    >
                      {p.region} · {p.season}
                    </span>
                    <span style={S.monoClubs}>
                      {tx(`${p.clubs.length} CLUBS`, `${p.clubs.length} KLUB`)}
                    </span>
                  </div>

                  <div style={S.bentoTitle}>{p.title[lang] || p.title.id}</div>

                  <div style={S.miniTable}>
                    {previewCodes.map((code, idx) => {
                      const club = clubsByCode[code];
                      return (
                        <div key={code} style={S.miniTableRow}>
                          <span style={{ ...S.miniRank, ...(idx === 0 ? { color: 'var(--g4-win)', fontWeight: 700 } : null) }}>
                            0{idx + 1}
                          </span>
                          <ClubShield4a name={club?.name || code} code={code} accent={club?.accent} size={18} />
                          <span style={S.miniClubName}>{club?.name || code}</span>
                          <span style={S.miniClubCode}>{code}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={S.bentoFooter}>
                    {hasSaved ? (
                      <span style={S.savedInline}>
                        <IconCheck size={12} /> {tx('Draft saved', 'Tersimpan')}
                      </span>
                    ) : (
                      <span style={S.bentoMutedHint}>{tx('Zero login', 'Tanpa daftar')}</span>
                    )}
                    <span style={S.bentoAction}>{tx('Rank clubs →', 'Susun →')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. 4-COLUMN DESKTOP BENTO: Multi-Sport Playoff Bracket Simulators */}
        <section aria-label={tx('Playoff bracket simulators', 'Simulator bagan playoff')}>
          <div style={S.sectionHead}>
            <div>
              <h2 style={S.sectionTitle}>
                {tx('30-Second Playoff Bracket Studio', 'Studio Simulasi Bagan Playoff 30 Detik')}
              </h2>
              <p style={S.sectionSub}>
                {tx(
                  'Interactive knockout trees across Esports, Football, Badminton, Basketball & Footy — try upsets in 1 tap.',
                  'Pohon bagan gugur interaktif lintas Esports, Sepak Bola, Bulu Tangkis, Basket & Footy — coba skenario kejutan 1-ketuk.'
                )}
              </p>
            </div>
            <button type="button" onClick={() => navigate('/simulasi')} style={S.sectionLinkBtn}>
              {tx('Open bracket studio →', 'Buka studio bagan →')}
            </button>
          </div>

          <div className="g4-bento-4">
            {SPOTLIGHT_SIMULATORS.map((compKey) => {
              const c = COMPETITIONS[compKey];
              const topo = getTopology(compKey);
              if (!c || !topo) return null;
              const cSkin = skinForCompetition(compKey, c);
              return (
                <button
                  key={compKey}
                  type="button"
                  onClick={() => navigate(`/simulasi/${encodeURIComponent(compKey)}`)}
                  className="g4-interactive-card"
                  style={S.bentoSimCard}
                >
                  <div style={S.simIconRow}>
                    <span
                      style={{
                        ...S.sportBadgeBox,
                        color: cSkin.accentHex,
                        background: `${cSkin.accentHex}14`,
                      }}
                    >
                      <SportIcon sport={cSkin.key} size={17} />
                    </span>
                    <span style={S.monoClubs}>{shapeBadgeLabel(topo)}</span>
                  </div>
                  <div style={S.bentoSimTitle}>
                    {lang === 'id' ? c.labelLongI18n?.id || c.labelI18n.id : c.labelLongI18n?.en || c.labelI18n.en}
                  </div>
                  <div style={S.bentoFooter}>
                    <span style={S.bentoMutedHint}>{cSkin.label}</span>
                    <span style={S.bentoAction}>{tx('Simulate →', 'Simulasi →')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6. Community & Leaderboard Strip */}
        <section aria-label={tx('Leaderboards and community', 'Papan nasional dan komunitas')}>
          <div className="g4-cards-grid">
            <button
              type="button"
              onClick={() => navigate('/papan')}
              className="g4-interactive-card"
              style={S.featureStripCard}
            >
              <span style={S.featureIconBox}><IconTrophy size={18} /></span>
              <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                <div style={S.featureTitle}>{tx('National Leaderboard', 'Papan Klasemen Nasional')}</div>
                <div style={S.featureSub}>
                  {tx(
                    'Compare your accuracy, exact-score hits, and Topi Pekan crowns nationwide.',
                    'Bandingkan akurasi tebakan, skor tepat, dan koleksi Topi Pekan secara nasional.'
                  )}
                </div>
              </div>
              <IconChevronRight size={18} />
            </button>

            <button
              type="button"
              onClick={() => navigate('/p/demo-nobar')}
              className="g4-interactive-card"
              style={S.featureStripCard}
            >
              <span style={{ ...S.featureIconBox, color: 'var(--g4-win)', background: 'var(--g4-win-bg)' }}>
                <IconShield size={18} />
              </span>
              <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                <div style={S.featureTitle}>{tx('Cafe & Creator Watch-Party Grups (Nobar)', 'Contoh Grup Kafe & Nobar Komunitas')}</div>
                <div style={S.featureSub}>
                  {tx(
                    'See how cafes, creators, and campus clubs host live big-screen matchday grups.',
                    'Lihat cara kafe, kreator, dan komunitas menggelar adu tebak skor saat nobar.'
                  )}
                </div>
              </div>
              <IconChevronRight size={18} />
            </button>
          </div>
        </section>

        <KasFooter4a lang={lang} />
      </div>

      <WhatsNewModal4a open={whatsNewOpen} onClose={dismissWhatsNew} lang={lang} />
      <TabBar4a active="main" grupCode={primaryGrup?.invite_code} lang={lang} />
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
    paddingBottom: 92,
    boxSizing: 'border-box',
  },
  mobileHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: '12px var(--g4-gutter)',
    borderBottom: '1px solid var(--g4-border)',
    background: 'var(--g4-header-glass)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    position: 'sticky',
    top: 0,
    zIndex: 45,
  },
  headerRight: { display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 },
  ctrlPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 7,
    padding: '5px 8px',
    font: '600 10.5px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  iconPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 7,
    width: 28,
    height: 28,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer',
  },
  loginPill: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 7,
    padding: '6px 11px',
    font: '600 11.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  avatar: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    width: 29,
    height: 29,
    borderRadius: '50%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    font: '700 11.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  body: {
    padding: '18px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 28,
  },
  brandHero: {
    background: 'radial-gradient(circle at 12% 0%, rgba(255, 82, 56, 0.14), transparent 52%), var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '24px 24px 22px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  brandHeroTop: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  brandHeroCopy: {
    flex: '1 1 520px',
    minWidth: 0,
  },
  brandKicker: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    font: '700 10.5px/1.2 var(--g4-font-mono)',
    letterSpacing: '0.1em',
    color: 'var(--g4-scarlet-soft)',
    marginBottom: 10,
  },
  brandTitle: {
    font: '800 clamp(24px, 3vw, 34px)/1.1 var(--g4-font-display)',
    letterSpacing: '-0.035em',
    margin: '0 0 10px',
    color: 'var(--g4-text)',
  },
  brandSub: {
    font: '400 14.5px/1.55 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
    maxWidth: 680,
  },
  brandCtaBox: {
    flex: '1 1 300px',
    maxWidth: 380,
  },
  heroGrupCard: {
    appearance: 'none',
    width: '100%',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 14,
    padding: '14px 16px',
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  heroNewGrupCard: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 14,
    padding: '15px 16px',
  },
  heroNewGrupTitle: {
    font: '700 15px/1.3 var(--g4-font-display)',
    color: 'var(--g4-text)',
    marginTop: 5,
  },
  panelOutlineBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '9px 12px',
    font: '600 12.5px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  pillarsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
    gap: 12,
  },
  pillarCard: {
    appearance: 'none',
    textAlign: 'left',
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: 13,
    padding: '14px 15px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
    color: 'var(--g4-text)',
  },
  pillarHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillarBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '4px 8px',
    borderRadius: 7,
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
  },
  pillarGo: {
    font: '600 11.5px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
  },
  pillarTitle: {
    font: '700 16px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.02em',
  },
  pillarDesc: {
    font: '400 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  tickerStrip: {
    display: 'flex',
    gap: 10,
    overflowX: 'auto',
    paddingBottom: 4,
    scrollbarWidth: 'none',
  },
  tickerCard: {
    appearance: 'none',
    textAlign: 'left',
    minWidth: 168,
    flexShrink: 0,
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 11,
    padding: '10px 12px',
    cursor: 'pointer',
    color: 'var(--g4-text)',
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
  },
  tickerMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
  },
  tickerComp: {
    color: 'var(--g4-muted)',
  },
  tickerStatus: {
    fontWeight: 700,
  },
  tickerTeamsRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  tickerTeamLine: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
  },
  tickerTeamCode: {
    font: '700 12.5px/1.2 var(--g4-font-ui)',
    flex: 1,
  },
  tickerScore: {
    font: '700 13px/1.2 var(--g4-font-mono)',
  },
  livePillBadge: {
    padding: '2px 6px',
    borderRadius: 999,
    background: 'rgba(16, 185, 129, 0.16)',
    color: '#10B981',
    font: '700 9.5px/1.1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
  },
  liveDeckContainer: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '20px',
    boxShadow: 'var(--g4-shadow-card)',
  },
  ribbonBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  monoEyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    font: '700 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.09em',
    color: 'var(--g4-text-muted)',
  },
  subtleLink: {
    font: '600 12px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    textDecoration: 'none',
  },
  tentpoleRibbon: {
    display: 'flex',
    gap: 7,
    overflowX: 'auto',
    paddingBottom: 4,
    scrollbarWidth: 'none',
  },
  tentpoleTab: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '8px 12px',
    font: '600 12px/1.1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
  },
  tentpoleDate: {
    font: '500 10.5px/1 var(--g4-font-mono)',
    opacity: 0.68,
  },
  heroStage: {
    background: 'var(--g4-surface)',
    backgroundImage: 'var(--g4-dot-grid)',
    backgroundSize: '20px 20px',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '22px 22px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTopMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  stageTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    font: '700 11px/1.1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
  },
  countdownChip: {
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
  },
  heroHeadline: {
    font: '700 var(--g4-size-hero)/1.12 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
    color: 'var(--g4-text)',
  },
  heroSub: {
    font: '400 14px/1.55 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
    maxWidth: 640,
  },
  savedDraftBanner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    borderRadius: 8,
    padding: '6px 10px',
    font: '600 12px/1.2 var(--g4-font-ui)',
  },
  heroActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '12px 18px',
    font: '600 13.5px/1.1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: 'pointer',
    flex: '1 1 200px',
  },
  secondaryBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '12px 18px',
    font: '600 13.5px/1.1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  grupPanelEyebrow: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.1em',
    color: 'var(--g4-scarlet-soft)',
  },
  grupPanelTitle: {
    font: '700 15.5px/1.2 var(--g4-font-display)',
  },
  grupPanelSub: {
    font: '500 12px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  panelPrimaryBtn: {
    appearance: 'none',
    border: 'none',
    flex: 1,
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 8,
    padding: '9px 12px',
    font: '600 12.5px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  sectionHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    font: '700 20px/1.15 var(--g4-font-display)',
    letterSpacing: '-0.025em',
    margin: 0,
    color: 'var(--g4-text)',
  },
  sectionSub: {
    font: '400 13px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '4px 0 0',
  },
  sectionLinkBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-accent)',
    font: '600 13px/1 var(--g4-font-ui)',
    padding: 0,
    cursor: 'pointer',
  },
  bentoTableCard: {
    appearance: 'none',
    textAlign: 'left',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '15px 16px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    width: '100%',
    boxSizing: 'border-box',
  },
  bentoTopMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  monoRegion: {
    font: '700 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
  },
  monoClubs: {
    font: '600 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    color: 'var(--g4-muted)',
  },
  bentoTitle: {
    font: '700 16.5px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.02em',
  },
  miniTable: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-soft)',
    borderRadius: 9,
    padding: '6px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  miniTableRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    font: '500 12px/1.35 var(--g4-font-ui)',
  },
  miniRank: {
    font: '600 10.5px/1 var(--g4-font-mono)',
    color: 'var(--g4-muted)',
    width: 18,
  },
  miniClubName: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'var(--g4-text)',
    fontWeight: 600,
  },
  miniClubCode: {
    font: '600 10px/1 var(--g4-font-mono)',
    color: 'var(--g4-muted)',
  },
  bentoFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: 6,
    borderTop: '1px solid var(--g4-border-soft)',
  },
  savedInline: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    font: '600 11.5px/1 var(--g4-font-ui)',
    color: 'var(--g4-win)',
  },
  bentoMutedHint: {
    font: '500 11.5px/1 var(--g4-font-ui)',
    color: 'var(--g4-muted)',
  },
  bentoAction: {
    font: '600 12.5px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    whiteSpace: 'nowrap',
  },
  bentoSimCard: {
    appearance: 'none',
    textAlign: 'left',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '15px 16px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    width: '100%',
    boxSizing: 'border-box',
  },
  simIconRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sportBadgeBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoSimTitle: {
    font: '700 15.5px/1.25 var(--g4-font-display)',
    letterSpacing: '-0.02em',
    color: 'var(--g4-text)',
  },
  featureStripCard: {
    appearance: 'none',
    width: '100%',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '16px 18px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  featureIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureTitle: {
    font: '700 15.5px/1.25 var(--g4-font-display)',
    letterSpacing: '-0.015em',
  },
  featureSub: {
    font: '400 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 3,
  },
  grupAvatar: {
    width: 34,
    height: 34,
    borderRadius: '50%',
    color: '#FFFFFF',
    font: '700 13px/1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  muted: {
    font: '500 13.5px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
};
