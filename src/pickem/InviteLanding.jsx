/**
 * /g/:code & /p/:slug — Invite & Partner Landing · Sistem 4a (v1.0.1).
 *
 * Exit test preserved: invite link → first confirmed pick in <=3 taps,
 * <=60 seconds, zero login wall, primary CTA above the fold at 390x844.
 *
 * Upgraded for both mobile and desktop (900px–1440px+):
 *   - Clean top bar with Logo, ID/EN switcher, and Edisi Malam toggle
 *   - Balanced 2-column desktop split (.g4-invite-grid):
 *       Left:  Invite card + Partner badge + Primary "Gabung grup — gratis" CTA
 *       Right: Live Grup Klasemen preview (LeaderboardRow) + 3-step guide
 *              for friends, coworkers, and family of all ages
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { leagueDetail, listFixtures } from './api.js';
import { COMPETITIONS } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import Logo4a, { TAGLINE_SUPPORT } from './components/Logo4a.jsx';
import { LeaderboardRow } from './components/primitives4a.jsx';
import { IconMoon, IconSun } from './components/icons4a.jsx';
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
      // Invite codes are case-SENSITIVE mixed case (e.g. "QyAumSpv").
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
  const inviter = members.find((m) => m.is_owner)?.display_name;
  const isMember = !!user && activeMembers.some((m) => m.user_id === user.id);

  const effectiveCode = league?.invite_code || code;
  const sponsor = league?.sponsor || null;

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

  const topBar = (
    <header className="g4-invite-header" style={S.topBar}>
      <Link to="/" style={S.brandLink} aria-label={tx('Gibol home', 'Beranda Gibol')}>
        <Logo4a size={14} />
        <span style={S.brandText}>gibol.co</span>
      </Link>
      <div style={S.topControls}>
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
        <Link to="/" style={S.explorePill}>
          {tx('Home', 'Beranda')}
        </Link>
      </div>
    </header>
  );

  if (loading) {
    return (
      <PageShell topBar={topBar}>
        <div style={{ ...S.card, maxWidth: 440, textAlign: 'center' }}>
          <Logo4a size={24} />
          <p style={S.muted}>{tx('Opening your grup invite…', 'Membuka undangan grup…')}</p>
        </div>
      </PageShell>
    );
  }

  if (error || !league) {
    return (
      <PageShell topBar={topBar}>
        <SEO title="Undangan grup — gibol.co" description="Undangan grup Pick'em gibol.co" noindex />
        <div style={{ ...S.card, maxWidth: 440, textAlign: 'center' }}>
          <div style={S.cardTitle}>
            {tx('This invite link is no longer valid', 'Link undangan ini sudah tidak berlaku')}
          </div>
          <p style={{ ...S.muted, marginTop: 8 }}>
            {tx(
              'Ask the person who invited you for an updated link, or start a new grup for free.',
              'Minta link terbaru ke teman yang mengundangmu, atau buat grup baru secara gratis.'
            )}
          </p>
          <Link to="/" style={{ ...S.cta, textDecoration: 'none', display: 'block', marginTop: 18 }}>
            {tx('Explore Gibol →', 'Jelajahi Gibol →')}
          </Link>
        </div>
      </PageShell>
    );
  }

  const memberCount = league.member_count ?? activeMembers.length;
  const shownAvatars = activeMembers.slice(0, 4);
  const overflow = Math.max(0, memberCount - shownAvatars.length);
  const topStandings = activeMembers.slice(0, 5);
  const compLabelLong = lang === 'id'
    ? competition?.labelLongI18n?.id || competition?.labelLong || league.competition
    : competition?.labelLongI18n?.en || competition?.labelLong || league.competition;

  return (
    <PageShell topBar={topBar}>
      <SEO
        title={`${league.name} — undangan grup Pick'em | gibol.co`}
        description={
          inviter
            ? `${inviter} mengundang kamu ke ${league.name}. Gratis — murni adu gengsi.`
            : `Gabung ${league.name} di gibol.co. Gratis — murni adu gengsi.`
        }
      />

      <div className="g4-invite-grid">
        {/* PRIMARY COLUMN: Invite Card + Immediate 1-Tap Join CTA */}
        <div style={S.primaryCol}>
          <div
            style={{
              ...S.card,
              ...(sponsor?.accent_color ? { borderTopWidth: 6, borderTopColor: sponsor.accent_color } : null),
            }}
          >
            {sponsor?.brand_name && (
              <div style={S.sponsorBox}>
                <span
                  style={{
                    ...S.sponsorBadge,
                    background: sponsor.accent_color || 'var(--g4-scarlet)',
                  }}
                >
                  ✓ {tx('VERIFIED PARTNER', 'GRUP PARTNER RESMI')} · {sponsor.brand_name}
                </span>
                {sponsor.tagline && (
                  <div style={S.sponsorTagline}>{sponsor.tagline}</div>
                )}
                {sponsor.prize_summary && (
                  <div style={S.sponsorPrize}>
                    🎁 {tx('Merch & Voucher:', 'Apresiasi Merch / Voucher:')} {sponsor.prize_summary}
                  </div>
                )}
              </div>
            )}

            <div style={S.trustStrip}>
              <span style={S.trustPillFree}>{tx('100% FREE', '100% GRATIS')}</span>
              <span style={S.trustPillOutline}>{tx('NO LOGIN WALL', 'TANPA DAFTAR DULU')}</span>
              <span style={{ ...S.sportPill, background: skin.accentHex }}>
                {skin.emoji} {skin.label.toUpperCase()}
              </span>
            </div>

            {shownAvatars.length > 0 && (
              <div style={S.avatarStack}>
                {shownAvatars.map((m, i) => (
                  <span
                    key={m.user_id}
                    style={{
                      ...S.avatar,
                      background: avatarColor(m.user_id),
                      marginLeft: i === 0 ? 0 : -10,
                    }}
                  >
                    {(m.display_name || '?').charAt(0).toUpperCase()}
                  </span>
                ))}
                {overflow > 0 && (
                  <span
                    style={{
                      ...S.avatar,
                      background: 'var(--g4-ink-block)',
                      marginLeft: -10,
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
                ? tx(`${inviter} is inviting you to join`, `${inviter} mengundang kamu ke grup`)
                : tx('You are invited to join', 'Kamu diundang bergabung ke grup')}
            </div>

            <h1 style={S.grupName}>{league.name}</h1>

            <div style={S.meta}>
              {tx(
                `${memberCount} ${memberCount === 1 ? 'player' : 'players'} · ${compLabelLong}`,
                `${memberCount} anggota · ${compLabelLong}`
              )}
              {league.current_matchday
                ? tx(` · Round ${league.current_matchday}`, ` · Babak ${league.current_matchday}`)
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
                {tx('You’re in — open grup standings →', 'Kamu sudah gabung — buka klasemen grup →')}
              </button>
            ) : (
              <button type="button" onClick={handleJoin} style={S.cta}>
                {tx('Join grup & start picking — free →', 'Gabung grup & mulai tebak — gratis →')}
              </button>
            )}

            <p style={S.prestigeNote}>
              {nextFixture ? (
                <>
                  <strong>{tx('First match ready:', 'Laga pertama siap dipilih:')}</strong>{' '}
                  {nextFixture.home_team} vs {nextFixture.away_team}
                </>
              ) : (
                <>
                  {tx(
                    'Win and get bragging rights all week. Lose and become the grup joke.',
                    'Menang, dibanggakan seminggu. Kalah, jadi bahan bercandaan grup.'
                  )}{' '}
                  · {TAGLINE_SUPPORT}
                </>
              )}
            </p>
          </div>
        </div>

        {/* SECONDARY COLUMN: Live Grup Standings Preview + Friendly 3-Step Guide */}
        <div style={S.secondaryCol}>
          <section style={S.sideCard} aria-label={tx('Live grup standings', 'Klasemen grup saat ini')}>
            <div style={S.sideHead}>
              <span style={S.sideEyebrow}>{tx('LIVE GRUP STANDINGS', 'KLASEMEN GRUP SAAT INI')}</span>
              <span style={S.sideCount}>
                {tx(`${memberCount} in grup`, `${memberCount} anggota`)}
              </span>
            </div>

            {topStandings.length > 0 ? (
              <div style={{ margin: '0 -14px' }}>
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
                  'Be the very first player on the board in this grup!',
                  'Jadilah pemain pertama yang mencetak poin di grup ini!'
                )}
              </p>
            )}
          </section>

          <section style={S.sideCard} aria-label={tx('How to play', 'Cara ikutan')}>
            <div style={S.sideEyebrow}>{tx('HOW IT WORKS · 3 EASY STEPS', 'CARA IKUTAN · 3 LANGKAH MUDAH')}</div>
            <div style={S.stepList}>
              <div style={S.stepRow}>
                <span style={S.stepBadge}>1</span>
                <div>
                  <div style={S.stepTitle}>{tx('Tap Join & Pick Right Away', 'Klik Gabung & Langsung Pilih')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Pick match winners or tournament brackets immediately — no account needed first.',
                      'Pilih pemenang laga atau bagan juara seketika — tanpa perlu buat akun dulu.'
                    )}
                  </div>
                </div>
              </div>
              <div style={S.stepRow}>
                <span style={S.stepBadge}>2</span>
                <div>
                  <div style={S.stepTitle}>{tx('Save to Your Grup', 'Simpan ke Klasemen Grup')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Verify once with email or Google so your points stay locked on the board.',
                      'Verifikasi sekali lewat email atau Google agar poinmu tercatat resmi di grup.'
                    )}
                  </div>
                </div>
              </div>
              <div style={S.stepRow}>
                <span style={S.stepBadge}>3</span>
                <div>
                  <div style={S.stepTitle}>{tx('Pure Bragging Rights', '100% Gratis, Murni Gengsi')}</div>
                  <div style={S.stepDesc}>
                    {tx(
                      'Earn bonus points for exact scores & underdogs, then share weekly WA recaps.',
                      'Raih poin ekstra dari Tebak Skor & kejutan, lalu bagikan rekap pekan ke WA.'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <footer style={S.pageFooter}>
        <Link to="/aturan" style={S.footLink}>{tx('Scoring Rules', 'Aturan Poin')}</Link>
        <span>·</span>
        <Link to="/tools" style={S.footLink}>{tx('Free Predictors', 'Alat Prediksi')}</Link>
        <span>·</span>
        <a href="/privacy.html" style={S.footLink}>{tx('Privacy', 'Privasi')}</a>
        <span>·</span>
        <a href="/support.html" style={S.footLink}>{tx('Support', 'Bantuan')}</a>
        <span>·</span>
        <span>KAS Studio</span>
      </footer>
    </PageShell>
  );
}

function PageShell({ topBar, children }) {
  return (
    <div className="g4-invite-page" style={S.page}>
      {topBar}
      <div style={S.centerWrap}>{children}</div>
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
    padding: '0 16px 36px',
    boxSizing: 'border-box',
  },
  topBar: {
    width: '100%',
    maxWidth: 560,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: '14px 0 12px',
    borderBottom: 'var(--g4-rule-strong) solid var(--g4-text)',
    marginBottom: 20,
    boxSizing: 'border-box',
  },
  brandLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 9,
    textDecoration: 'none',
    color: 'var(--g4-text)',
  },
  brandText: {
    font: '800 15px/1 var(--g4-font-display)',
    letterSpacing: '-0.3px',
  },
  topControls: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  },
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
  explorePill: {
    border: '1.5px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 10px',
    font: '700 11px/1 var(--g4-font-ui)',
    textDecoration: 'none',
  },
  centerWrap: {
    flex: 1,
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 8,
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
    border: '2px solid var(--g4-text)',
    borderRadius: 20,
    padding: '22px 20px',
    width: '100%',
    boxSizing: 'border-box',
    textAlign: 'center',
  },
  sponsorBox: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottom: '1px solid var(--g4-border-soft)',
  },
  sponsorBadge: {
    display: 'inline-block',
    color: '#fff',
    font: '700 10px/1 var(--g4-font-ui)',
    letterSpacing: '0.5px',
    padding: '5px 10px',
    borderRadius: 999,
    textTransform: 'uppercase',
  },
  sponsorTagline: {
    font: '600 12px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    marginTop: 8,
  },
  sponsorPrize: {
    marginTop: 8,
    padding: '8px 10px',
    borderRadius: 10,
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-soft)',
    font: '600 11px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  trustStrip: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    marginBottom: 14,
  },
  trustPillFree: {
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    font: '800 10px/1 var(--g4-font-ui)',
    padding: '5px 9px',
    borderRadius: 'var(--g4-radius-pill)',
    letterSpacing: '0.3px',
  },
  trustPillOutline: {
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    font: '700 10px/1 var(--g4-font-ui)',
    padding: '5px 9px',
    borderRadius: 'var(--g4-radius-pill)',
  },
  sportPill: {
    color: '#fff',
    font: '700 10px/1 var(--g4-font-ui)',
    padding: '5px 10px',
    borderRadius: 'var(--g4-radius-pill)',
  },
  avatarStack: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: '50%',
    border: '2px solid var(--g4-surface)',
    color: '#fff',
    font: '700 13px/1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  invitedBy: {
    font: '500 13px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  grupName: {
    font: '800 28px/1.06 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    color: 'var(--g4-text)',
    margin: '4px 0 0',
  },
  meta: {
    font: '600 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 6,
  },
  grupDesc: {
    font: '500 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    background: 'var(--g4-bg)',
    borderRadius: 10,
    padding: '8px 12px',
    margin: '12px 0 0',
  },
  cardTitle: {
    font: '800 20px/1.15 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    color: 'var(--g4-text)',
  },
  cta: {
    appearance: 'none',
    border: 'none',
    marginTop: 18,
    width: '100%',
    background: 'var(--g4-scarlet)',
    color: '#fff',
    borderRadius: 'var(--g4-radius-cta-lg)',
    padding: '15px 18px',
    font: '700 15px/1.15 var(--g4-font-ui)',
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  prestigeNote: {
    margin: '12px 0 0',
    font: '500 12px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  sideCard: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px',
    width: '100%',
    boxSizing: 'border-box',
    textAlign: 'left',
  },
  sideHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sideEyebrow: {
    font: '800 10px/1.2 var(--g4-font-ui)',
    letterSpacing: '0.6px',
    color: 'var(--g4-text-muted)',
  },
  sideCount: {
    font: '700 11px/1 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  emptyStandings: {
    font: '500 12px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '6px 0 2px',
  },
  stepList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    marginTop: 10,
  },
  stepRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    font: '800 11px/1 var(--g4-font-display)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
    marginTop: 1,
  },
  stepTitle: {
    font: '700 13px/1.25 var(--g4-font-ui)',
    color: 'var(--g4-text)',
  },
  stepDesc: {
    font: '500 11px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
  },
  pageFooter: {
    marginTop: 24,
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    font: '600 11px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  footLink: {
    color: 'var(--g4-text)',
    textDecoration: 'none',
    fontWeight: 700,
  },
  muted: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 14,
  },
};
