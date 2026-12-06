/**
 * /g/:code & /p/:slug — Gibol × KAS Studio Invite & Verified Partner Landing (v2.0.0).
 *
 * Preserves the <=3-tap zero-login-wall flow while delivering a true
 * desktop-and-mobile-native layout:
 *   - Desktop (>=900px): full WebMasthead4a + 1120px 2-column split
 *     (Invite / Partner Card on left, Live Grup Standings + 3-Step Guide on right)
 *   - Mobile (<900px): slim frosted header + above-the-fold 1-tap Join CTA
 *   - KAS Studio Ecosystem Footer (`KAS-11`)
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { leagueDetail, listFixtures } from './api.js';
import { COMPETITIONS } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import Logo4a from './components/Logo4a.jsx';
import { WebMasthead4a } from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import ClubShield4a, { dualClubMeshStyle } from './components/ClubShield4a.jsx';
import { LeaderboardRow } from './components/primitives4a.jsx';
import {
  IconMoon,
  IconSun,
  IconShield,
  IconSpark,
  IconBracket,
  IconTrophy,
  SportIcon,
} from './components/icons4a.jsx';
import SEO from '../components/SEO.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { resolveTheme, toggleTheme } from '../lib/theme4a.js';
import { evInviteOpen } from '../lib/pickemEvents.js';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { saveGuestInvite } from './guestStore.js';
import { avatarColor } from './avatar.js';

export default function InviteLanding() {
  return (
    <AuthProvider>
      <InviteLandingInner />
    </AuthProvider>
  );
}

function InviteLandingInner() {
  const { code = '', slug = '' } = useParams();
  const navigate = useNavigate();
  const { lang, toggleLang } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const handleToggleTheme = () => {
    const next = toggleTheme();
    setTheme4aState(next);
  };
  const isNight = theme4a === 'dark';

  const [state, setState] = useState({ loading: true, league: null, members: [], error: null });
  const [nextFixture, setNextFixture] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await leagueDetail(slug ? { slug: slug.trim() } : { code: code.trim() });
      if (cancelled) return;
      if (res?.ok) {
        setState({ loading: false, league: res.league, members: res.members || [], error: null });
        evInviteOpen({ competition: res.league?.competition, hasAccount: !!user });
      } else {
        setState({ loading: false, league: null, members: [], error: res?.error || 'not_found' });
      }
    })();
    return () => { cancelled = true; };
  }, [code, slug, user]);

  useEffect(() => {
    const comp = state.league?.competition;
    if (!comp) return;
    let cancelled = false;
    (async () => {
      const res = await listFixtures({ league: comp, status: 'scheduled', limit: 500 });
      if (cancelled || !res?.ok) return;
      const nowMs = Date.now();
      const open = (res.fixtures || [])
        .filter((f) => new Date(f.lock_at || f.kickoff_at).getTime() > nowMs)
        .sort((a, b) => new Date(a.kickoff_at) - new Date(b.kickoff_at));
      setNextFixture(open[0] || null);
    })();
    return () => { cancelled = true; };
  }, [state.league?.competition]);

  const { loading, league, members, error } = state;
  const competition = league?.competition ? COMPETITIONS[league.competition] : null;
  const skin = useMemo(
    () => skinForCompetition(league?.competition, competition),
    [league?.competition, competition]
  );

  const activeMembers = useMemo(
    () => members.filter((m) => m.status !== 'removed' && m.status !== 'pending'),
    [members]
  );
  const effectiveCode = league?.invite_code || code;
  const sponsor = league?.sponsor || null;
  const inviter = sponsor?.brand_name || members.find((m) => m.is_owner)?.display_name;
  const isMember = !!user && activeMembers.some((m) => m.user_id === user.id);

  function handleJoin() {
    saveGuestInvite(effectiveCode);
    if (nextFixture) {
      navigate(
        `/pick/${nextFixture.id}?league=${encodeURIComponent(league.competition)}` +
        `&invite=${encodeURIComponent(effectiveCode)}`
      );
      return;
    }
    const lockOk = !competition?.closeAt || Date.now() < new Date(competition.closeAt).getTime();
    if (competition?.hasBracket && competition?.topologyKey && lockOk) {
      navigate(
        `/bagan/${encodeURIComponent(league.competition)}?grup=${encodeURIComponent(effectiveCode)}`
      );
      return;
    }
    navigate(`/grup/${encodeURIComponent(effectiveCode)}`);
  }

  const mobileTopBar = (
    <header className="g4-invite-mobile-bar" style={S.mobileBar}>
      <Link to="/" style={S.brandLink} aria-label={tx('Gibol home', 'Beranda Gibol')}>
        <Logo4a size={13} />
      </Link>
      <div style={S.topControls}>
        <button type="button" onClick={toggleLang} style={S.ctrlPill}>
          {lang === 'id' ? 'ID' : 'EN'}
        </button>
        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label={tx('Toggle theme', 'Ganti tema')}
          style={S.iconPill}
        >
          {isNight ? <IconSun size={14} /> : <IconMoon size={14} />}
        </button>
        <Link to="/" style={S.explorePill}>
          {tx('Arena', 'Arena')}
        </Link>
      </div>
    </header>
  );

  if (loading) {
    return (
      <PageShell grupCode={effectiveCode} mobileTopBar={mobileTopBar} lang={lang}>
        <div style={{ ...S.card, maxWidth: 460, textAlign: 'center' }}>
          <Logo4a size={18} />
          <p style={S.muted}>{tx('Opening your grup invite…', 'Membuka undangan grup…')}</p>
        </div>
      </PageShell>
    );
  }

  if (error || !league) {
    return (
      <PageShell grupCode={effectiveCode} mobileTopBar={mobileTopBar} lang={lang}>
        <SEO title="Undangan grup — gibol.co" description="Undangan grup Pick'em gibol.co" noindex />
        <div style={{ ...S.card, maxWidth: 460, textAlign: 'center' }}>
          <div style={S.cardTitle}>
            {tx('This invite link is no longer active', 'Link undangan ini sudah tidak berlaku')}
          </div>
          <p style={{ ...S.muted, marginTop: 8 }}>
            {tx(
              'Ask the person who invited you for an updated link, or explore the Gibol arena.',
              'Minta link terbaru ke teman yang mengundangmu, atau jelajahi arena Gibol.'
            )}
          </p>
          <Link to="/" style={{ ...S.cta, textDecoration: 'none', display: 'block', marginTop: 18 }}>
            {tx('Open Gibol Arena →', 'Buka Arena Gibol →')}
          </Link>
        </div>
      </PageShell>
    );
  }

  const memberCount = league.member_count ?? activeMembers.length;
  const shownAvatars = activeMembers.slice(0, 5);
  const overflow = Math.max(0, memberCount - shownAvatars.length);
  const topStandings = activeMembers.slice(0, 5);
  const compLabelLong = lang === 'id'
    ? competition?.labelLongI18n?.id || competition?.labelLong || league.competition
    : competition?.labelLongI18n?.en || competition?.labelLong || league.competition;

  const ogImageUrl =
    `https://www.gibol.co/api/og-recap?type=g4-invite&size=og` +
    `&grup=${encodeURIComponent(league.name)}` +
    `&members=${encodeURIComponent(String(memberCount))}` +
    `&code=${encodeURIComponent(effectiveCode)}` +
    (slug ? `&slug=${encodeURIComponent(slug)}` : '') +
    (compLabelLong ? `&season=${encodeURIComponent(compLabelLong)}` : '') +
    (sponsor?.brand_name ? `&sponsor=${encodeURIComponent(sponsor.brand_name)}` : '') +
    (sponsor?.accent_color ? `&accent=${encodeURIComponent(sponsor.accent_color)}` : '');

  return (
    <PageShell grupCode={effectiveCode} mobileTopBar={mobileTopBar} lang={lang}>
      <SEO
        title={
          sponsor?.brand_name
            ? `${league.name} × ${sponsor.brand_name} | Gibol · KAS Studio`
            : `${league.name} — undangan grup | Gibol · KAS Studio`
        }
        description={
          sponsor?.prize_summary
            ? `${sponsor.prize_summary} · ${memberCount} anggota sudah bergabung di ${league.name}. 100% gratis di gibol.co.`
            : inviter
              ? `${inviter} mengundang kamu ke ${league.name}. Gratis — murni adu gengsi.`
              : `Gabung ${league.name} di gibol.co. Gratis — murni adu gengsi.`
        }
        image={ogImageUrl}
      />

      <div className="g4-invite-grid">
        {/* LEFT COLUMN: Architectural Invite Card + 1-Tap Join CTA */}
        <div style={S.primaryCol}>
          <div
            style={{
              ...S.card,
              ...(sponsor?.accent_color
                ? { borderTop: `4px solid ${sponsor.accent_color}` }
                : { borderTop: `3px solid ${skin.accentHex}` }),
            }}
          >
            {sponsor?.brand_name && (
              <div style={S.sponsorBanner}>
                <div style={S.sponsorBadgeRow}>
                  <span
                    style={{
                      ...S.sponsorBadge,
                      background: sponsor.accent_color || '#FF5238',
                    }}
                  >
                    <IconShield size={12} />
                    <span>{tx('VERIFIED PARTNER POOL', 'GRUP PARTNER RESMI')} · {sponsor.brand_name}</span>
                  </span>
                </div>
                {sponsor.tagline && (
                  <div style={S.sponsorTagline}>{sponsor.tagline}</div>
                )}
                {sponsor.prize_summary && (
                  <div style={S.sponsorReward}>
                    <IconTrophy size={14} style={{ color: 'var(--g4-gold)' }} />
                    <span>
                      <strong>{tx('Community Appreciation:', 'Apresiasi Komunitas:')}</strong> {sponsor.prize_summary}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div style={S.metaTagsRow}>
              <span style={{ ...S.sportTag, color: skin.accentHex, background: `${skin.accentHex}14` }}>
                <SportIcon sport={skin.key} size={13} />
                <span>{skin.label.toUpperCase()}</span>
              </span>
              <span style={S.freeTag}>{tx('100% FREE · NO LOGIN FIRST', '100% GRATIS · TANPA AKUN DULU')}</span>
            </div>

            {shownAvatars.length > 0 && (
              <div style={S.avatarRow}>
                {shownAvatars.map((m, i) => (
                  <span
                    key={m.user_id}
                    style={{
                      ...S.avatar,
                      background: avatarColor(m.user_id),
                      marginLeft: i === 0 ? 0 : -9,
                    }}
                  >
                    {(m.display_name || 'P').charAt(0).toUpperCase()}
                  </span>
                ))}
                {overflow > 0 && (
                  <span
                    style={{
                      ...S.avatar,
                      background: 'var(--g4-ink-block)',
                      marginLeft: -9,
                      fontSize: 11,
                    }}
                  >
                    +{overflow}
                  </span>
                )}
              </div>
            )}

            <div style={S.invitedBy}>
              {inviter
                ? tx(`${inviter} invited you to join`, `${inviter} mengundang kamu bergabung ke`)
                : tx('Private grup invitation', 'Undangan grup prediksi')}
            </div>

            <h1 style={S.grupName}>{league.name}</h1>

            <div style={S.compMeta}>
              {tx(
                `${memberCount} ${memberCount === 1 ? 'player' : 'players'} · ${compLabelLong}`,
                `${memberCount} anggota · ${compLabelLong}`
              )}
              {league.current_matchday
                ? tx(` · Matchday ${league.current_matchday}`, ` · Pekan ${league.current_matchday}`)
                : ''}
            </div>

            {league.description && (
              <p style={S.grupDesc}>{league.description}</p>
            )}

            {isMember ? (
              <button
                type="button"
                onClick={() => navigate(`/grup/${encodeURIComponent(effectiveCode)}`)}
                style={S.cta}
              >
                {tx('Open Grup Standings →', 'Buka Klasemen Grup →')}
              </button>
            ) : (
              <button type="button" onClick={handleJoin} style={S.cta}>
                {tx('Join Grup & Make First Pick →', 'Gabung Grup & Mulai Prediksi →')}
              </button>
            )}

            <div
              style={{
                ...S.nextMatchStrip,
                ...(nextFixture
                  ? dualClubMeshStyle(nextFixture.home_team, nextFixture.away_team, { alpha: 0.16 })
                  : null),
              }}
            >
              {nextFixture ? (
                <>
                  <span style={S.nextLabel}>{tx('NEXT OPEN MATCH', 'LAGA TERDEKAT')}</span>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--g4-text)' }}>
                      <ClubShield4a name={nextFixture.home_team} size={22} />
                      <span>{nextFixture.home_team}</span>
                    </span>
                    <span style={{ font: '700 10.5px/1 var(--g4-font-mono)', color: 'var(--g4-text-muted)' }}>VS</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--g4-text)' }}>
                      <span>{nextFixture.away_team}</span>
                      <ClubShield4a name={nextFixture.away_team} size={22} />
                    </span>
                  </div>
                </>
              ) : (
                <span>
                  {tx(
                    'Win the week for bragging rights. Zero ads, pure competition.',
                    'Menang pekan ini, raih Topi Pekan grup. Tanpa iklan — murni adu gengsi.'
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Grup Standings + 3-Step Guide */}
        <div style={S.secondaryCol}>
          <section style={S.sideCard} aria-label={tx('Grup leaderboard', 'Klasemen grup')}>
            <div style={S.sideHead}>
              <span style={S.sideEyebrow}>{tx('LIVE GRUP LEADERBOARD', 'KLASEMEN GRUP SAAT INI')}</span>
              <span style={S.sideCount}>
                {tx(`${memberCount} active`, `${memberCount} anggota`)}
              </span>
            </div>

            {topStandings.length > 0 ? (
              <div style={{ margin: '0 -16px' }}>
                {topStandings.map((m, idx) => (
                  <LeaderboardRow
                    key={m.user_id}
                    rank={m.rank ?? idx + 1}
                    name={m.display_name || `Pemain ${idx + 1}`}
                    avatarColor={avatarColor(m.user_id)}
                    points={`${m.points ?? 0} pts`}
                    nyaris={m.nyaris}
                    isYou={!!user && m.user_id === user.id}
                    last={idx === topStandings.length - 1}
                  />
                ))}
              </div>
            ) : (
              <p style={S.emptyStandings}>
                {tx(
                  'Be the first member on the leaderboard in this grup.',
                  'Jadilah anggota pertama yang mencetak poin di klasemen grup ini.'
                )}
              </p>
            )}
          </section>

          <section style={S.sideCard} aria-label={tx('How joining works', 'Cara bergabung')}>
            <div style={S.sideEyebrow}>{tx('HOW JOINING WORKS', 'CARA IKUTAN GRUP')}</div>
            <div style={S.stepList}>
              <div style={S.stepRow}>
                <span style={S.stepIconBox}><IconSpark size={14} /></span>
                <div>
                  <div style={S.stepTitle}>{tx('Pick Immediately — No Login Wall', 'Langsung Pilih Tanpa Daftar Dulu')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Tap Join to lock your first match or bracket pick right away.',
                      'Klik tombol Gabung untuk langsung memilih pemenang laga atau bagan turnamen.'
                    )}
                  </div>
                </div>
              </div>
              <div style={S.stepRow}>
                <span style={S.stepIconBox}><IconBracket size={14} /></span>
                <div>
                  <div style={S.stepTitle}>{tx('Claim Your Seat in 1 Click', 'Klaim Kursi Grup Sekali Klik')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Confirm with Google or email magic link so your points stay synced.',
                      'Konfirmasi lewat Google atau tautan email agar poinmu tercatat otomatis di grup.'
                    )}
                  </div>
                </div>
              </div>
              <div style={S.stepRow}>
                <span style={S.stepIconBox}><IconTrophy size={14} /></span>
                <div>
                  <div style={S.stepTitle}>{tx('Compete All Tournament Long', 'Adu Poin Sepanjang Musim')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Track live provisional scores, weekly Topi Pekan caps, and WhatsApp recaps.',
                      'Pantau poin sementara secara live, raih Topi Pekan, dan bagikan rekap ke WhatsApp.'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}

function PageShell({ grupCode, mobileTopBar, lang, children }) {
  return (
    <div className="g4-invite-page" style={S.page}>
      <WebMasthead4a grupCode={grupCode} />
      {mobileTopBar}
      <div style={S.centerWrap}>
        {children}
        <div style={{ width: '100%', maxWidth: 1120 }}>
          <KasFooter4a lang={lang} />
        </div>
      </div>
    </div>
  );
}

const S = {
  page: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '0 16px 40px',
    boxSizing: 'border-box',
  },
  mobileBar: {
    width: '100%',
    maxWidth: 640,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: '12px 0',
    borderBottom: '1px solid var(--g4-border)',
    marginBottom: 18,
    boxSizing: 'border-box',
  },
  brandLink: {
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    color: 'var(--g4-text)',
  },
  topControls: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  },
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
  explorePill: {
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 7,
    padding: '6px 10px',
    font: '600 11.5px/1 var(--g4-font-ui)',
    textDecoration: 'none',
  },
  centerWrap: {
    flex: 1,
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 6,
  },
  primaryCol: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
  },
  secondaryCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    width: '100%',
  },
  card: {
    background: 'var(--g4-surface)',
    backgroundImage: 'var(--g4-dot-grid)',
    backgroundSize: '20px 20px',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 18,
    padding: '24px 22px',
    width: '100%',
    boxSizing: 'border-box',
    boxShadow: 'var(--g4-shadow-elev)',
  },
  sponsorBanner: {
    marginBottom: 16,
    paddingBottom: 14,
    borderBottom: '1px solid var(--g4-border)',
  },
  sponsorBadgeRow: {
    display: 'flex',
    alignItems: 'center',
  },
  sponsorBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    color: '#FFFFFF',
    font: '600 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    padding: '5px 10px',
    borderRadius: 6,
  },
  sponsorTagline: {
    font: '600 13px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    marginTop: 8,
  },
  sponsorReward: {
    marginTop: 8,
    padding: '9px 11px',
    borderRadius: 9,
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    font: '500 12px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  metaTagsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sportTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    font: '700 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    padding: '5px 9px',
    borderRadius: 6,
  },
  freeTag: {
    font: '600 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    color: 'var(--g4-win)',
    background: 'var(--g4-win-bg)',
    padding: '5px 9px',
    borderRadius: 6,
  },
  avatarRow: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: '50%',
    border: '2px solid var(--g4-surface)',
    color: '#FFFFFF',
    font: '700 13px/1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  invitedBy: {
    font: '500 13px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  grupName: {
    font: '700 30px/1.1 var(--g4-font-display)',
    letterSpacing: '-0.03em',
    color: 'var(--g4-text)',
    margin: '4px 0 0',
  },
  compMeta: {
    font: '500 13px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 6,
  },
  grupDesc: {
    font: '400 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-soft)',
    borderRadius: 10,
    padding: '10px 12px',
    margin: '14px 0 0',
  },
  cardTitle: {
    font: '700 20px/1.2 var(--g4-font-display)',
    letterSpacing: '-0.02em',
    color: 'var(--g4-text)',
  },
  cta: {
    appearance: 'none',
    border: 'none',
    marginTop: 20,
    width: '100%',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 11,
    padding: '15px 18px',
    font: '600 15px/1.15 var(--g4-font-ui)',
    cursor: 'pointer',
    boxSizing: 'border-box',
    textAlign: 'center',
  },
  nextMatchStrip: {
    marginTop: 14,
    paddingTop: 12,
    borderTop: '1px solid var(--g4-border-soft)',
    font: '500 12px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  nextLabel: {
    font: '600 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
    color: 'var(--g4-accent)',
  },
  sideCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '16px',
    width: '100%',
    boxSizing: 'border-box',
    boxShadow: 'var(--g4-shadow-card)',
  },
  sideHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sideEyebrow: {
    font: '600 10.5px/1.2 var(--g4-font-mono)',
    letterSpacing: '0.09em',
    color: 'var(--g4-muted)',
  },
  sideCount: {
    font: '600 11px/1 var(--g4-font-mono)',
    color: 'var(--g4-text-muted)',
  },
  emptyStandings: {
    font: '400 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 2px',
  },
  stepList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginTop: 12,
  },
  stepRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepTitle: {
    font: '600 13.5px/1.25 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  stepDesc: {
    font: '400 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  muted: {
    font: '500 13.5px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 14,
  },
};
