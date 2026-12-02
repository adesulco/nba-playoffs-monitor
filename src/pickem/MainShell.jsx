/**
 * `/` & `/main` — Playoff Command Center · Sistem 4a (v0.91.0, Decision P4).
 *
 * Scoped strictly to `PLAYOFF_COMPETITION_ORDER` so regular-season 38-week
 * fixtures never hijack the homepage:
 *   1. Header with compact `ID/EN` locale toggle + `☾/☀` Edisi Malam toggle + Avatar
 *   2. Playoff Tentpole Calendar Ribbon (M8 KO · ID Masters · UCL Sahur · NBA PO · …)
 *   3. Smart Playoff Hero:
 *      - Open Playoff match fixtures → "UTANG PICK" hero with live countdown
 *      - Active/Upcoming Bracket Tentpole → Playoff Bracket & Zero-Login Simulator Hero
 *   4. Tonight's / Upcoming Playoff Matches, Your Grup Klasemen card, & Papan Nasional
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listFixtures, listPredictions, listMyGrups } from './api.js';
import { listGuestPredictions, getGuestBracket } from './guestStore.js';
import {
  COMPETITIONS,
  PLAYOFF_COMPETITION_ORDER,
  defaultPlayoffCompetitionKey,
} from './competitions.js';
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

  function goPick(f) {
    navigate(`/pick/${f.id}?league=${encodeURIComponent(competitionKey)}`);
  }

  return (
    <div className="g4-shell g4-has-rail" style={S.shell}>
      <SEO
        title="gibol — Playoff Pick'em & Simulasi Bagan bareng grup WhatsApp"
        description="Simulasikan skenario playoff dalam 30 detik, kunci bagan & tebak skor bareng grup WhatsApp kamu. Gratis — murni adu gengsi."
      />

      {/* Header — logo + Edisi Malam · date + ID/EN + Theme + Avatar */}
      <header style={S.header}>
        <div style={S.headerLeft}>
          <Logo4a size={12} />
          <span style={S.headerTitle}>
            {isNight ? tx('Night Edition', 'Edisi Malam') : tx('Playoff', 'Playoff')} · {dateLabel}
          </span>
        </div>
        <div style={S.headerRight}>
          <button
            type="button"
            onClick={cycleTzPref}
            title={tx(`Kickoff timezone: ${tzLabel} (${tzPref === 'auto' ? 'Auto' : tzPref})`, `Zona waktu kickoff: ${tzLabel} (${tzPref === 'auto' ? 'Otomatis' : tzPref})`)}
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
          <button
            type="button"
            onClick={() => navigate(user ? '/profil' : '/masuk?next=/')}
            aria-label={tx('Your profile', 'Profilmu')}
            style={S.avatar}
          >
            {user ? (user.email || 'A').charAt(0).toUpperCase() : '?'}
          </button>
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        {/* Playoff Tentpole Switcher Ribbon */}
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
                <span style={{ opacity: active ? 0.88 : 0.65, fontSize: 10 }}>{startShort}</span>
              </button>
            );
          })}
        </div>

        {/* Primary Playoff Command Hero */}
        {loading ? (
          <div style={{ ...S.hero, padding: 18 }}>
            <p style={S.muted}>{tx('Loading…', 'Memuat…')}</p>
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
                  `${unpicked.length} pick${unpicked.length === 1 ? '' : 's'}\nstill missing`,
                  `${unpicked.length} pick\nbelum masuk`
                )}
              </div>
              {nextFixture && (
                <p style={S.heroMeta}>
                  {nextFixture.home_team} vs {nextFixture.away_team}
                  {primaryGrup ? ` — ${primaryGrup.name}` : ''}
                </p>
              )}
              <div style={S.heroActions}>
                <button type="button" onClick={() => goPick(unpicked[0])} style={S.heroCta}>
                  {tx('Pick now →', 'Pick sekarang →')}
                </button>
                {topology && (
                  <button
                    type="button"
                    onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                    style={S.heroSecondary}
                  >
                    {tx('Bracket', 'Bagan')}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : topology ? (
          <div style={S.hero}>
            <div style={{ ...S.heroStrip, background: skin.accent }}>
              <span>
                {skin.emoji} {tx('PLAYOFF TENTPOLE', 'TURNAMEN PLAYOFF')}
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
                  ✓ {tx('You have a saved bracket on this device', 'Baganmu sudah tersimpan di perangkat ini')}
                </div>
              )}
              <div style={S.heroActions}>
                <button
                  type="button"
                  onClick={() => navigate(`/simulasi/${encodeURIComponent(competitionKey)}`)}
                  style={{ ...S.heroCta, background: 'var(--g4-scarlet)', color: '#fff' }}
                >
                  ⚡ {tx('Simulate Bracket →', 'Coba Simulasi →')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/bagan/${encodeURIComponent(competitionKey)}`)}
                  style={S.heroSecondary}
                >
                  {tx('Lock Bracket', 'Kunci Bagan')}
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
                `5-week title run-in window opens ${opensDateLabel}. Create your WhatsApp grup early.`,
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

        {/* Nickname nudge */}
        {user && (
          <NicknameNudge4a user={user} competitionKey={competitionKey} lang={lang} />
        )}

        {/* Tonight's / Upcoming Playoff Matches */}
        {tonight.length > 0 && (
          <>
            <div style={S.sectionRule}>
              <span style={S.sectionTitle}>
                {isNight ? tx('Tonight', 'Malam Ini') : tx('Coming up', 'Berikutnya')}
              </span>
              <span style={S.sectionMeta}>
                {tx(
                  `${tonight.length} event${tonight.length === 1 ? '' : 's'}`,
                  `${tonight.length} laga`
                )}
              </span>
            </div>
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
                style={{ marginBottom: 'var(--g4-gap-card-sm)' }}
              />
            ))}
          </>
        )}

        {/* Grup summary */}
        {primaryGrup ? (
          <button
            type="button"
            onClick={() => navigate(`/grup/${primaryGrup.invite_code}`)}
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
                  : tx('View standings', 'Lihat klasemen')}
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
            style={S.createGrupCard}
          >
            <span style={{ flex: 1, textAlign: 'left' }}>
              <span style={{ display: 'block', font: '800 15px/1.15 var(--g4-font-display)' }}>
                {tx('Start a WhatsApp Grup', 'Bikin Grup WhatsApp Baru')}
              </span>
              <span style={{ display: 'block', font: '500 12px/1.35 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 3 }}>
                {tx('Free up to 10 friends · Pure bragging rights.', 'Gratis s/d 10 teman · Murni adu gengsi.')}
              </span>
            </span>
            <span style={{ font: '800 16px/1 var(--g4-font-display)', color: 'var(--g4-accent)' }}>+</span>
          </button>
        )}

        {/* Free Predictor Tools Hub (/tools) */}
        <button type="button" onClick={() => navigate('/tools')} style={S.toolsRow}>
          <span style={{ flex: 1, textAlign: 'left' }}>
            <span style={{ display: 'block', font: '800 14px/1.1 var(--g4-font-display)' }}>
              {tx('Standings & Bracket Predictors', 'Alat Prediksi Klasemen & Bagan')}
            </span>
            <span style={{ display: 'block', font: '500 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 3 }}>
              {tx('Super League · Premier League · SPL · AFL · Free, no login.', 'Super League · Premier League · SPL · AFL · Gratis tanpa akun.')}
            </span>
          </span>
          <span style={{ font: '800 15px/1 var(--g4-font-ui)', color: 'var(--g4-accent)' }}>→</span>
        </button>

        {/* Papan Nasional entry */}
        <button type="button" onClick={() => navigate('/papan')} style={S.papanRow}>
          <span style={{ flex: 1, textAlign: 'left' }}>
            <span style={{ display: 'block', font: '800 14px/1.1 var(--g4-font-display)' }}>{tx('National board', 'Papan Nasional')}</span>
            <span style={{ display: 'block', font: '500 11px/1.3 var(--g4-font-ui)', opacity: 0.8, marginTop: 3 }}>{tx('Everyone who picks, one board.', 'Semua yang pick, satu papan.')}</span>
          </span>
          <span style={{ font: '700 16px/1 var(--g4-font-ui)' }}>→</span>
        </button>

        {!user && (
          <p style={S.guestNote}>
            {tx(
              'Simulating & picking works without an account — sign in when you want to join a grup.',
              'Simulasi & pick bisa tanpa akun — masuk saat mau gabung ke grup.'
            )}
          </p>
        )}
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
  headerLeft: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 },
  headerTitle: {
    font: '800 13px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.3px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  headerRight: { display: 'flex', alignItems: 'center', gap: 6, flex: 'none' },
  ctrlPill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 8px',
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
    gap: 'var(--g4-gap-card)',
  },
  tentpoleRibbon: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 2,
    scrollbarWidth: 'none',
  },
  tentpolePill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '6px 11px',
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
    color: '#fff',
    padding: '7px 14px',
    font: '800 10px/1.2 var(--g4-font-display)',
    letterSpacing: '0.5px',
  },
  heroLock: { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)' },
  heroBody: { padding: '14px 14px 14px' },
  heroLine: {
    font: '800 28px/1.02 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    whiteSpace: 'pre-line',
  },
  heroTitle: {
    font: '800 22px/1.08 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroMeta: {
    font: '500 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 0',
  },
  savedDraftPill: {
    marginTop: 8,
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    borderRadius: 9,
    padding: '6px 10px',
    font: '700 11px/1.2 var(--g4-font-ui)',
  },
  heroActions: { display: 'flex', gap: 8, marginTop: 12 },
  heroCta: {
    appearance: 'none',
    border: 'none',
    flex: 1,
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 14px',
    font: '700 13px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  heroSecondary: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 14px',
    font: '700 13px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  heroCalm: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '16px 16px 14px',
  },
  heroCalmTitle: {
    font: '800 20px/1.1 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroCalmMeta: {
    font: '500 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 0',
  },
  sectionRule: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderBottom: '1px solid var(--g4-text)',
    paddingBottom: 4,
  },
  sectionTitle: { font: '800 16px/1.1 var(--g4-font-display)' },
  sectionMeta: { font: '600 10px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  grupCard: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-card)',
    padding: 'var(--g4-pad-card-sm) var(--g4-pad-card)',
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
    padding: '13px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  toolsRow: {
    appearance: 'none', border: '1.5px solid var(--g4-text)', width: '100%', background: 'var(--g4-surface)', color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 10,
    cursor: 'pointer', boxSizing: 'border-box',
  },
  papanRow: {
    appearance: 'none', border: 'none', width: '100%', background: 'var(--g4-ink-block)', color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-card)', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 10,
    cursor: 'pointer', boxSizing: 'border-box',
  },
  grupAvatar: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    color: '#fff',
    font: '700 10px/1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  grupName: { display: 'block', font: '700 13px/1.2 var(--g4-font-ui)' },
  grupMeta: { display: 'block', font: '500 10px/1.3 var(--g4-font-ui)', opacity: 0.7, marginTop: 2 },
  guestNote: {
    font: '500 11px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    textAlign: 'center',
    margin: 0,
  },
  muted: { font: '500 13px/1.5 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
};
