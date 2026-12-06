/**
 * /grup/:code — Grup Home · Sistem 4a (v0.91.0, Decisions P1, P2, P5).
 *
 * Upgraded Playoff Grup hub:
 *   - P1: Unified Klasemen (`Total = Poin Bagan + Poin Laga`) with `Total · Bagan · Laga`
 *         sub-tabs + pre-lock `"belum isi bagan"` WA Colek banner.
 *   - P2: Grup Champion Consensus strip + tap-to-inspect `"Intip Bagan Teman"`
 *         modal sheet (anti-peek protected until lock) + `Maks Sisa` points badge.
 *   - P5: `Lemari Trofi` (past tournament winners) + Commissioner 1-Tap Rollover
 *         (same grup & invite code) and 1-Tap Clone Roster (sibling grup for
 *         overlapping Playoff windows).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  leagueDetail,
  listFixtures,
  listPredictions,
  updateLeagueSettings,
  joinGrup,
  approveMember,
  peerBracket,
  rolloverGrup,
  listTableLeaderboard,
  getGrupMatrix,
} from './api.js';
import {
  TABLE_PREDICTOR_ORDER,
  TABLE_PREDICTORS,
  defaultPredictorForCompetition,
} from './tablePredictor.js';
import { formatWeeklyRecapWaText } from './weeklyRecap.js';
import Countdown4a from './components/Countdown4a.jsx';
import UpgradeSheet4a from './components/UpgradeSheet4a.jsx';
import TopologyTree4a from './components/TopologyTree4a.jsx';
import {
  COMPETITIONS,
  PLAYOFF_COMPETITION_ORDER,
} from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import {
  getTopology,
  decodeSlotsToTopology,
  summarizeTopologyState,
  computeMaxAlivePoints,
} from './playoffTopology.js';
import { LeaderboardRow } from './components/primitives4a.jsx';
import NicknameNudge4a from './components/NicknameNudge4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import ClubShield4a, { dualClubMeshStyle } from './components/ClubShield4a.jsx';
import GrupPickMatrix4a from './components/GrupPickMatrix4a.jsx';
import StoryTicketModal4a from './components/StoryTicketModal4a.jsx';
import {
  IconGiftReward,
  IconCapTopi,
  IconCrownChamp,
  IconTargetExact,
  IconBoltUnderdog,
  IconStoryCard,
} from './components/ArenaBadges4a.jsx';
import { IconChevronLeft, IconWhatsApp, IconCopy, IconCheck, IconShield } from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';
import { saveGuestInvite } from './guestStore.js';
import { shareCard } from './share.js';
import { trackEvent } from '../lib/analytics.js';
import { computeProvisional } from './useProvisionalPoints.js';
import { avatarColor } from './avatar.js';

export default function GrupHome() {
  return (
    <AuthProvider>
      <GrupHomeInner />
    </AuthProvider>
  );
}

function GrupHomeInner() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lang } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [league, setLeague] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nextFixture, setNextFixture] = useState(null);
  const [copied, setCopied] = useState(false);
  const [gugurToggling, setGugurToggling] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState(null);
  const [approving, setApproving] = useState(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // P1 + Wave R4: Klasemen filter ('total' | 'matrix' | 'bracket' | 'match' | 'table')
  const [boardTab, setBoardTab] = useState(() => {
    const t = searchParams.get('tab');
    if (t === 'table' || t === 'matrix') return t;
    return 'total';
  });
  const [tableSlug, setTableSlug] = useState(() => searchParams.get('predictor') || '');
  const [tableBoard, setTableBoard] = useState(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [matrixMatchday, setMatrixMatchday] = useState(null);
  const [matrixData, setMatrixData] = useState(null);
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [recapCopied, setRecapCopied] = useState(false);

  // P2: Peer Bracket X-Ray ("Intip Bagan Teman")
  const [xrayUser, setXrayUser] = useState(null); // { user_id, display_name }
  const [xrayData, setXrayData] = useState(null);
  const [xrayLoading, setXrayLoading] = useState(false);

  // P5: Commissioner Rollover / Clone Panel
  const [rollOpen, setRollOpen] = useState(false);
  const [rollTarget, setRollTarget] = useState('');
  const [rollBusy, setRollBusy] = useState(false);
  const [rollMsg, setRollMsg] = useState(null);
  const [komandanBanner, setKomandanBanner] = useState(false);

  const [liveFixtures, setLiveFixtures] = useState([]);
  const [myPredictions, setMyPredictions] = useState([]);
  const [now, setNow] = useState(() => Date.now());

  const reloadDetail = useCallback(async () => {
    const res = await leagueDetail({ code: code.trim() });
    if (res?.ok) {
      setLeague(res.league);
      setMembers(res.members || []);
    }
  }, [code]);

  const approve = async (userId) => {
    if (!league || approving) return;
    setApproving(userId);
    const res = await approveMember({ league_id: league.id, user_id: userId });
    setApproving(null);
    if (res?.ok) { reloadDetail(); return; }
    if (res?.needs_upgrade || /402|upgrade/i.test(String(res?.error || ''))) setUpgradeOpen(true);
  };

  const handleJoin = async () => {
    if (!league || joining) return;
    setJoining(true);
    setJoinError(null);
    const res = await joinGrup({ leagueId: league.id, inviteCode: league.invite_code });
    setJoining(false);
    if (!res?.ok && !/already|member/i.test(String(res?.error || ''))) {
      setJoinError(String(res?.error || tx('Could not join', 'Gagal gabung')));
      return;
    }
    reloadDetail();
  };

  const handleClaimAndJoin = () => {
    if (!league) return;
    saveGuestInvite(league.invite_code);
    navigate(`/masuk?next=${encodeURIComponent(`/grup/${league.invite_code}`)}`);
  };

  const enableGugur = async () => {
    if (!league || gugurToggling) return;
    setGugurToggling(true);
    const res = await updateLeagueSettings({
      league_id: league.id,
      enabled_modes: { survivor: true },
    });
    setGugurToggling(false);
    if (res?.ok) {
      setLeague((prev) => (prev ? { ...prev, enabled_modes: res.league.enabled_modes } : prev));
      navigate(`/gugur/${league.invite_code}`);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await leagueDetail({ code: code.trim() });
      if (cancelled) return;
      if (res?.ok) {
        setLeague(res.league);
        setMembers(res.members || []);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [code]);

  useEffect(() => {
    const comp = league?.competition;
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
  }, [league?.competition]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const comp = league?.competition;
    if (!comp || !user) return undefined;
    let cancelled = false;
    const tick = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const [fx, pr] = await Promise.all([
        listFixtures({ league: comp, status: 'live', limit: 100 }),
        listPredictions({ competition: comp, limit: 500 }),
      ]);
      if (cancelled) return;
      if (fx?.ok) setLiveFixtures(fx.fixtures || []);
      if (pr?.ok) setMyPredictions(pr.predictions || []);
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => { cancelled = true; clearInterval(id); };
  }, [league?.competition, user]);

  const provisional = useMemo(
    () => (liveFixtures.length && myPredictions.length
      ? computeProvisional(liveFixtures, myPredictions, league?.scoring_config || null, null)
      : { total: 0, perFixture: [] }),
    [liveFixtures, myPredictions, league?.scoring_config]
  );

  const competition = league?.competition ? COMPETITIONS[league.competition] : null;
  const hasBracketMode = !!(competition?.hasBracket && competition?.topologyKey);
  const activeTableSlug = tableSlug || defaultPredictorForCompetition(league?.competition);

  useEffect(() => {
    if (boardTab !== 'table' || !league?.invite_code) return undefined;
    let cancelled = false;
    setTableLoading(true);
    (async () => {
      const res = await listTableLeaderboard({
        code: league.invite_code,
        predictor_slug: activeTableSlug,
      });
      if (cancelled) return;
      setTableLoading(false);
      if (res?.ok) setTableBoard(res);
    })();
    return () => { cancelled = true; };
  }, [boardTab, league?.invite_code, activeTableSlug]);

  useEffect(() => {
    if (boardTab !== 'matrix' || !league?.invite_code) return undefined;
    let cancelled = false;
    setMatrixLoading(true);
    (async () => {
      const res = await getGrupMatrix({
        code: league.invite_code,
        matchday: matrixMatchday,
      });
      if (cancelled) return;
      setMatrixLoading(false);
      if (res?.ok) setMatrixData(res);
    })();
    return () => { cancelled = true; };
  }, [boardTab, league?.invite_code, matrixMatchday]);

  const skin = useMemo(
    () => skinForCompetition(league?.competition, competition),
    [league?.competition, competition]
  );

  const inviteUrl = league
    ? (league.sponsor?.slug
        ? `https://www.gibol.co/p/${league.sponsor.slug}`
        : `https://www.gibol.co/g/${league.invite_code}`)
    : '';
  const active = useMemo(() => {
    const list = members.filter((m) => m.status !== 'pending');
    if (boardTab === 'bracket') {
      return [...list].sort((a, b) => (b.bracket_points ?? 0) - (a.bracket_points ?? 0) || b.points - a.points);
    }
    if (boardTab === 'match') {
      return [...list].sort((a, b) => (b.match_points ?? 0) - (a.match_points ?? 0) || b.points - a.points);
    }
    return list;
  }, [members, boardTab]);

  const me = user ? active.find((m) => m.user_id === user.id) : null;
  const myRank = me ? active.findIndex((m) => m.user_id === user.id) + 1 : null;
  const notPicked = active.filter((m) => !m.picked_current_matchday);

  const lockMs = nextFixture?.lock_at
    ? new Date(nextFixture.lock_at).getTime()
    : league?.bracket_lock_at
      ? new Date(league.bracket_lock_at).getTime()
      : null;
  const secondsLeft = lockMs != null ? Math.max(0, Math.floor((lockMs - now) / 1000)) : null;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [inviteUrl]);

  const waHref = useMemo(() => {
    if (!league) return '';
    const names = notPicked.map((m) => m.display_name).slice(0, 5).join(', ');
    const msg = league.bracket_nudge_mode
      ? tx(
          `${names} — lock your ${competition?.label || league.competition} bracket before kickoff! ${inviteUrl}`,
          `${names} — bagan ${competition?.label || league.competition} belum dikunci nih! ${inviteUrl}`
        )
      : nextFixture
        ? tx(
            `${names} — you haven't picked ${nextFixture.home_team} vs ${nextFixture.away_team} yet. ${inviteUrl}`,
            `${names} — belum pick ${nextFixture.home_team} vs ${nextFixture.away_team} nih. ${inviteUrl}`
          )
        : tx(`${names} — your picks are missing. ${inviteUrl}`, `${names} — pickmu belum masuk. ${inviteUrl}`);
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }, [league, notPicked, nextFixture, inviteUrl, competition?.label, lang]);

  const weeklyRecapText = useMemo(() => {
    if (!league) return '';
    return formatWeeklyRecapWaText({
      leagueName: league.name,
      competitionLabel: competition?.labelLong || league.competition || '',
      inviteUrl,
      topiPekan: league.weekly_recap?.topi_pekan || league.latest_round_cap || null,
      sharpestTdm: league.weekly_recap?.sharpest_tdm || null,
      underdogHits: league.weekly_recap?.underdog_hits || [],
      leader: active[0] || null,
      lang,
    });
  }, [league, competition?.labelLong, inviteUrl, active, lang]);

  const weeklyRecapWaHref = useMemo(
    () => (weeklyRecapText ? `https://wa.me/?text=${encodeURIComponent(weeklyRecapText)}` : ''),
    [weeklyRecapText]
  );

  const handleCopyWeeklyRecap = useCallback(async () => {
    if (!weeklyRecapText) return;
    try {
      await navigator.clipboard.writeText(weeklyRecapText);
      setRecapCopied(true);
      trackEvent('pickem_share', { card: 'weekly_wa_recap', via: 'copy' });
      setTimeout(() => setRecapCopied(false), 2200);
    } catch {}
  }, [weeklyRecapText]);

  // Open Peer Bracket X-Ray
  const handleInspectMember = async (member) => {
    if (!hasBracketMode || !league) return;
    setXrayUser(member);
    setXrayData(null);
    setXrayLoading(true);
    const res = await peerBracket({ code: league.invite_code, user_id: member.user_id });
    setXrayLoading(false);
    setXrayData(res);
  };

  // Commissioner Rollover / Clone choices
  const rolloverChoices = useMemo(() => {
    const t = Date.now();
    return PLAYOFF_COMPETITION_ORDER
      .filter((k) => k !== league?.competition && COMPETITIONS[k] && new Date(COMPETITIONS[k].closeAt).getTime() > t)
      .map((k) => COMPETITIONS[k]);
  }, [league?.competition]);

  useEffect(() => {
    if (!rollTarget && rolloverChoices.length > 0) {
      setRollTarget(rolloverChoices[0].key);
    }
  }, [rollTarget, rolloverChoices]);

  const executeRollover = async (mode) => {
    if (!league || !rollTarget || rollBusy) return;
    setRollBusy(true);
    setRollMsg(null);
    const res = await rolloverGrup({
      league_id: league.id,
      target_competition: rollTarget,
      mode,
    });
    setRollBusy(false);
    if (!res?.ok) {
      setRollMsg(String(res?.error || tx('Action failed', 'Gagal memproses')));
      return;
    }
    if (mode === 'clone' && res.invite_code) {
      navigate(`/grup/${res.invite_code}`);
      return;
    }
    setRollOpen(false);
    if (res.komandan_reward_granted) setKomandanBanner(true);
    reloadDetail();
  };

  if (loading) {
    return <Shell code={code} lang={lang}><p style={S.muted}>{tx('Loading your grup…', 'Memuat grupmu…')}</p></Shell>;
  }
  if (!league) {
    return (
      <Shell code={code} lang={lang}>
        <p style={S.muted}>{tx('That grup no longer exists.', 'Grup itu sudah tidak ada.')}</p>
      </Shell>
    );
  }

  return (
    <Shell code={code} lang={lang}>
      <SEO title={`${league.name} — grup Pick'em | gibol.co`} description={`Klasemen ${league.name} di gibol.co.`} noindex />

      {/* Ink header block */}
      <header style={S.inkHeader}>
        <div style={S.inkTop}>
          <button type="button" onClick={() => navigate('/')} aria-label={tx('Back', 'Kembali')} style={S.iconBtnLight}>
            <IconChevronLeft size={20} />
          </button>
          <span style={S.codePill}>{tx('code', 'kode')} {league.invite_code}</span>
        </div>
        <h1 style={S.grupName}>{league.name}</h1>
        <p style={S.grupMeta}>
          {tx(
            `${active.length} ${active.length === 1 ? 'member' : 'members'} · ${competition?.labelLong || league.competition}`,
            `${active.length} anggota · ${competition?.labelLong || league.competition}`
          )}
          {league.current_matchday ? tx(` · round ${league.current_matchday}`, ` · babak ${league.current_matchday}`) : ''}
        </p>

        <div style={S.tiles}>
          <Tile
            value={myRank ? `#${myRank}` : '—'}
            label={tx('your rank', 'peringkatmu')}
            accent="var(--g4-scarlet-soft)"
          />
          <Tile
            value={me ? me.points : '—'}
            label={tx('total points', 'total poin')}
            hint={
              me && provisional.total > 0
                ? tx(`+${provisional.total} live`, `+${provisional.total} sementara`)
                : me && hasBracketMode
                  ? `${tx('Brk', 'Bagan')} ${me.bracket_points ?? 0} + ${tx('Mch', 'Laga')} ${me.match_points ?? 0}`
                  : null
            }
          />
          <Tile
            value={
              me
                ? (league.can_reveal_brackets && me.max_alive_points != null
                    ? me.max_alive_points
                    : me.exact_count ?? 0)
                : '—'
            }
            label={
              league.can_reveal_brackets
                ? tx('max alive pts', 'maks poin sisa')
                : tx('exact scores', 'skor tepat')
            }
            accent="#6FCF8B"
          />
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        {komandanBanner && (
          <div style={{ ...S.consensusCard, borderColor: 'var(--g4-win)', background: 'var(--g4-win-bg)' }}>
            <div style={{ font: '800 12px/1.3 var(--g4-font-display)', color: 'var(--g4-win)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <IconGiftReward size={14} />
              <span>{tx('Komandan Rewards Unlocked!', 'Komandan Rewards Aktif!')}</span>
            </div>
            <div style={{ font: '500 11px/1.4 var(--g4-font-ui)', color: 'var(--g4-text)', marginTop: 3 }}>
              {tx(
                'Your active grup earned a complimentary Playoff Pass for this new tournament.',
                'Grup aktifmu mendapat Playoff Pass gratis untuk turnamen baru ini.'
              )}
            </div>
          </div>
        )}

        {user && (
          <NicknameNudge4a
            user={user}
            competitionKey={league?.competition}
            lang={lang}
          />
        )}

        <div className="g4-clubhouse-grid">
          {/* ══ PANE 1 (LEFT): NEXT MATCH, MEMBER ACTIONS & MODES ═════════════ */}
          <div className="g4-clubhouse-left" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {league.sponsor?.brand_name && (
              <div
                style={{
                  ...S.card,
                  padding: '12px 14px',
                  borderTop: `4px solid ${league.sponsor.accent_color || '#FF5238'}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span
                    style={{
                      font: '700 10px/1 var(--g4-font-mono)',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: league.sponsor.accent_color || '#FF5238',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <IconShield size={12} />
                    <span>{tx('VERIFIED PARTNER', 'GRUP PARTNER RESMI')} · {league.sponsor.brand_name}</span>
                  </span>
                  {league.sponsor.slug && (
                    <span style={{ font: '600 10px/1 var(--g4-font-mono)', color: 'var(--g4-text-muted)' }}>
                      gibol.co/p/{league.sponsor.slug}
                    </span>
                  )}
                </div>
                {league.sponsor.tagline && (
                  <div style={{ font: '700 13px/1.3 var(--g4-font-ui)', marginTop: 6 }}>
                    {league.sponsor.tagline}
                  </div>
                )}
                {league.sponsor.prize_summary && (
                  <div style={{ font: '600 11px/1.35 var(--g4-font-ui)', color: 'var(--g4-gold)', marginTop: 5, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IconGiftReward size={13} />
                    <span>{league.sponsor.prize_summary}</span>
                  </div>
                )}
              </div>
            )}

            {!user && (
              <div style={S.card}>
                <div style={{ padding: '12px 14px 0' }}>
                  <div style={S.nextEyebrow}>{tx('YOUR PICKS ARE ON THIS DEVICE', 'PICKMU ADA DI PERANGKAT INI')}</div>
                  <div style={{ ...S.nextMatch, marginBottom: 4 }}>
                    {tx('Sign in once to claim them and join this grup.', 'Masuk sekali buat klaim pick dan gabung grup ini.')}
                  </div>
                </div>
                <button type="button" onClick={handleClaimAndJoin} style={S.pickCta}>
                  {tx('Claim picks & join →', 'Klaim pick & gabung →')}
                </button>
              </div>
            )}
            {user && !me && (
              <div style={S.card}>
                <div style={{ padding: '12px 14px 0' }}>
                  <div style={S.nextEyebrow}>{tx('NOT A MEMBER YET', 'BELUM JADI ANGGOTA')}</div>
                  <div style={{ ...S.nextMatch, marginBottom: 4 }}>
                    {tx('Your picks count here once you join.', 'Pickmu dihitung di sini begitu kamu gabung.')}
                  </div>
                </div>
                <button type="button" disabled={joining} onClick={handleJoin} style={S.pickCta}>
                  {joining ? tx('Joining…', 'Gabung…') : tx('Join grup →', 'Gabung grup →')}
                </button>
                {joinError && <p style={{ ...S.muted, padding: 10 }}>{joinError}</p>}
              </div>
            )}

            {nextFixture && (
              <div
                style={{
                  ...S.card,
                  ...dualClubMeshStyle(nextFixture.home_team, nextFixture.away_team, { alpha: 0.16 }),
                }}
              >
                <div style={S.nextRow}>
                  <div style={{ minWidth: 0 }}>
                    <div style={S.nextEyebrow}>{tx('NEXT LOCK', 'LOCK BERIKUTNYA')}</div>
                    <div style={{ ...S.nextMatch, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      <ClubShield4a name={nextFixture.home_team} size={20} />
                      <span>{nextFixture.home_team}</span>
                      <span style={{ color: 'var(--g4-text-muted)', fontSize: 11 }}>vs</span>
                      <span>{nextFixture.away_team}</span>
                      <ClubShield4a name={nextFixture.away_team} size={20} />
                    </div>
                  </div>
                  <Countdown4a lockAt={nextFixture.lock_at || nextFixture.kickoff_at} lang={lang} />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/pick/${nextFixture.id}?league=${encodeURIComponent(league.competition)}&invite=${encodeURIComponent(league.invite_code)}`)
                  }
                  style={S.pickCta}
                >
                  {tx('Pick now →', 'Pick sekarang →')}
                </button>
              </div>
            )}

            {notPicked.length > 0 && (
              <div style={{ ...S.nudge, background: skin.accent }}>
                <div>
                  <div style={S.nudgeTitle}>
                    {league.bracket_nudge_mode
                      ? tx(
                          `${notPicked.length} ${notPicked.length === 1 ? 'member has' : 'members have'} no bracket yet`,
                          `${notPicked.length} anggota belum isi bagan`
                        )
                      : tx(
                          `${notPicked.length} ${notPicked.length === 1 ? 'member has' : 'members have'} not picked`,
                          `${notPicked.length} anggota belum pick`
                        )}
                  </div>
                  <div style={S.nudgeMeta}>
                    {secondsLeft != null
                      ? tx('nudge them before the lock', 'colek sebelum terkunci')
                      : tx('nudge them on WhatsApp', 'colek mereka di WhatsApp')}
                  </div>
                </div>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={S.waPill}
                  onClick={() => trackEvent('pickem_share', { card: 'nudge', via: 'wa' })}
                >
                  <IconWhatsApp size={14} /> {tx('via WA', 'via WA')}
                </a>
              </div>
            )}

            {hasBracketMode && (
              <button
                type="button"
                onClick={() => navigate(`/bagan/${encodeURIComponent(league.competition)}?grup=${encodeURIComponent(league.invite_code)}`)}
                style={S.gugurStrip}
              >
                <span style={{ minWidth: 0, textAlign: 'left' }}>
                  <span style={S.gugurTitle}>{tx('Playoff Bracket', 'Bagan Playoff')}</span>
                  <span style={S.gugurMeta}>
                    {tx(
                      'Lock your full path to the Final + Babak Baru (0.75×) second chance.',
                      'Kunci jalur juaramu sampai Final + tiket Babak Baru (0,75×).'
                    )}
                  </span>
                </span>
                <span style={S.gugurGo}>→</span>
              </button>
            )}

            {league?.enabled_modes?.survivor ? (
              <button
                type="button"
                onClick={() => navigate(`/gugur/${league.invite_code}`)}
                style={S.gugurStrip}
              >
                <span style={{ minWidth: 0, textAlign: 'left' }}>
                  <span style={S.gugurTitle}>Gugur</span>
                  <span style={S.gugurMeta}>
                    {tx('One team a week. Wrong once and out.', 'Satu tim per pekan. Salah sekali langsung gugur.')}
                  </span>
                </span>
                <span style={S.gugurGo}>→</span>
              </button>
            ) : user?.id === league?.owner_id && competition?.hasSurvivor ? (
              <button
                type="button"
                disabled={gugurToggling}
                onClick={enableGugur}
                style={{ ...S.gugurStrip, background: 'var(--g4-surface)', color: 'var(--g4-text)', border: '1px dashed var(--g4-border-strong)' }}
              >
                <span style={{ minWidth: 0, textAlign: 'left' }}>
                  <span style={S.gugurTitle}>{tx('Turn on Gugur?', 'Aktifkan Gugur?')}</span>
                  <span style={{ ...S.gugurMeta, opacity: 0.7 }}>
                    {tx('Survivor mode — last one standing wins the grup.', 'Mode survivor — yang terakhir bertahan juara grup.')}
                  </span>
                </span>
                <span style={S.gugurGo}>{gugurToggling ? '…' : '+'}</span>
              </button>
            ) : null}

            {user?.id === league?.owner_id && members.some((m) => m.status === 'pending') && (
              <div style={{ ...S.card, padding: '12px 14px' }}>
                <div style={S.nextEyebrow}>{tx('WAITING TO JOIN', 'MENUNGGU DISETUJUI')}</div>
                {members.filter((m) => m.status === 'pending').map((m) => (
                  <div key={m.user_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0 0' }}>
                    <span style={{ ...S.nextMatch, flex: 1, minWidth: 0 }}>{m.display_name}</span>
                    <button type="button" disabled={!!approving} onClick={() => approve(m.user_id)} style={S.copyPill}>
                      {approving === m.user_id ? '…' : tx('Approve', 'Setujui')}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {user?.id === league?.owner_id && rolloverChoices.length > 0 && (
              <div style={S.rollCard}>
                {!rollOpen ? (
                  <button
                    type="button"
                    onClick={() => setRollOpen(true)}
                    style={S.rollTrigger}
                  >
                    <span style={{ textAlign: 'left' }}>
                      <span style={{ display: 'block', font: '800 13px/1.2 var(--g4-font-display)' }}>
                        {tx('Next Playoff Window / Clone Grup', 'Lanjut Turnamen Baru / Gandakan Grup')}
                      </span>
                      <span style={{ display: 'block', font: '500 11px/1.35 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 }}>
                        {tx('Keep the same members & invite link across tournaments.', 'Bawa semua anggota ke turnamen berikutnya tanpa ganti link.')}
                      </span>
                    </span>
                    <span style={{ font: '800 16px/1 var(--g4-font-display)' }}>→</span>
                  </button>
                ) : (
                  <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={S.nextEyebrow}>{tx('COMMISSIONER ROLLOVER', 'KOMISIONER · TURNAMEN BARU')}</span>
                      <button type="button" onClick={() => setRollOpen(false)} style={S.textClose}>✕</button>
                    </div>
                    <select
                      value={rollTarget}
                      onChange={(e) => setRollTarget(e.target.value)}
                      style={S.select}
                    >
                      {rolloverChoices.map((c) => (
                        <option key={c.key} value={c.key}>
                          {(lang === 'id' ? c.labelLongI18n.id : c.labelLongI18n.en)} ({c.season})
                        </option>
                      ))}
                    </select>
                    {rollMsg && <p style={{ ...S.tapHint, color: 'var(--g4-scarlet)', margin: 0 }}>{rollMsg}</p>}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <button
                        type="button"
                        disabled={rollBusy}
                        onClick={() => executeRollover('rollover')}
                        style={S.rollPrimary}
                      >
                        {tx(
                          'Archive Trophy & Move This Grup →',
                          'Simpan Trofi & Pindahkan Grup Ini →'
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={rollBusy}
                        onClick={() => executeRollover('clone')}
                        style={S.rollSecondary}
                      >
                        {tx(
                          'Overlapping? Clone Roster to Sibling Grup',
                          'Jalan Bareng? Gandakan Anggota ke Grup Baru'
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ══ PANE 2 (CENTER): STANDINGS, PICK MATRIX & TABLE CONTEST ══════ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            <div style={{ ...S.sectionRule, flexWrap: 'wrap', gap: 6 }}>
              <span style={S.sectionTitle}>{tx('Clubhouse Arena', 'Klasemen & Matriks')}</span>
              <div style={{ ...S.boardTabs, flexWrap: 'wrap' }}>
                {(hasBracketMode
                  ? [
                      { key: 'total', en: 'Total', id: 'Total' },
                      { key: 'matrix', en: 'Pick Matrix', id: 'Matrix Laga' },
                      { key: 'bracket', en: 'Bracket', id: 'Bagan' },
                      { key: 'match', en: 'Matches', id: 'Laga' },
                      { key: 'table', en: 'Table Contest', id: 'Klasemen Tebakan' },
                    ]
                  : [
                      { key: 'total', en: 'Standings', id: 'Klasemen' },
                      { key: 'matrix', en: 'Pick Matrix', id: 'Matrix Laga' },
                      { key: 'table', en: 'Table Contest', id: 'Klasemen Tebakan' },
                    ]
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setBoardTab(t.key)}
                    style={{
                      ...S.boardTabBtn,
                      ...(boardTab === t.key
                        ? { background: 'var(--g4-accent)', color: '#FFFFFF', borderColor: 'var(--g4-accent)' }
                        : {}),
                    }}
                  >
                    {lang === 'id' ? t.id : t.en}
                  </button>
                ))}
              </div>
            </div>

            {boardTab === 'matrix' ? (
              <GrupPickMatrix4a
                matrix={matrixData}
                loading={matrixLoading}
                skin={skin}
                viewerUserId={user?.id || null}
                onSelectMatchday={(md) => setMatrixMatchday(md)}
                onOpenFixture={(fx) =>
                  navigate(`/pick/${fx.id}?league=${encodeURIComponent(league.competition)}&invite=${encodeURIComponent(league.invite_code)}`)
                }
                lang={lang}
              />
            ) : boardTab === 'table' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                  {TABLE_PREDICTOR_ORDER.map((slug) => {
                    const p = TABLE_PREDICTORS[slug];
                    const isOn = slug === activeTableSlug;
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => setTableSlug(slug)}
                        style={{
                          ...S.boardTabBtn,
                          border: '1px solid var(--g4-border)',
                          borderRadius: 999,
                          padding: '5px 10px',
                          whiteSpace: 'nowrap',
                          ...(isOn ? { background: p.accent, color: '#fff', borderColor: p.accent } : {}),
                        }}
                      >
                        {p.region} · {slug === 'super-league' ? 'Super League' : slug === 'premier-league' ? 'EPL' : slug.toUpperCase()}
                      </button>
                    );
                  })}
                </div>

                {Array.isArray(tableBoard?.champion_consensus) && tableBoard.champion_consensus.length > 0 && (
                  <div style={S.consensusCard}>
                    <div style={S.nextEyebrow}>
                      {tx('GRUP #1 TABLE CONSENSUS', 'JAGOAN #1 KLASEMEN GRUP')}
                    </div>
                    <div style={S.consensusPills}>
                      {tableBoard.champion_consensus.map((c) => (
                        <span key={c.code} style={S.consensusChip}>
                          <strong>{c.name}</strong> · {c.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div style={S.card}>
                  {tableLoading ? (
                    <p style={{ ...S.muted, padding: 18 }}>
                      {tx('Loading table standings…', 'Memuat klasemen tebakan…')}
                    </p>
                  ) : !tableBoard?.entries?.length ? (
                    <div style={{ padding: '14px 14px 4px' }}>
                      <div style={S.nextEyebrow}>
                        {tx('SEASON TABLE CONTEST', 'KLASEMEN TEBAKAN MUSIM')}
                      </div>
                      <p style={{ ...S.muted, padding: '6px 0 10px', textAlign: 'left' }}>
                        {tx(
                          'No member has locked a season table prediction yet. Be the first in this grup!',
                          'Belum ada anggota grup yang mengunci tebakan klasemen. Jadi yang pertama di grupmu!'
                        )}
                      </p>
                    </div>
                  ) : (
                    tableBoard.entries.map((entry, idx) => (
                      <LeaderboardRow
                        key={entry.user_id}
                        rank={idx + 1}
                        name={`${entry.display_name} · ★${entry.champion_code} (±${entry.total_distance})`}
                        avatarColor={avatarColor(entry.user_id)}
                        points={entry.points}
                        isYou={!!user && entry.user_id === user.id}
                        last={idx === tableBoard.entries.length - 1}
                      />
                    ))
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/tools/${encodeURIComponent(activeTableSlug)}?grup=${encodeURIComponent(league.invite_code)}`
                      )
                    }
                    style={S.pickCta}
                  >
                    {tx('Build / Update Your Table Prediction →', 'Susun / Ubah Klasemen Tebakanmu →')}
                  </button>
                </div>
              </div>
            ) : (
              <div style={S.card}>
                {active.length === 0 ? (
                  <p style={{ ...S.muted, padding: 18 }}>
                    {tx('No members yet.', 'Belum ada anggota.')}
                  </p>
                ) : (
                  active.map((m, i) => {
                    const shownPts =
                      boardTab === 'bracket'
                        ? (m.bracket_points ?? 0)
                        : boardTab === 'match'
                          ? (m.match_points ?? 0)
                          : m.points;
                    const capSuffix = (m.round_caps ?? 0) > 0
                      ? ` · Topi${m.round_caps > 1 ? `×${m.round_caps}` : ''}`
                      : '';
                    const nameWithChamp =
                      (league.can_reveal_brackets && m.champion_pick
                        ? `${m.display_name} · ★${m.champion_pick.code}`
                        : m.display_name) + capSuffix;
                    return (
                      <LeaderboardRow
                        key={m.user_id}
                        rank={i + 1}
                        name={nameWithChamp}
                        avatarColor={avatarColor(m.user_id)}
                        points={shownPts}
                        nyaris={boardTab !== 'bracket' ? m.nyaris_count : undefined}
                        isYou={!!user && m.user_id === user.id}
                        hasNotPicked={!m.picked_current_matchday}
                        onClick={hasBracketMode ? () => handleInspectMember(m) : undefined}
                        last={i === active.length - 1}
                      />
                    );
                  })
                )}
              </div>
            )}
            {hasBracketMode && boardTab !== 'matrix' && (
              <p style={S.tapHint}>
                {league.can_reveal_brackets
                  ? tx('Tap any member to X-ray their bracket & max alive points.', 'Ketuk nama anggota buat intip bagan & sisa poin maksimalnya.')
                  : tx('Other members’ brackets unlock automatically once the tournament locks.', 'Bagan anggota lain terbuka otomatis begitu waktu lock tiba.')}
              </p>
            )}
          </div>

          {/* ══ PANE 3 (RIGHT): TOPI PEKAN, BANTER, STORY TICKET & INVITE ════ */}
          <div className="g4-clubhouse-right" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {league.latest_round_cap && Array.isArray(league.latest_round_cap.winner_names) && league.latest_round_cap.winner_names.length > 0 && (
              <div
                style={{
                  ...S.consensusCard,
                  borderColor: 'var(--g4-gold)',
                  background: 'var(--g4-gold-bg)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...S.nextEyebrow, color: 'var(--g4-gold)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IconCapTopi size={13} />
                    <span>{tx(`ROUND ${league.latest_round_cap.matchday} · YELLOW CAP`, `TOPI PEKAN ${league.latest_round_cap.matchday}`)}</span>
                  </div>
                  <div style={{ font: '700 13px/1.35 var(--g4-font-ui)', color: 'var(--g4-text)', marginTop: 4 }}>
                    {league.latest_round_cap.winner_names.join(', ')} · {league.latest_round_cap.points} {tx('pts', 'poin')}
                  </div>
                </div>
                <button
                  type="button"
                  style={{ ...S.copyPill, background: 'var(--g4-gold)', color: '#07090E' }}
                  onClick={() => {
                    const capWinners = league.latest_round_cap.winner_names.join(' & ');
                    const firstWinnerId = league.latest_round_cap.winner_ids?.[0];
                    const winnerMember = firstWinnerId ? active.find((m) => m.user_id === firstWinnerId) : null;
                    const capCount = winnerMember?.round_caps || 1;
                    shareCard({
                      type: 'juara',
                      params: {
                        context: tx(`ROUND ${league.latest_round_cap.matchday} YELLOW CAP`, `TOPI PEKAN ${league.latest_round_cap.matchday}`),
                        name: capCount > 1 ? `${capWinners} (Topi x${capCount})` : capWinners,
                        points: league.latest_round_cap.points,
                        members: active.length,
                        grup: league.name,
                        code: league.invite_code,
                        ...(league.sponsor?.brand_name ? { sponsor: league.sponsor.brand_name } : {}),
                        ...(league.sponsor?.accent_color ? { accent: league.sponsor.accent_color } : {}),
                      },
                      title: `${league.name} — Topi Pekan ${league.latest_round_cap.matchday}`,
                      text: tx(
                        `Round ${league.latest_round_cap.matchday} Yellow Cap in ${league.name}: ${capWinners} (${league.latest_round_cap.points} pts)!`,
                        `Peraih Topi Pekan ${league.latest_round_cap.matchday} di grup ${league.name}: ${capWinners} (${league.latest_round_cap.points} poin)!`
                      ),
                      url: inviteUrl,
                    });
                  }}
                >
                  {tx('Share', 'Bagikan')}
                </button>
              </div>
            )}

            {league.can_reveal_brackets && Array.isArray(league.champion_consensus) && league.champion_consensus.length > 0 && (
              <div style={S.consensusCard}>
                <div style={S.nextEyebrow}>
                  {tx('GRUP CHAMPION CONSENSUS', 'JAGOAN JUARA GRUP INI')}
                </div>
                <div style={S.consensusPills}>
                  {league.champion_consensus.map((c) => (
                    <span key={c.code} style={{ ...S.consensusChip, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <ClubShield4a name={c.name} code={c.code} size={15} />
                      <strong>{c.name}</strong> · {c.count}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Touchline Banter Quick-Pills -> WhatsApp */}
            <div style={S.consensusCard}>
              <div style={S.nextEyebrow}>
                {tx('TOUCHLINE BANTER · 1-TAP WHATSAPP', 'KOMENTAR PINGGIR LAPANGAN · WA')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                {[
                  tx(`Cold at the top of ${league.name}!`, `Dingin banget di puncak klasemen ${league.name}!`),
                  tx(`Exact score hit — Topi Pekan incoming!`, `Skor tepat mendarat — siap ambil Topi Pekan!`),
                  tx(`Check the Pick Matrix before talking!`, `Cek Matrix Laga dulu baru komentar di grup!`),
                ].map((quips, idx) => (
                  <a
                    key={idx}
                    href={`https://wa.me/?text=${encodeURIComponent(`${quips} ${inviteUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...S.consensusChip,
                      textDecoration: 'none',
                      color: 'var(--g4-text)',
                      borderColor: 'var(--g4-border-strong)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <IconWhatsApp size={12} style={{ color: 'var(--g4-win)' }} />
                    <span>{quips}</span>
                  </a>
                ))}
              </div>
            </div>

            {active.length > 0 && (
              <div style={S.consensusCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={S.nextEyebrow}>
                    {tx('WEEKLY WHATSAPP GRUP DIGEST', 'REKAP PEKAN GRUP WHATSAPP')}
                  </span>
                  <span style={{ font: '600 10px/1 var(--g4-font-mono)', color: 'var(--g4-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {league.latest_round_cap && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <IconCapTopi size={11} /> Topi
                      </span>
                    )}
                    {league.weekly_recap?.sharpest_tdm && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <IconTargetExact size={11} /> ±{league.weekly_recap.sharpest_tdm.margin_distance_avg}
                      </span>
                    )}
                    {league.weekly_recap?.underdog_hits?.length > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <IconBoltUnderdog size={11} /> ×1.5
                      </span>
                    )}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <a
                    href={weeklyRecapWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...S.copyPill,
                      flex: 1,
                      justifyContent: 'center',
                      textDecoration: 'none',
                      background: 'var(--g4-win)',
                      color: '#fff',
                    }}
                    onClick={() => trackEvent('pickem_share', { card: 'weekly_wa_recap', via: 'wa' })}
                  >
                    <IconWhatsApp size={14} /> {tx('Rekap Pekan WA', 'Rekap Pekan WA')}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyWeeklyRecap}
                    style={{
                      ...S.copyPill,
                      background: 'transparent',
                      color: 'var(--g4-text)',
                      border: '1px solid var(--g4-border-strong)',
                    }}
                  >
                    {recapCopied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                    {recapCopied ? tx('Copied', 'Tersalin') : tx('Copy', 'Salin')}
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <button
                type="button"
                style={{ ...S.copyPill, justifyContent: 'center' }}
                onClick={() => setStoryOpen(true)}
              >
                <IconStoryCard size={14} />
                <span>{tx('Story 1080×1350', 'Tiket Story')}</span>
              </button>
              <button
                type="button"
                style={{ ...S.copyPill, justifyContent: 'center', background: 'transparent', color: 'var(--g4-text)', border: '1px solid var(--g4-border-strong)' }}
                onClick={() => {
                  const top = me || active[0];
                  shareCard({
                    type: 'juara',
                    params: {
                      name: top?.display_name || league.name,
                      points: top?.points ?? 0,
                      members: active.length,
                      grup: league.name,
                      code: league.invite_code,
                      ...(league.sponsor?.brand_name ? { sponsor: league.sponsor.brand_name } : {}),
                      ...(league.sponsor?.accent_color ? { accent: league.sponsor.accent_color } : {}),
                    },
                    title: league.name,
                    text: tx(`${league.name} standings on Gibol`, `Klasemen ${league.name} di Gibol`),
                    url: inviteUrl,
                  });
                }}
              >
                {tx('1:1 WA Card', 'Kartu 1:1 WA')}
              </button>
            </div>

            <div style={S.inviteCard}>
              <div style={{ minWidth: 0 }}>
                <div style={S.inviteTitle}>{tx('Invite a friend', 'Ajak teman baru')}</div>
                <div style={S.inviteUrl}>{inviteUrl.replace('https://www.', '')}</div>
              </div>
              <button type="button" onClick={handleCopy} style={S.copyPill}>
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                {copied ? tx('Copied', 'Tersalin') : tx('Copy link', 'Salin link')}
              </button>
            </div>

            {Array.isArray(league.trophies) && league.trophies.length > 0 && (
              <div style={S.trophyCard}>
                <div style={S.nextEyebrow}>{tx('GRUP TROPHY CASE', 'LEMARI TROFI GRUP')}</div>
                {league.trophies.map((t, idx) => (
                  <div key={`${t.competition}-${idx}`} style={S.trophyRow}>
                    <div>
                      <div style={S.trophyComp}>{t.label || t.competition} · {t.season}</div>
                      <div style={{ ...S.trophyWinner, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <IconCrownChamp size={14} style={{ color: 'var(--g4-gold)' }} />
                        <span>
                          {t.champion_name} ({t.champion_points} pts)
                          {t.runner_up_name ? ` · #2 ${t.runner_up_name}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <UpgradeSheet4a
          open={upgradeOpen}
          onClose={() => setUpgradeOpen(false)}
          grupName={league?.name}
          grupCode={league?.invite_code}
          competition={league?.competition}
          lang={lang}
        />

        <StoryTicketModal4a
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          eyebrow={tx('WHATSAPP GRUP STANDINGS', 'KLASEMEN GRUP WHATSAPP')}
          competitionLabel={competition?.label || league.competition || 'GIBOL'}
          headline={league.name}
          subheadline={tx(
            `${active.length} players · Leader: ${active[0]?.display_name || '—'} (${active[0]?.points ?? 0} pts)`,
            `${active.length} anggota · Puncak: ${active[0]?.display_name || '—'} (${active[0]?.points ?? 0} poin)`,
          )}
          accentHex={league.sponsor?.accent_color || skin.accentHex}
          rows={active.slice(0, 6).map((m, idx) => ({
            rank: `#${idx + 1}`,
            label: m.display_name,
            meta: `${m.points ?? 0} PTS`,
            highlight: Boolean(user && m.user_id === user.id) || idx === 0,
          }))}
          inviteCode={league.invite_code}
          shareUrl={inviteUrl}
          shareText={tx(
            `Standings in ${league.name} on Gibol!`,
            `Klasemen grup ${league.name} di Gibol!`,
          )}
          lang={lang}
        />

        <KasFooter4a lang={lang} />
      </div>

      {/* P2: Peer Bracket X-Ray Modal ("Intip Bagan Teman") */}
      {xrayUser && (
        <div role="dialog" aria-modal="true" className="g4-modal-sheet-backdrop" onClick={() => setXrayUser(null)}>
          <div className="g4-modal-sheet-panel" style={{ ...S.modalSheet, maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div>
                <div style={S.nextEyebrow}>{tx('BRACKET X-RAY', 'INTIP BAGAN')}</div>
                <div style={{ font: '800 18px/1.15 var(--g4-font-display)' }}>{xrayUser.display_name}</div>
              </div>
              <button type="button" onClick={() => setXrayUser(null)} style={S.textClose}>✕</button>
            </div>
            {xrayLoading ? (
              <p style={S.muted}>{tx('Opening bracket…', 'Membuka bagan…')}</p>
            ) : !xrayData?.ok ? (
              <p style={{ ...S.muted, padding: '20px 0' }}>
                {xrayData?.error || tx('Bracket stays hidden until lock time.', 'Bagan dikunci rapat sampai waktu lock tiba.')}
              </p>
            ) : !xrayData.slots || xrayData.slots.length === 0 ? (
              <p style={{ ...S.muted, padding: '20px 0' }}>
                {tx('This member has not filled out their bracket yet.', 'Anggota ini belum mengisi bagannya.')}
              </p>
            ) : (() => {
              const xTopo = getTopology(league.competition, xrayData.official?.teamOverrides);
              const xState = decodeSlotsToTopology(xTopo, xrayData.slots);
              const xSum = summarizeTopologyState(xTopo, xState, xrayData.entry_phase);
              const xAlive = computeMaxAlivePoints(xTopo, xState, xrayData.official, xrayData.entry_phase);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={S.xrayStats}>
                    <span>
                      {tx('Champion:', 'Jagoan Juara:')} <strong>{xSum.champion?.name || '—'}</strong>
                    </span>
                    <span>
                      {tx('Max alive:', 'Maks sisa:')} <strong>{xAlive.maxAlivePoints} pts</strong>
                    </span>
                  </div>
                  <TopologyTree4a
                    topology={xTopo}
                    skin={skin}
                    state={xState}
                    official={xrayData.official}
                    phaseKey={xrayData.entry_phase}
                    readOnly
                    defaultView="tree"
                    lang={lang}
                  />
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Tile({ value, label, accent, hint }) {
  return (
    <div style={S.tile}>
      <div style={{ ...S.tileValue, ...(accent ? { color: accent } : {}) }}>{value}</div>
      <div style={S.tileLabel}>{label}</div>
      {hint && <div style={{ ...S.tileLabel, color: '#8CE0A4', opacity: 1, marginTop: 2 }}>{hint}</div>}
    </div>
  );
}

function Shell({ children, code, lang = 'id' }) {
  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      {children}
      <TabBar4a active="grup" grupCode={code} lang={lang} />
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
  inkHeader: {
    background: 'var(--g4-obsidian-card)',
    color: 'var(--g4-obsidian-ink)',
    padding: '22px 20px 18px',
    borderRadius: 18,
    border: '1px solid var(--g4-obsidian-line)',
    margin: '6px var(--g4-gutter) 0',
  },
  inkTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  iconBtnLight: {
    appearance: 'none',
    background: 'none',
    border: 'none',
    color: 'var(--g4-obsidian-ink)',
    padding: 4,
    cursor: 'pointer',
    display: 'flex',
  },
  codePill: {
    background: 'var(--g4-scarlet)',
    color: '#fff',
    font: '700 10px/1 var(--g4-font-ui)',
    padding: '5px 10px',
    borderRadius: 'var(--g4-radius-pill)',
  },
  grupName: {
    font: '800 27px/1.05 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: '10px 0 0',
  },
  grupMeta: { font: '500 12px/1.4 var(--g4-font-ui)', opacity: 0.7, margin: '4px 0 0' },
  tiles: { display: 'flex', gap: 8, marginTop: 12 },
  tile: { flex: 1, background: 'rgba(255,255,255,.08)', borderRadius: 12, padding: '8px 10px' },
  tileValue: { font: '800 18px/1.1 var(--g4-font-display)' },
  tileLabel: { font: '500 9px/1.2 var(--g4-font-ui)', opacity: 0.75, marginTop: 2 },
  body: {
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--g4-gap-card-sm)',
  },
  sectionRule: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--g4-text)',
    paddingBottom: 5,
  },
  sectionTitle: { font: '800 16px/1.1 var(--g4-font-display)' },
  sectionMeta: { font: '600 10px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  boardTabs: { display: 'inline-flex', gap: 4 },
  boardTabBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 10px',
    font: '700 10.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  consensusCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '10px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  consensusPills: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  consensusChip: {
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '4px 10px',
    font: '600 11px/1.2 var(--g4-font-ui)',
  },
  tapHint: {
    font: '500 11px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '-2px 2px 2px',
  },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    overflow: 'hidden',
  },
  nudge: {
    color: '#fff',
    borderRadius: 'var(--g4-radius-card)',
    padding: 'var(--g4-pad-card-sm) var(--g4-pad-card)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nudgeTitle: { font: '800 14px/1.2 var(--g4-font-display)' },
  nudgeMeta: { font: '500 11px/1.3 var(--g4-font-ui)', opacity: 0.9, marginTop: 2 },
  waPill: {
    background: '#fff',
    color: 'var(--g4-text)',
    font: '700 11px/1 var(--g4-font-ui)',
    padding: '8px 12px',
    borderRadius: 'var(--g4-radius-pill)',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    flex: 'none',
  },
  nextRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 'var(--g4-pad-card-sm) var(--g4-pad-card) 0',
  },
  nextEyebrow: {
    font: '700 9px/1 var(--g4-font-ui)',
    letterSpacing: '0.5px',
    color: 'var(--g4-text-muted)',
    textTransform: 'uppercase',
  },
  nextMatch: { font: '700 14px/1.3 var(--g4-font-ui)', marginTop: 3 },
  pickCta: {
    appearance: 'none',
    border: 'none',
    display: 'block',
    width: 'calc(100% - 28px)',
    margin: '12px 14px 14px',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-cta)',
    padding: 13,
    font: '700 14px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  gugurStrip: {
    appearance: 'none',
    border: '1px solid var(--g4-obsidian-line)',
    width: '100%',
    background: 'var(--g4-obsidian-card)',
    color: 'var(--g4-obsidian-ink)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '13px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  gugurTitle: { display: 'block', font: '800 14px/1.2 var(--g4-font-display)', letterSpacing: '-0.2px' },
  gugurMeta: { display: 'block', font: '500 11px/1.4 var(--g4-font-ui)', opacity: 0.75, marginTop: 2 },
  gugurGo: { font: '800 18px/1 var(--g4-font-display)', flex: 'none' },
  trophyCard: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  trophyRow: {
    paddingTop: 6,
    borderTop: '1px solid var(--g4-border-soft)',
  },
  trophyComp: { font: '700 11px/1.2 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  trophyWinner: { font: '700 13px/1.3 var(--g4-font-ui)', marginTop: 2 },
  rollCard: {
    background: 'var(--g4-surface)',
    border: '1.5px dashed var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
  },
  rollTrigger: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    cursor: 'pointer',
  },
  select: {
    font: '600 13px/1.2 var(--g4-font-ui)',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1.5px solid var(--g4-text)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
  },
  rollPrimary: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#fff',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '11px 14px',
    font: '700 12px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  rollSecondary: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '10px 14px',
    font: '700 12px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  inviteCard: {
    background: 'var(--g4-surface)',
    border: '1.5px dashed var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: 'var(--g4-pad-card-sm) var(--g4-pad-card)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  inviteTitle: { font: '700 13px/1.2 var(--g4-font-ui)' },
  inviteUrl: {
    font: '500 10px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  copyPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-on-ink)',
    font: '700 11px/1 var(--g4-font-ui)',
    padding: '8px 12px',
    borderRadius: 'var(--g4-radius-pill)',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    flex: 'none',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(23,19,16,0.62)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 70,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '86dvh',
    overflowY: 'auto',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: '20px 20px 0 0',
    padding: '16px var(--g4-gutter) 28px',
    boxSizing: 'border-box',
  },
  modalHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  xrayStats: {
    display: 'flex',
    justifyContent: 'space-between',
    font: '600 12px/1.3 var(--g4-font-ui)',
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 10,
    padding: '8px 12px',
  },
  textClose: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text)',
    font: '800 16px/1 var(--g4-font-ui)',
    padding: 4,
    cursor: 'pointer',
  },
  muted: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    padding: '40px var(--g4-gutter)',
    textAlign: 'center',
  },
};
