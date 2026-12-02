/**
 * `/` & `/main` — Gibol Playoff & Standings Arena · Sistem 4a (v1.0.1).
 *
 * Designed for sports fans of all ages across mobile (390px) and desktop
 * (900px–1440px+):
 *   1. Clean masthead with timezone pill (WIB/SGT/AEST), ID/EN, Edisi Malam,
 *      and clear Sign-In / Profile button
 *   2. Friendly 3-step orientation banner for guests (100% free, zero-login
 *      sandbox, pure WhatsApp grup bragging rights)
 *   3. Playoff Tentpole Calendar Ribbon + Smart Hero (Picks Due / Bracket Sim)
 *   4. Responsive 2-column desktop / 1-column mobile playable grids:
 *      - Tonight / Upcoming MatchCards
 *      - Instant Regional Standings Predictors (Super League, EPL, SPL, AFL)
 *      - Spotlight Playoff Simulators across sports
 *      - WhatsApp Grup & Papan Nasional cards + clean KAS Studio trust footer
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
import SideRail4a from './components/SideRail4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import NicknameNudge4a from './components/NicknameNudge4a.jsx';
import { IconChevronRight, IconMoon, IconSun } from './components/icons4a.jsx';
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

  const primaryGrup = grups[0] || null;
  const isNight = theme4a === 'dark';
  const dateLabel = formatShortDate(new Date(), lang, { day: 'numeric', month: 'short' }, effectiveTimeZone);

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
    if (topo.nodes?.some((n) => n.doubleChance)) return tx('Top-8 Finals', 'Final Top-8');
    if (topo.shape === 'playoff-series') return tx('Playoff Series', 'Seri Playoff');
    if (topo.shape === 'groups-knockout') return tx('Groups + Knockout', 'Grup + Fase Gugur');
    return tx('Knockout Bracket', 'Bagan Fase Gugur');
  }

  function goPick(f) {
    navigate(`/pick/${f.id}?league=${encodeURIComponent(competitionKey)}`);
  }

  return (
    <div className="g4-shell g4-has-rail" style={S.shell}>
      <SEO
        title={tx(
          "Gibol — Playoff Bracket, Standings Predictor & Score Pick'em",
          "Gibol — Simulasi Bagan, Prediksi Klasemen & Tebak Skor Grup WA"
        )}
        description={tx(
          'Simulate playoff brackets in 30 seconds, rank club standings, and play score Pick’em with your WhatsApp grup. 100% free — pure bragging rights.',
          'Simulasikan bagan playoff dalam 30 detik, susun prediksi klasemen klub, dan tebak skor bareng grup WhatsApp kamu. Gratis — murni adu gengsi.'
        )}
      />

      {/* Masthead — brand + edition/date + timezone + ID/EN + theme + Sign in / Profile */}
      <header style={S.header}>
        <div style={S.headerLeft}>
          <Logo4a size={13} />
          <div style={{ minWidth: 0 }}>
            <span style={S.headerTitle}>
              {isNight ? tx('Night Edition', 'Edisi Malam') : tx('Sports Pick’em', 'Arena Prediksi')} · {dateLabel}
            </span>
          </div>
        </div>
        <div style={S.headerRight}>
          <button
            type="button"
            onClick={cycleTzPref}
            title={tx(
              `Kickoff timezone: ${tzLabel} (${tzPref === 'auto' ? 'Auto' : tzPref})`,
              `Zona waktu kickoff: ${tzLabel} (${tzPref === 'auto' ? 'Otomatis' : tzPref})`
            )}
            aria-label={tx(`Switch timezone (${tzLabel})`, `Ganti zona waktu (${tzLabel})`)}
            style={S.ctrlPill}
          >
            {tzLabel}
          </button>
          <button
            type="button"
            onClick={toggleLang}
            aria-label={tx('Switch to Bahasa Indonesia', 'Ganti ke Bahasa Inggris')}
            style={S.ctrlPill}
          >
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
        {/* Welcoming orientation card for first-time / signed-out fans of all ages */}
        {!user && (
          <section style={S.welcomeCard} aria-label={tx('How Gibol works', 'Cara main di Gibol')}>
            <div style={S.trustRow}>
              <span style={S.trustPillScarlet}>{tx('100% FREE', '100% GRATIS')}</span>
              <span style={S.trustPill}>{tx('NO LOGIN TO TRY', 'COBA TANPA AKUN')}</span>
              <span style={S.trustPill}>{tx('PURE BRAGGING RIGHTS', 'MURNI ADU GENGSI')}</span>
            </div>
            <h1 style={S.welcomeHeading}>
              {tx(
                'Predict brackets, club standings, and match scores with your WhatsApp grup.',
                'Racik bagan juara, susun klasemen klub, dan tebak skor bareng grup WhatsApp kamu.'
              )}
            </h1>
            <div className="g4-steps-grid" style={{ marginTop: 10 }}>
              <div style={S.stepBox}>
                <span style={S.stepNum}>1</span>
                <div>
                  <div style={S.stepTitle}>{tx('Try in 30s', 'Simulasi 30 Detik')}</div>
                  <div style={S.stepSub}>{tx('Tap winners with zero login', 'Pilih tim juara tanpa daftar')}</div>
                </div>
              </div>
              <div style={S.stepBox}>
                <span style={S.stepNum}>2</span>
                <div>
                  <div style={S.stepTitle}>{tx('Lock Picks', 'Kunci Tebakanmu')}</div>
                  <div style={S.stepSub}>{tx('Brackets, tables, & scores', 'Bagan, klasemen, & skor laga')}</div>
                </div>
              </div>
              <div style={S.stepBox}>
                <span style={S.stepNum}>3</span>
                <div>
                  <div style={S.stepTitle}>{tx('Rival Your Grup', 'Adu di Grup WA')}</div>
                  <div style={S.stepSub}>{tx('Climb standings & share cards', 'Panen poin & bagikan kartu')}</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Playoff Tentpole Switcher Ribbon */}
        <div>
          <div style={S.ribbonHeader}>
            <span style={S.ribbonLabel}>{tx('SELECT TOURNAMENT', 'PILIH TURNAMEN PLAYOFF')}</span>
            <Link to="/aturan" style={S.rulesInlineLink}>
              {tx('Scoring rules →', 'Cara hitung poin →')}
            </Link>
          </div>
          <div style={S.tentpoleRibbon} role="tablist" aria-label={tx('Playoff calendar', 'Kalender Playoff')}>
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
                    ...S.tentpolePill,
                    ...(active
                      ? { background: cSkin.accent, color: '#fff', borderColor: cSkin.accent }
                      : {}),
                  }}
                >
                  <span>{cSkin.emoji} {lang === 'id' ? c.labelI18n.id : c.labelI18n.en}</span>
                  <span style={{ opacity: active ? 0.9 : 0.65, fontSize: 10 }}>{startShort}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Playoff Command Hero */}
        {loading ? (
          <div style={{ ...S.hero, padding: 18 }}>
            <p style={S.muted}>{tx('Loading tournament…', 'Memuat turnamen…')}</p>
          </div>
        ) : unpicked.length > 0 ? (
          <div style={S.hero}>
            <div style={{ ...S.heroStrip, background: skin.accent }}>
              <span>
                {tx('PICKS DUE', 'UTANG PICK')} · {(lang === 'id' ? competition?.labelI18n?.id : competition?.labelI18n?.en || competitionKey).toUpperCase()}
              </span>
              {nextFixture?.lock_at && <Countdown4a lockAt={nextFixture.lock_at} style={S.heroLock} lang={lang} />}
            </div>
            <div style={S.heroBody}>
              <div style={S.heroLine}>
                {tx(
                  `${unpicked.length} pick${unpicked.length === 1 ? '' : 's'} waiting`,
                  `${unpicked.length} pick belum masuk`
                )}
              </div>
              {nextFixture && (
                <p style={S.heroMeta}>
                  {nextFixture.home_team} vs {nextFixture.away_team}
                  {primaryGrup ? ` — ${primaryGrup.name}` : ''}
                </p>
              )}
              <div style={S.heroActions}>
                <button type="button" onClick={() => goPick(unpicked[0])} style={{ ...S.heroCta, background: 'var(--g4-scarlet)', color: '#fff' }}>
                  {tx('Pick match now →', 'Isi pick sekarang →')}
                </button>
                {topology && (
                  <button
                    type="button"
                    onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                    style={S.heroSecondary}
                  >
                    {tx('Open Bracket', 'Buka Bagan')}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : topology ? (
          <div style={S.hero}>
            <div style={{ ...S.heroStrip, background: skin.accent }}>
              <span>
                {skin.emoji} {tx('FEATURED PLAYOFF', 'SOROTAN PLAYOFF')} · {shapeBadgeLabel(topology).toUpperCase()}
              </span>
              {topology.lockAt && <Countdown4a lockAt={topology.lockAt} style={S.heroLock} lang={lang} />}
            </div>
            <div style={S.heroBody}>
              <div style={S.heroTitle}>
                {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
              </div>
              <p style={S.heroMeta}>
                {topology.seedNote
                  ? (lang === 'id' ? topology.seedNote.id : topology.seedNote.en)
                  : tx(`Window opens ${opensDateLabel}.`, `Jendela mulai ${opensDateLabel}.`)}
              </p>
              {guestBracket?.slots?.length > 0 && (
                <div style={S.savedDraftPill}>
                  ✓ {tx('Your draft bracket is saved on this device', 'Draf baganmu sudah tersimpan di perangkat ini')}
                </div>
              )}
              <div style={S.heroActions}>
                <button
                  type="button"
                  onClick={() => navigate(`/simulasi/${encodeURIComponent(competitionKey)}`)}
                  style={{ ...S.heroCta, background: 'var(--g4-scarlet)', color: '#fff' }}
                >
                  ⚡ {tx('Simulate Bracket Free →', 'Coba Simulasi Gratis →')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                  style={S.heroSecondary}
                >
                  {tx('Lock Official Bracket', 'Kunci Bagan Resmi')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={S.heroCalm}>
            <div style={S.heroCalmTitle}>
              {lang === 'id' ? competition?.labelLongI18n?.id : competition?.labelLongI18n?.en}
            </div>
            <p style={S.heroCalmMeta}>
              {tx(
                `5-week title run-in window opens ${opensDateLabel}. Set up your WhatsApp grup early.`,
                `Jendela 5 pekan penentuan dibuka ${opensDateLabel}. Siapkan grup WhatsApp kamu dari sekarang.`
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate(`/grup/baru?competition=${encodeURIComponent(competitionKey)}`)}
              style={{ ...S.heroCta, marginTop: 12 }}
            >
              {tx('Create WhatsApp Grup →', 'Bikin Grup WhatsApp →')}
            </button>
          </div>
        )}

        {/* Nickname nudge for signed-in players */}
        {user && (
          <NicknameNudge4a user={user} competitionKey={competitionKey} lang={lang} />
        )}

        {/* Tonight's / Upcoming Playoff Matches — 2-col on tablet/desktop */}
        {tonight.length > 0 && (
          <section aria-label={tx('Upcoming matches', 'Pertandingan berikutnya')}>
            <div style={S.sectionRule}>
              <span style={S.sectionTitle}>
                {isNight ? tx('Tonight’s Matches', 'Laga Malam Ini') : tx('Upcoming Matches', 'Jadwal Laga Berikutnya')}
              </span>
              <span style={S.sectionMeta}>
                {tx(
                  `${tonight.length} match${tonight.length === 1 ? '' : 'es'}`,
                  `${tonight.length} laga`
                )}
              </span>
            </div>
            <div className="g4-cards-grid" style={{ marginTop: 10 }}>
              {tonight.map((f) => (
                <MatchCard
                  key={f.id}
                  skin={skin}
                  eyebrow={`● ${(competition?.label || '').toUpperCase()} · R${f.matchday}`}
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
          </section>
        )}

        {/* Instant Play: Regional Standings & Ladder Predictors (2x2 on desktop/tablet) */}
        <section aria-label={tx('Season standings predictors', 'Prediksi klasemen musim')}>
          <div style={S.sectionRule}>
            <span style={S.sectionTitle}>
              {tx('Play Now: Standings Predictors', 'Langsung Main: Prediksi Klasemen')}
            </span>
            <button type="button" onClick={() => navigate('/tools')} style={S.sectionActionBtn}>
              {tx('All tools →', 'Semua alat →')}
            </button>
          </div>
          <div className="g4-cards-grid" style={{ marginTop: 10 }}>
            {TABLE_PREDICTOR_ORDER.map((slug) => {
              const p = TABLE_PREDICTORS[slug];
              const saved = loadGuestTableOrder(slug);
              const clubsByCode = Object.fromEntries(p.clubs.map((c) => [c.code, c]));
              const previewCodes = (saved && saved.length >= 3 ? saved : p.clubs.map((c) => c.code)).slice(0, 3);
              const champName = saved?.[0] ? clubsByCode[saved[0]]?.name : null;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => navigate(`/tools/${slug}`)}
                  className="g4-interactive-card"
                  style={S.playableCard}
                >
                  <div style={S.playableTop}>
                    <span style={{ ...S.regionBadge, background: p.accent }}>
                      {p.region} · {p.season}
                    </span>
                    <span style={S.clubCountMeta}>
                      {tx(`${p.clubs.length} clubs`, `${p.clubs.length} klub`)}
                    </span>
                  </div>
                  <div style={S.playableTitle}>{p.title[lang] || p.title.id}</div>
                  <div style={S.previewChipRow}>
                    {previewCodes.map((code, idx) => (
                      <span key={code} style={S.previewClubChip}>
                        #{idx + 1} {code}
                      </span>
                    ))}
                  </div>
                  <div style={S.playableFoot}>
                    {champName ? (
                      <span style={S.savedMiniBadge}>
                        ✓ {tx(`#1 ${champName}`, `#1 ${champName}`)}
                      </span>
                    ) : (
                      <span style={S.playableHint}>
                        {tx('Rank #1 to bottom · Free', 'Susun posisi #1 s/d bawah')}
                      </span>
                    )}
                    <span style={S.playableCtaText}>
                      {tx('Play →', 'Susun →')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Spotlight Multi-Sport Bracket Simulators */}
        <section aria-label={tx('Bracket simulators', 'Simulator bagan olahraga')}>
          <div style={S.sectionRule}>
            <span style={S.sectionTitle}>
              {tx('Multi-Sport Bracket Simulators', 'Simulator Bagan Lintas Olahraga')}
            </span>
            <button type="button" onClick={() => navigate('/simulasi')} style={S.sectionActionBtn}>
              {tx('Open simulator →', 'Buka simulator →')}
            </button>
          </div>
          <div className="g4-cards-grid" style={{ marginTop: 10 }}>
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
                  style={{ ...S.simQuickCard, borderLeft: `4px solid ${cSkin.accent}` }}
                >
                  <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <div style={{ ...S.simQuickEyebrow, color: cSkin.accent }}>
                      {cSkin.emoji} {shapeBadgeLabel(topo)}
                    </div>
                    <div style={S.simQuickTitle}>
                      {lang === 'id' ? c.labelLongI18n?.id || c.labelI18n.id : c.labelLongI18n?.en || c.labelI18n.en}
                    </div>
                  </div>
                  <span style={S.playableCtaText}>{tx('Try →', 'Coba →')}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Grup WhatsApp + Papan Nasional (2-column on desktop/tablet) */}
        <section aria-label={tx('Your grup and national board', 'Grup dan papan nasional')}>
          <div style={S.sectionRule}>
            <span style={S.sectionTitle}>
              {tx('Compete Together', 'Adu Gengsi Bareng Teman')}
            </span>
            <span style={S.sectionMeta}>{tx('WhatsApp & National', 'Grup WA & Nasional')}</span>
          </div>
          <div className="g4-cards-grid" style={{ marginTop: 10 }}>
            {primaryGrup ? (
              <button
                type="button"
                onClick={() => navigate(`/grup/${primaryGrup.invite_code}`)}
                className="g4-interactive-card"
                style={S.grupCard}
              >
                <span
                  style={{
                    ...S.grupAvatar,
                    background: avatarColor(primaryGrup.id || primaryGrup.name),
                  }}
                >
                  {(primaryGrup.name || '?').charAt(0).toUpperCase()}
                </span>
                <span style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                  <span style={S.grupName}>{primaryGrup.name}</span>
                  <span style={S.grupMeta}>
                    {primaryGrup.my_rank
                      ? tx(`Rank #${primaryGrup.my_rank}`, `Peringkat #${primaryGrup.my_rank}`)
                      : tx('View grup standings', 'Lihat klasemen grup')}
                    {primaryGrup.member_count
                      ? tx(` · ${primaryGrup.member_count} members`, ` · ${primaryGrup.member_count} anggota`)
                      : ''}
                  </span>
                </span>
                <IconChevronRight size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate(`/grup/baru?competition=${encodeURIComponent(competitionKey)}`)}
                className="g4-interactive-card"
                style={S.createGrupCard}
              >
                <span style={{ flex: 1, textAlign: 'left' }}>
                  <span style={{ display: 'block', font: '800 15px/1.15 var(--g4-font-display)' }}>
                    {tx('Start a WhatsApp Grup', 'Bikin Grup WhatsApp Baru')}
                  </span>
                  <span style={{ display: 'block', font: '500 12px/1.35 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 4 }}>
                    {tx('Free up to 10 friends · Share 1 link to play.', 'Gratis s/d 10 teman · Cukup bagikan 1 link.')}
                  </span>
                </span>
                <span style={{ font: '800 18px/1 var(--g4-font-display)', color: 'var(--g4-accent)' }}>+</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/papan')}
              className="g4-interactive-card"
              style={S.papanRow}
            >
              <span style={{ flex: 1, textAlign: 'left' }}>
                <span style={{ display: 'block', font: '800 15px/1.15 var(--g4-font-display)' }}>
                  {tx('National Leaderboard', 'Papan Nasional')}
                </span>
                <span style={{ display: 'block', font: '500 12px/1.35 var(--g4-font-ui)', opacity: 0.82, marginTop: 4 }}>
                  {tx('See how your picks rank nationwide.', 'Lihat posisi tebakanmu dibanding seluruh pemain.')}
                </span>
              </span>
              <span style={{ font: '700 16px/1 var(--g4-font-ui)' }}>→</span>
            </button>
          </div>
        </section>

        {/* Clean Trust & Navigation Footer */}
        <footer style={S.footer}>
          <div style={S.footerLinks}>
            <Link to="/aturan" style={S.footerLink}>{tx('Rules & Scoring', 'Aturan & Poin')}</Link>
            <span>·</span>
            <Link to="/tools" style={S.footerLink}>{tx('Predictors', 'Alat Prediksi')}</Link>
            <span>·</span>
            <Link to="/skor" style={S.footerLink}>{tx('Live Scores', 'Skor Live')}</Link>
            <span>·</span>
            <a href="/privacy.html" style={S.footerLink}>{tx('Privacy', 'Privasi')}</a>
            <span>·</span>
            <a href="/support.html" style={S.footerLink}>{tx('Support', 'Bantuan')}</a>
          </div>
          <p style={S.footerCopy}>
            {tx(
              'KAS Studio · South Jakarta · 100% free sports prediction game for friends & family.',
              'KAS Studio · Jakarta Selatan · Permainan prediksi olahraga 100% gratis untuk teman & keluarga.'
            )}
          </p>
        </footer>
      </div>

      <SideRail4a grups={grups} lang={lang} />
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
    paddingBottom: 96,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: '14px 0 10px',
    borderBottom: 'var(--g4-rule-strong) solid var(--g4-text)',
    margin: '0 var(--g4-gutter)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 },
  headerTitle: {
    font: '800 13px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.3px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    display: 'block',
  },
  headerRight: { display: 'flex', alignItems: 'center', gap: 6, flex: 'none' },
  ctrlPill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 9px',
    font: '800 10px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  iconPill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: '50%',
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
    border: '1.5px solid var(--g4-ink-block)',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '6px 11px',
    font: '700 11px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  avatar: {
    appearance: 'none',
    border: 'none',
    width: 30,
    height: 30,
    borderRadius: '50%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  body: {
    padding: '12px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  welcomeCard: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '13px 14px',
  },
  trustRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 8,
  },
  trustPillScarlet: {
    background: 'var(--g4-scarlet)',
    color: '#fff',
    font: '800 9px/1 var(--g4-font-ui)',
    letterSpacing: '0.5px',
    padding: '4px 8px',
    borderRadius: 'var(--g4-radius-pill)',
  },
  trustPill: {
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    font: '700 9px/1 var(--g4-font-ui)',
    letterSpacing: '0.4px',
    padding: '4px 8px',
    borderRadius: 'var(--g4-radius-pill)',
  },
  welcomeHeading: {
    font: '800 17px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.3px',
    margin: 0,
    color: 'var(--g4-text)',
  },
  stepBox: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: 11,
    padding: '8px 9px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 7,
  },
  stepNum: {
    width: 18,
    height: 18,
    borderRadius: '50%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    font: '800 10px/1 var(--g4-font-display)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
    marginTop: 1,
  },
  stepTitle: {
    font: '700 11px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  stepSub: {
    font: '500 10px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  ribbonHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  ribbonLabel: {
    font: '800 10px/1 var(--g4-font-ui)',
    letterSpacing: '0.6px',
    color: 'var(--g4-text-muted)',
  },
  rulesInlineLink: {
    font: '700 11px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    textDecoration: 'none',
  },
  tentpoleRibbon: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 3,
    scrollbarWidth: 'none',
  },
  tentpolePill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '7px 12px',
    font: '700 11px/1.1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  hero: {
    background: 'var(--g4-surface)',
    border: '2px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-hero)',
    overflow: 'hidden',
  },
  heroStrip: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    color: '#fff',
    padding: '8px 16px',
    font: '800 10px/1.2 var(--g4-font-display)',
    letterSpacing: '0.5px',
  },
  heroLock: { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)' },
  heroBody: { padding: '16px' },
  heroLine: {
    font: '800 28px/1.05 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroTitle: {
    font: '800 23px/1.1 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroMeta: {
    font: '500 13px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 0',
  },
  savedDraftPill: {
    marginTop: 9,
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    borderRadius: 9,
    padding: '6px 10px',
    font: '700 11px/1.2 var(--g4-font-ui)',
    display: 'inline-block',
  },
  heroActions: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  heroCta: {
    appearance: 'none',
    border: 'none',
    flex: '1 1 190px',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 16px',
    font: '700 13px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  heroSecondary: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 16px',
    font: '700 13px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  heroCalm: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '16px',
  },
  heroCalmTitle: {
    font: '800 20px/1.1 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroCalmMeta: {
    font: '500 13px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 0',
  },
  sectionRule: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderBottom: '1.5px solid var(--g4-text)',
    paddingBottom: 5,
  },
  sectionTitle: { font: '800 16px/1.15 var(--g4-font-display)' },
  sectionMeta: { font: '600 11px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  sectionActionBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-accent)',
    font: '700 12px/1 var(--g4-font-ui)',
    padding: 0,
    cursor: 'pointer',
  },
  playableCard: {
    appearance: 'none',
    textAlign: 'left',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '13px 14px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    width: '100%',
    boxSizing: 'border-box',
  },
  playableTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  regionBadge: {
    color: '#fff',
    font: '800 10px/1 var(--g4-font-ui)',
    padding: '4px 8px',
    borderRadius: 'var(--g4-radius-pill)',
    letterSpacing: '0.3px',
  },
  clubCountMeta: { font: '700 11px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  playableTitle: { font: '800 16px/1.15 var(--g4-font-display)' },
  previewChipRow: { display: 'flex', flexWrap: 'wrap', gap: 5 },
  previewClubChip: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: 6,
    padding: '3px 7px',
    font: '700 10px/1.1 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  playableFoot: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 'auto',
    paddingTop: 4,
    borderTop: '1px solid var(--g4-border-soft)',
  },
  savedMiniBadge: {
    font: '700 11px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-win)',
  },
  playableHint: {
    font: '500 11px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  playableCtaText: {
    font: '800 12px/1 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    whiteSpace: 'nowrap',
  },
  simQuickCard: {
    appearance: 'none',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card-sm)',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    cursor: 'pointer',
    width: '100%',
    boxSizing: 'border-box',
  },
  simQuickEyebrow: {
    font: '800 10px/1.1 var(--g4-font-ui)',
    letterSpacing: '0.3px',
  },
  simQuickTitle: {
    font: '800 14px/1.2 var(--g4-font-display)',
    marginTop: 4,
    color: 'var(--g4-text)',
  },
  grupCard: {
    appearance: 'none',
    border: '1.5px solid var(--g4-ink-block-border)',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  createGrupCard: {
    appearance: 'none',
    border: '1.5px dashed var(--g4-text)',
    width: '100%',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  papanRow: {
    appearance: 'none',
    border: '1.5px solid var(--g4-ink-block-border)',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  grupAvatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    color: '#fff',
    font: '700 11px/1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  grupName: { display: 'block', font: '700 14px/1.2 var(--g4-font-ui)' },
  grupMeta: { display: 'block', font: '500 11px/1.3 var(--g4-font-ui)', opacity: 0.78, marginTop: 2 },
  footer: {
    marginTop: 6,
    paddingTop: 14,
    borderTop: '1px solid var(--g4-border)',
    textAlign: 'center',
  },
  footerLinks: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    font: '600 11px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  footerLink: {
    color: 'var(--g4-text)',
    textDecoration: 'none',
    fontWeight: 700,
  },
  footerCopy: {
    font: '500 11px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 0',
  },
  muted: { font: '500 13px/1.5 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
};
