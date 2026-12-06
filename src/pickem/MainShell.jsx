/**
 * `/` & `/main` — Gibol × KAS Studio Arena Home (v2.0.0).
 *
 * True Desktop Web + Mobile App architecture:
 *   - Desktop (>=900px): sticky full-width WebMasthead4a + 1256px multi-column
 *     editorial workspace (7fr/5fr asymmetric split hero, 4-column broadcast
 *     standings bento grid, 4-column multi-sport bracket grid, KAS Studio footer)
 *   - Mobile (<900px): slim single-row mobile header + crisp thumb-friendly stack
 *     + frosted 4-tab bottom navigation
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listFixtures, listPredictions, listMyGrups } from './api.js';
import { listGuestPredictions, getGuestBracket } from './guestStore.js';
import {
  COMPETITIONS,
  PLAYOFF_COMPETITION_ORDER,
  defaultPlayoffCompetitionKey,
} from './competitions.js';
import {
  TABLE_PREDICTOR_ORDER,
  TABLE_PREDICTORS,
  loadGuestTableOrder,
} from './tablePredictor.js';
import { skinForCompetition } from './sportSkins.js';
import { getTopology } from './playoffTopology.js';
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
  const { lang, toggleLang, effectiveTimeZone, tzLabel, tzPref, cycleTzPref } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const handleToggleTheme = () => {
    const next = toggleTheme();
    setTheme4aState(next);
  };

  const [competitionKey, setCompetitionKey] = useState(() => defaultPlayoffCompetitionKey());
  const competition = COMPETITIONS[competitionKey];
  const topology = getTopology(competitionKey);
  const skin = useMemo(
    () => skinForCompetition(competitionKey, competition),
    [competitionKey, competition]
  );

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
      setOpenFixtures(open);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [competitionKey]);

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
    return () => { cancelled = true; };
  }, [user, competitionKey]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const res = await listMyGrups();
      if (!cancelled && res?.ok) setGrups(res.grups || []);
    })();
    return () => { cancelled = true; };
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
      effectiveTimeZone,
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

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO
        title={tx(
          "Gibol — Playoff Bracket, Standings Predictor & Score Pick'em | KAS Studio",
          "Gibol — Simulasi Bagan, Prediksi Klasemen & Tebak Skor Grup WA | KAS Studio"
        )}
        description={tx(
          'Simulate playoff brackets in 30 seconds, rank club standings, and play score Pick’em with your WhatsApp grup. 100% free by KAS Studio.',
          'Simulasikan bagan playoff dalam 30 detik, susun prediksi klasemen klub, dan tebak skor bareng grup WhatsApp kamu. 100% gratis karya KAS Studio.'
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
        {/* Tournament Calendar Selector Strip (Vector Sport Icons, Zero Emojis) */}
        <section aria-label={tx('Tournament calendar', 'Kalender turnamen')}>
          <div style={S.ribbonBar}>
            <span style={S.monoEyebrow}>
              <IconLiveDot size={7} style={{ color: 'var(--g4-scarlet)' }} />
              {tx('TOURNAMENT SLATE', 'KALENDER TURNAMEN')}
            </span>
            <Link to="/aturan" style={S.subtleLink}>
              {tx('How points work →', 'Panduan hitung poin →')}
            </Link>
          </div>
          <div style={S.tentpoleRibbon} role="tablist">
            {PLAYOFF_COMPETITION_ORDER.map((k) => {
              const c = COMPETITIONS[k];
              if (!c) return null;
              const active = k === competitionKey;
              const cSkin = skinForCompetition(k, c);
              const startShort = formatShortDate(
                c.openAt,
                lang,
                { day: 'numeric', month: 'short' },
                effectiveTimeZone,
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
                          borderColor: 'var(--g4-ink-block)',
                        }
                      : {}),
                  }}
                >
                  <span style={{ color: active ? 'var(--g4-scarlet-soft)' : cSkin.accentHex, display: 'inline-flex' }}>
                    <SportIcon sport={cSkin.key} size={14} />
                  </span>
                  <span>{lang === 'id' ? c.labelI18n.id : c.labelI18n.en}</span>
                  <span style={S.tentpoleDate}>{startShort}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ASYMMETRIC SPLIT HERO: Main Playoff Stage (Left) + Command & Guide Panel (Right) */}
        <div className="g4-hero-split">
          {/* Left Stage: Featured Tournament / Open Matchday */}
          {loading ? (
            <div style={S.heroStage}>
              <p style={S.muted}>{tx('Loading arena…', 'Memuat arena…')}</p>
            </div>
          ) : unpicked.length > 0 ? (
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
                  {tx('MATCHDAY OPEN', 'PICK LAGA DIBUKA')} · {(lang === 'id' ? competition?.labelI18n?.id : competition?.labelI18n?.en || competitionKey).toUpperCase()}
                </span>
                {nextFixture?.lock_at && <Countdown4a lockAt={nextFixture.lock_at} style={S.countdownChip} lang={lang} />}
              </div>
              <h1 style={S.heroHeadline}>
                {tx(
                  `${unpicked.length} match prediction${unpicked.length === 1 ? '' : 's'} ready to lock`,
                  `${unpicked.length} prediksi laga siap kamu kunci`
                )}
              </h1>
              {nextFixture && (
                <p style={{ ...S.heroSub, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
                  <span>{tx('Up next:', 'Laga terdekat:')}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--g4-text)', fontWeight: 700 }}>
                    <ClubShield4a name={nextFixture.home_team} size={20} />
                    <span>{nextFixture.home_team}</span>
                    <span style={{ color: 'var(--g4-text-muted)', fontWeight: 600 }}>vs</span>
                    <span>{nextFixture.away_team}</span>
                    <ClubShield4a name={nextFixture.away_team} size={20} />
                  </span>
                  {primaryGrup ? <span>{`· ${primaryGrup.name}`}</span> : null}
                </p>
              )}
              <div style={S.heroActions}>
                <button type="button" onClick={() => goPick(unpicked[0])} style={S.primaryBtn}>
                  {tx('Make Match Pick →', 'Isi Prediksi Laga →')}
                </button>
                {topology && (
                  <button
                    type="button"
                    onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                    style={S.secondaryBtn}
                  >
                    {tx('View Official Bracket', 'Buka Bagan Resmi')}
                  </button>
                )}
              </div>
            </div>
          ) : topology ? (
            <div style={S.heroStage}>
              <div style={S.heroTopMeta}>
                <span style={{ ...S.stageTag, color: skin.accentHex }}>
                  <SportIcon sport={skin.key} size={14} />
                  {shapeBadgeLabel(topology).toUpperCase()}
                </span>
                {topology.lockAt && <Countdown4a lockAt={topology.lockAt} style={S.countdownChip} lang={lang} />}
              </div>

              <h1 style={S.heroHeadline}>
                {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
              </h1>

              <p style={S.heroSub}>
                {topology.seedNote
                  ? (lang === 'id' ? topology.seedNote.id : topology.seedNote.en)
                  : tx(
                      `Bracket window opens ${opensDateLabel}. Build and share your scenario in 30 seconds — no sign-up required to try.`,
                      `Jendela bagan dibuka ${opensDateLabel}. Susun & bagikan skenario juaramu dalam 30 detik — bisa langsung dicoba tanpa akun.`
                    )}
              </p>

              {guestBracket?.slots?.length > 0 && (
                <div style={S.savedDraftBanner}>
                  <IconCheck size={14} />
                  <span>
                    {tx('Draft bracket saved on this device', 'Draf bagan sudah tersimpan di perangkat ini')}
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
                  <span>{tx('Simulate Bracket Free', 'Mulai Simulasi Bagan')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                  style={S.secondaryBtn}
                >
                  <IconBracket size={15} />
                  <span>{tx('Lock Official Bracket', 'Kunci Bagan Resmi')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div style={S.heroStage}>
              <div style={S.heroTopMeta}>
                <span style={{ ...S.stageTag, color: skin.accentHex }}>
                  <SportIcon sport={skin.key} size={14} />
                  {tx('5-WEEK TITLE RUN-IN', '5 PEKAN PENENTUAN JUARA')}
                </span>
              </div>
              <h1 style={S.heroHeadline}>
                {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
              </h1>
              <p style={S.heroSub}>
                {tx(
                  `Window opens ${opensDateLabel}. Create your private WhatsApp grup early and invite up to 10 friends for free.`,
                  `Jendela dibuka ${opensDateLabel}. Siapkan grup WhatsApp pribadimu lebih awal — gratis hingga 10 teman.`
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

          {/* Right Command Panel: Your WA Grup + Crisp 3-Step Overview */}
          <aside style={S.commandPanel} aria-label={tx('Your grup and quick guide', 'Grup kamu dan panduan cepat')}>
            {primaryGrup ? (
              <button
                type="button"
                onClick={() => navigate(`/grup/${primaryGrup.invite_code}`)}
                className="g4-interactive-card"
                style={S.activeGrupPanel}
              >
                <div style={S.grupPanelTop}>
                  <span style={S.grupPanelEyebrow}>{tx('YOUR ACTIVE GRUP', 'GRUP AKTIFMU')}</span>
                  <IconChevronRight size={16} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                  <span
                    style={{
                      ...S.grupAvatar,
                      background: avatarColor(primaryGrup.id || primaryGrup.name),
                    }}
                  >
                    {(primaryGrup.name || 'G').charAt(0).toUpperCase()}
                  </span>
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div style={S.grupPanelTitle}>{primaryGrup.name}</div>
                    <div style={S.grupPanelSub}>
                      {primaryGrup.my_rank
                        ? tx(`Rank #${primaryGrup.my_rank}`, `Peringkat #${primaryGrup.my_rank}`)
                        : tx('Open grup standings', 'Lihat klasemen grup')}
                      {primaryGrup.member_count
                        ? tx(` · ${primaryGrup.member_count} players`, ` · ${primaryGrup.member_count} anggota`)
                        : ''}
                    </div>
                  </div>
                </div>
              </button>
            ) : (
              <div style={S.startGrupPanel}>
                <div style={S.grupPanelEyebrow}>{tx('PRIVATE WHATSAPP GRUP', 'GRUP WHATSAPP PRIBADI')}</div>
                <div style={S.startGrupTitle}>
                  {tx('Play together — free up to 10 friends.', 'Main bareng teman — gratis s/d 10 anggota.')}
                </div>
                <p style={S.startGrupSub}>
                  {tx(
                    'One invite link for brackets, season standings, and match scores. Zero ads, zero money.',
                    'Satu link undangan untuk adu bagan, klasemen musim, dan tebak skor. Tanpa iklan, murni gengsi.'
                  )}
                </p>
                <div style={S.startGrupBtns}>
                  <button
                    type="button"
                    onClick={() => navigate(`/grup/baru?competition=${encodeURIComponent(competitionKey)}`)}
                    style={S.panelPrimaryBtn}
                  >
                    + {tx('Create Grup', 'Buat Grup')}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/pickem/grup/join')}
                    style={S.panelGhostBtn}
                  >
                    {tx('Have a code?', 'Punya kode?')}
                  </button>
                </div>
              </div>
            )}

            <div style={S.howPanel}>
              <div style={S.howHeader}>
                <span>{tx('HOW IT WORKS', '3 LANGKAH MAIN')}</span>
                <span style={{ color: 'var(--g4-win)' }}>{tx('100% Free', '100% Gratis')}</span>
              </div>
              <div style={S.howRow}>
                <span style={S.howIconWrap}><IconSpark size={14} /></span>
                <div>
                  <div style={S.howTitle}>{tx('Simulate Instantly', 'Simulasi Tanpa Akun')}</div>
                  <div style={S.howSub}>{tx('Test brackets & tables in 30 seconds', 'Racik bagan & klasemen dalam 30 detik')}</div>
                </div>
              </div>
              <div style={S.howRow}>
                <span style={S.howIconWrap}><IconBracket size={14} /></span>
                <div>
                  <div style={S.howTitle}>{tx('Lock Your Predictions', 'Kunci Prediksimu')}</div>
                  <div style={S.howSub}>{tx('Exact scores (+5), Jagoan (×2), Underdog (×1.5)', 'Skor tepat (+5), Jagoan (×2), Kejutan (×1.5)')}</div>
                </div>
              </div>
              <div style={{ ...S.howRow, borderBottom: 'none', paddingBottom: 0 }}>
                <span style={S.howIconWrap}><IconTrophy size={14} /></span>
                <div>
                  <div style={S.howTitle}>{tx('Climb Grup Standings', 'Adu Gengsi Grup WA')}</div>
                  <div style={S.howSub}>{tx('Earn Topi Pekan & share 1-tap WA recaps', 'Raih Topi Pekan & kirim rekap otomatis ke WA')}</div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Nickname nudge for signed-in users */}
        {user && (
          <NicknameNudge4a user={user} competitionKey={competitionKey} lang={lang} />
        )}

        {/* Upcoming / Tonight's Matches + RapidPickDeck4a */}
        {tonight.length > 0 && (
          <section aria-label={tx('Upcoming matches', 'Jadwal pertandingan')}>
            <div style={{ ...S.sectionHead, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={S.sectionTitle}>
                  {isNight ? tx('Matchday Floodlight Deck', 'Arena Laga Pekan Ini') : tx('Upcoming Matchday', 'Jadwal Laga Berikutnya')}
                </h2>
                <p style={S.sectionSub}>
                  {pickMode === 'rapid'
                    ? tx(
                        'Set exact scores or margins across the full round on one screen — zero login required.',
                        'Atur skor akhir atau selisih poin seluruh pekan dalam satu layar — tanpa perlu daftar dulu.'
                      )
                    : tx(
                        'Tap any match card to open its full prediction & crowd-pulse sheet.',
                        'Ketuk kartu laga untuk membuka lembar prediksi lengkap & konsensus publik.'
                      )}
                </p>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {[
                  { key: 'rapid', label: tx('Rapid Deck', 'Mode Cepat') },
                  { key: 'cards', label: tx('Classic Cards', 'Kartu Klasik') },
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
                        padding: '6px 11px',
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
          </section>
        )}

        {/* 4-COLUMN DESKTOP BENTO: Regional Standings Predictors */}
        <section aria-label={tx('Season standings predictors', 'Prediksi klasemen musim')}>
          <div style={S.sectionHead}>
            <div>
              <h2 style={S.sectionTitle}>
                {tx('Season Standings Predictors', 'Prediksi Klasemen Musim')}
              </h2>
              <p style={S.sectionSub}>
                {tx(
                  'Drag or tap to rank clubs from #1 champion to relegation — instant share card & grup contest.',
                  'Susun urutan klub dari #1 juara hingga papan bawah — bagikan kartu atau kunci ke klasemen grup.'
                )}
              </p>
            </div>
            <button type="button" onClick={() => navigate('/tools')} style={S.sectionLinkBtn}>
              {tx('View all predictors →', 'Semua alat prediksi →')}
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
                    <span style={S.bentoAction}>{tx('Rank table →', 'Susun →')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4-COLUMN DESKTOP BENTO: Multi-Sport Playoff Bracket Simulators */}
        <section aria-label={tx('Playoff bracket simulators', 'Simulator bagan playoff')}>
          <div style={S.sectionHead}>
            <div>
              <h2 style={S.sectionTitle}>
                {tx('Playoff Bracket Arena', 'Arena Simulasi Bagan Playoff')}
              </h2>
              <p style={S.sectionSub}>
                {tx(
                  'Interactive knockout trees across Football, Esports, Badminton, Basketball, and Footy.',
                  'Pohon bagan interaktif lintas Sepak Bola, Esports, Bulu Tangkis, Basket, dan Footy.'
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

        {/* Community & Leaderboard Strip (2-column on desktop) */}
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
                    'Compare your accuracy, exact-score hits, and TDM tiebreakers nationwide.',
                    'Bandingkan akurasi tebakan, skor tepat, dan selisih TDM kamu secara nasional.'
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
                <div style={S.featureTitle}>{tx('Verified Watch-Party & Community Pools', 'Contoh Grup Partner & Nobar Komunitas')}</div>
                <div style={S.featureSub}>
                  {tx(
                    'Preview how cafés, creators, and campus clubs host custom branded pools.',
                    'Lihat contoh tampilan grup komunitas & acara nobar resmi dengan slot apresiasi merch.'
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
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  ribbonBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  monoEyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    font: '600 10.5px/1 var(--g4-font-mono)',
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
    font: '600 11px/1.1 var(--g4-font-mono)',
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
    maxWidth: 620,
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
  commandPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  activeGrupPanel: {
    appearance: 'none',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    border: '1px solid var(--g4-ink-block-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '15px 16px',
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  grupPanelTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    opacity: 0.72,
  },
  grupPanelEyebrow: {
    font: '600 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.1em',
    color: 'var(--g4-scarlet-soft)',
  },
  grupPanelTitle: {
    font: '700 16px/1.2 var(--g4-font-display)',
  },
  grupPanelSub: {
    font: '500 12px/1.3 var(--g4-font-ui)',
    opacity: 0.78,
    marginTop: 2,
  },
  startGrupPanel: {
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    border: '1px solid var(--g4-ink-block-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '16px',
  },
  startGrupTitle: {
    font: '700 16.5px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.02em',
    marginTop: 6,
  },
  startGrupSub: {
    font: '400 12.5px/1.5 var(--g4-font-ui)',
    opacity: 0.78,
    margin: '6px 0 12px',
  },
  startGrupBtns: {
    display: 'flex',
    gap: 8,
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
  panelGhostBtn: {
    appearance: 'none',
    border: '1px solid rgba(255, 255, 255, 0.22)',
    background: 'transparent',
    color: 'var(--g4-on-ink)',
    borderRadius: 8,
    padding: '9px 12px',
    font: '600 12.5px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  howPanel: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    flex: 1,
  },
  howHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    font: '600 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.09em',
    color: 'var(--g4-muted)',
  },
  howRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    paddingBottom: 9,
    borderBottom: '1px solid var(--g4-border-soft)',
  },
  howIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 7,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  howTitle: {
    font: '600 13px/1.25 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  howSub: {
    font: '400 11.5px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 1,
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
  monoCount: {
    font: '600 11px/1 var(--g4-font-mono)',
    color: 'var(--g4-muted)',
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
