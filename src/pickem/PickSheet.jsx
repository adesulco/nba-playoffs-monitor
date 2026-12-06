/**
 * /pick/:fixtureId — pick sheet · R2 screen 2 (v0.83.0).
 *
 * The screen the whole loop is measured on: invite link → first confirmed
 * pick in ≤3 taps, ≤60 seconds, NO login wall, at 390×844. Pixel-faithful
 * to the #t4 pick sheet.
 *
 * How the tap budget is spent (from a /g/:code landing):
 *   tap 1 — "Gabung grup" on the invite landing lands here
 *   tap 2 — choose the winner (1 / X / 2)
 *   tap 3 — "Kunci pick"  → confirmed
 * Exact score and the ★ are deliberately OPTIONAL extras layered on top,
 * never gates: the winner alone is a complete, scoreable pick. That's what
 * keeps the floor at 3 taps while leaving depth for people who want it.
 *
 * Auth: none required. A signed-out visitor's picks go to guestStore
 * (device-keyed) and are claimed on first login via claimGuestPredictions.
 * The footer says so plainly rather than bouncing anyone to /login.
 *
 * Mechanics are frozen (handover 14 §3.6): ★ ×2 IS the existing jagoan
 * flag — the server clears any other jagoan on the same
 * (competition, matchday), so the client just sets the boolean. Exact
 * score is the existing Tebak Skor fields (picked_home / picked_away).
 * First-scorer and other prop picks are R6-parked: the question-card
 * pattern below leaves room for them without a redesign.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { listFixtures, upsertPrediction, listPredictions, joinGrup, leagueDetail, getFixture, getPrediction, getFixtureConsensus } from './api.js';
import { saveGuestPrediction, getGuestPrediction, saveGuestInvite, listGuestPredictions } from './guestStore.js';
import Countdown4a from './components/Countdown4a.jsx';
import { shareCard } from './share.js';
import { COMPETITIONS } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import { PickChip, LockBadge, formatCountdown } from './components/primitives4a.jsx';
import { IconChevronLeft, IconStar, IconCheck } from './components/icons4a.jsx';
import { WebMasthead4a } from './components/TabBar4a.jsx';
import ClubShield4a, { dualClubMeshStyle } from './components/ClubShield4a.jsx';
import { IconBoltUnderdog } from './components/ArenaBadges4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { formatMatchDayTime } from '../lib/timezone.js';
import SEO from '../components/SEO.jsx';
import { evPick, evLockComplete, evFirstPick } from '../lib/pickemEvents.js';

/**
 * v0.91.0 (Decision P3) — Sport-native & winner-smart Question 2 options.
 * Maps every sport's natural secondary question cleanly onto `(picked_home, picked_away)`
 * so 0021_scoring_v1.sql scores exact series/gim scores and basketball margins natively!
 */
function buildSportQ2(skinKey, fixture, outcome, showAll, tx) {
  const league = String(fixture?.league || '');
  const stage = String(fixture?.stage || '').toLowerCase();

  // 1. Esports (MLBB Bo3 / Bo5 / Bo7 series scores)
  if (skinKey === 'mlbb') {
    const isBo7 = stage === 'final' || stage.includes('grand');
    const winScores = isBo7 ? [[4, 1], [4, 2], [4, 3], [4, 0]] : [[3, 0], [3, 1], [3, 2]];
    const pairs = outcome === 'A'
      ? winScores.map(([w, l]) => [l, w])
      : winScores;
    return {
      title: isBo7 ? tx('Series score (Bo7)?', 'Skor seri (Bo7)?') : tx('Series score (Bo5)?', 'Skor seri (Bo5)?'),
      hint: tx('Exact series score 5 · winner 2 · nyaris 1 · ★ ×2', 'Skor seri tepat 5 · pemenang 2 · nyaris 1 · ★ ×2'),
      canExpand: false,
      items: pairs.map(([h, a]) => ({ h, a, label: `${h}–${a}` })),
    };
  }

  // 2. Badminton (BWF 2-0 / 2-1 games, or Sudirman 3-0 / 3-1 / 3-2 team ties)
  if (skinKey === 'badminton') {
    const isTeamTie = league.includes('SUDIRMAN');
    const winScores = isTeamTie ? [[3, 0], [3, 1], [3, 2]] : [[2, 0], [2, 1]];
    const pairs = outcome === 'A'
      ? winScores.map(([w, l]) => [l, w])
      : winScores;
    return {
      title: isTeamTie ? tx('Team tie score?', 'Skor beregu?') : tx('Game score (Best of 3)?', 'Skor gim (Best of 3)?'),
      hint: tx('Exact gim score 5 · winner 2 · ★ ×2', 'Skor gim tepat 5 · pemenang 2 · ★ ×2'),
      canExpand: false,
      items: pairs.map(([h, a]) => ({ h, a, label: `${h}–${a}` })),
    };
  }

  // 3. Volleyball (Proliga Best-of-5 set scores: 3-0, 3-1, 3-2)
  if (skinKey === 'voli') {
    const winScores = [[3, 0], [3, 1], [3, 2]];
    const pairs = outcome === 'A'
      ? winScores.map(([w, l]) => [l, w])
      : winScores;
    return {
      title: tx('Set score (Best of 5)?', 'Skor set (Best of 5)?'),
      hint: tx('Exact set score 5 · winner 2 · nyaris 1 · ★ ×2', 'Skor set tepat 5 · pemenang 2 · nyaris 1 · ★ ×2'),
      canExpand: false,
      items: pairs.map(([h, a]) => ({ h, a, label: `${h}–${a}` })),
    };
  }

  // 4. Footy (AFL & NRL Winning Margin Bands encoded around base 100)
  if (skinKey === 'footy') {
    const isNrl = league.includes('NRL');
    const bands = isNrl
      ? [
          { diff: 4, en: '1–6 pts (golden point / tight)', id: 'Tipis 1–6 poin' },
          { diff: 10, en: '7–12 pts (1–2 tries)', id: '7–12 poin' },
          { diff: 16, en: '13–18 pts', id: '13–18 poin' },
          { diff: 24, en: '19+ pts (dominant)', id: 'Dominan 19+ poin' },
        ]
      : [
          { diff: 6, en: '1–12 pts (under 2 goals)', id: 'Tipis 1–12 poin' },
          { diff: 18, en: '13–24 pts (2–4 goals)', id: '13–24 poin' },
          { diff: 32, en: '25–39 pts', id: '25–39 poin' },
          { diff: 48, en: '40+ pts (blowout)', id: 'Dominan 40+ poin' },
        ];
    return {
      title: tx('Winning margin?', 'Selisih poin kemenangan?'),
      hint: tx('Result + margin band 3–5 · winner 2 · ★ ×2', 'Hasil + selisih poin 3–5 · pemenang 2 · ★ ×2'),
      canExpand: false,
      items: bands.map((b) => {
        const [h, a] = outcome === 'A' ? [100, 100 + b.diff] : [100 + b.diff, 100];
        return { h, a, label: tx(b.en, b.id) };
      }),
    };
  }

  // 5. Basketball (NBA / IBL Winning Margin Bands encoded around base 100)
  if (skinKey === 'basket') {
    const bands = [
      { diff: 3, en: '1–5 pts (clutch)', id: 'Tipis 1–5 poin' },
      { diff: 8, en: '6–10 pts', id: '6–10 poin' },
      { diff: 13, en: '11–15 pts', id: '11–15 poin' },
      { diff: 20, en: '16+ pts (blowout)', id: 'Dominan 16+ poin' },
    ];
    return {
      title: tx('Winning margin?', 'Selisih poin kemenangan?'),
      hint: tx('Result + margin band 3–5 · winner 2 · ★ ×2', 'Hasil + selisih poin 3–5 · pemenang 2 · ★ ×2'),
      canExpand: false,
      items: bands.map((b) => {
        const [h, a] = outcome === 'A' ? [100, 100 + b.diff] : [100 + b.diff, 100];
        return { h, a, label: tx(b.en, b.id) };
      }),
    };
  }

  // 6. Football (Winner-filtered scorelines so Q2 never contradicts Q1!)
  let base;
  let extra = [];
  if (outcome === 'H') {
    base = [[1, 0], [2, 0], [2, 1], [3, 1]];
    extra = [[3, 0], [3, 2], [4, 1], [4, 0]];
  } else if (outcome === 'A') {
    base = [[0, 1], [0, 2], [1, 2], [1, 3]];
    extra = [[0, 3], [2, 3], [1, 4], [0, 4]];
  } else if (outcome === 'D') {
    base = [[0, 0], [1, 1], [2, 2], [3, 3]];
    extra = [];
  } else {
    base = [[2, 1], [1, 0], [1, 1], [1, 2]];
    extra = [[2, 0], [0, 1], [2, 2], [0, 0], [3, 1], [1, 3]];
  }
  const list = showAll ? [...base, ...extra] : base;
  return {
    title: tx('Exact score?', 'Skor akhir?'),
    hint: tx(
      'Exact score 5 · result + margin 3 · result 2 · nyaris 1 · ★ ×2',
      'Skor tepat 5 · hasil + selisih 3 · hasil 2 · nyaris 1 · ★ ×2'
    ),
    canExpand: extra.length > 0,
    items: list.map(([h, a]) => ({ h, a, label: `${h}–${a}` })),
  };
}

export default function PickSheet() {
  return (
    <AuthProvider>
      <PickSheetInner />
    </AuthProvider>
  );
}

function PickSheetInner() {
  const { fixtureId } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { lang, effectiveTimeZone } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const inviteCode = params.get('invite') || '';

  const [fixture, setFixture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [outcome, setOutcome] = useState(null);
  const [score, setScore] = useState(null); // [home, away] | null
  const [showAllScores, setShowAllScores] = useState(false);
  const [star, setStar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  // Matchweek chaining (doc 17 S2): the other fixtures of this MW and which
  // ones already have my pick → "x dari y pick MW" + "Pick berikutnya".
  const [mw, setMw] = useState({ fixtures: [], pickedIds: new Set() });
  const [consensus, setConsensus] = useState(null);
  const landedAt = useRef(Date.now());
  const tapsRef = useRef(0);

  const competition = fixture?.league ? COMPETITIONS[fixture.league] : null;
  const skin = useMemo(
    () => skinForCompetition(fixture?.league, competition),
    [fixture?.league, competition]
  );

  // ─── Load the fixture + any prediction already made ───────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      // One read for the fixture (get-fixture, S1) instead of paging a
      // competition's whole list to find it.
      const res = await getFixture({ id: fixtureId });
      if (cancelled) return;
      const found = res?.ok ? res.fixture : null;
      setFixture(found);
      setLoading(false);
      if (!found) return;
      // Prefill: server prediction when signed in, guest store otherwise.
      if (user) {
        const res = await getPrediction({ fixture_id: fixtureId });
        const mine = res?.ok ? res.prediction : null;
        if (mine && !cancelled) {
          setOutcome(mine.picked_outcome ?? null);
          if (mine.picked_home != null && mine.picked_away != null) {
            setScore([mine.picked_home, mine.picked_away]);
          }
          setStar(!!mine.is_jagoan);
        }
      } else {
        const g = getGuestPrediction(fixtureId);
        if (g && !cancelled) {
          setOutcome(g.picked_outcome ?? null);
          if (g.picked_home != null && g.picked_away != null) setScore([g.picked_home, g.picked_away]);
          setStar(!!g.is_jagoan);
        }
      }
    })();
    return () => { cancelled = true; };
    // `params` is intentionally omitted: the league hint only matters on
    // first load, and including it would refetch on unrelated query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureId, user]);

  // ─── The rest of the matchweek (chaining + progress) ──────────────────
  useEffect(() => {
    if (!fixture?.league || fixture.matchday == null) return undefined;
    let cancelled = false;
    (async () => {
      const [fx, pr] = await Promise.all([
        listFixtures({ league: fixture.league, matchday: fixture.matchday, limit: 100 }),
        user ? listPredictions({ competition: fixture.league, limit: 500 }) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      const fixtures = (fx?.fixtures || []).slice().sort((a, b) => new Date(a.kickoff_at) - new Date(b.kickoff_at));
      const ids = new Set(fixtures.map((f) => f.id));
      const pickedIds = new Set(
        user
          ? (pr?.predictions || []).filter((p) => ids.has(p.fixture_id)).map((p) => p.fixture_id)
          : listGuestPredictions(fixture.league).filter((p) => ids.has(p.fixture_id)).map((p) => p.fixture_id),
      );
      setMw({ fixtures, pickedIds });
    })();
    return () => { cancelled = true; };
  }, [fixture?.league, fixture?.matchday, user, saved]);

  // ─── Lock state: one timeout at lock time, no 1 Hz loop (the badge ticks
  //     on its own in Countdown4a). ──────────────────────────────────────
  const lockAtMs = fixture?.lock_at ? new Date(fixture.lock_at).getTime() : null;
  useEffect(() => {
    if (lockAtMs == null || lockAtMs <= Date.now()) return undefined;
    const id = setTimeout(() => setNow(Date.now()), Math.min(lockAtMs - Date.now() + 50, 2 ** 31 - 1));
    return () => clearTimeout(id);
  }, [lockAtMs]);
  const secondsLeft = lockAtMs != null ? Math.max(0, Math.floor((lockAtMs - now) / 1000)) : null;
  const locked = fixture ? (fixture.status !== 'scheduled' || (secondsLeft != null && secondsLeft <= 0)) : false;

  // Wave 3: Post-lock Crowd Consensus ("Suara Publik") — strictly fetched once locked.
  useEffect(() => {
    if (!locked || !fixture?.id) {
      setConsensus(null);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const res = await getFixtureConsensus({ fixture_id: fixture.id });
      if (!cancelled && res?.ok && res.locked && res.consensus) {
        setConsensus(res.consensus);
      }
    })();
    return () => { cancelled = true; };
  }, [locked, fixture?.id]);

  const mwUnit = competition?.rounds?.unit || 'MW';
  const mwPicked = mw.fixtures.filter((f) => (f.id === fixtureId ? (saved || mw.pickedIds.has(f.id)) : mw.pickedIds.has(f.id))).length;
  const mwTotal = mw.fixtures.length;
  const nextOpen = mw.fixtures.find((f) => f.id !== fixtureId && !mw.pickedIds.has(f.id) && f.status === 'scheduled' && new Date(f.lock_at || f.kickoff_at).getTime() > Date.now()) || null;

  // ─── Save ─────────────────────────────────────────────────────────────
  const handleConfirm = useCallback(async () => {
    if (!fixture || !outcome || locked) return;
    setSaving(true);
    setError(null);

    const payload = {
      fixture_id: fixture.id,
      league: fixture.league,
      matchday: fixture.matchday,
      picked_outcome: outcome,
      is_jagoan: star,
      ...(score ? { picked_home: score[0], picked_away: score[1] } : {}),
    };

    if (user) {
      const res = await upsertPrediction(payload);
      if (!res?.ok) {
        setSaving(false);
        setError(
          res?.error === 'not_authenticated'
            ? tx('Please sign in again', 'Coba masuk lagi')
            : String(res?.error || tx('Could not save your pick', 'Gagal menyimpan pick'))
        );
        return;
      }
      // Join-on-confirm (doc 17 §2.3): a pick made from an invite link
      // enrols you in that grup. Best-effort — the pick is already saved;
      // "already a member" and a full grup both leave the pick intact.
      if (inviteCode) {
        try {
          const d = await leagueDetail({ code: inviteCode });
          if (d?.ok && d.league?.id) await joinGrup({ leagueId: d.league.id, inviteCode });
        } catch { /* best-effort */ }
      }
      setSaving(false);
    } else {
      // No login wall: persist locally, claim on first sign-in — and
      // remember which grup invited us so the claim also joins it.
      saveGuestPrediction(payload);
      if (inviteCode) saveGuestInvite(inviteCode);
      setSaving(false);
    }

    setSaved(true);
    evPick({
      competition: fixture.league,
      format: score ? 'outcome+score' : 'outcome',
      hasJagoan: star,
    });
    // The funnel metric the R2 exit test is scored on.
    evFirstPick({
      tapsFromLanding: tapsRef.current,
      isGuest: !user,
      competition: fixture.league,
    });
    if (score) evLockComplete({ pickedN: 2, totalN: 2, competition: fixture.league });
  }, [fixture, outcome, score, star, locked, user, tx]);

  // ─── Render ───────────────────────────────────────────────────────────
  if (loading) {
    return <Shell><p style={S.muted}>{tx('Loading the match…', 'Memuat pertandingan…')}</p></Shell>;
  }

  if (!fixture) {
    return (
      <Shell>
        <p style={S.muted}>{tx('That match is no longer available.', 'Pertandingan itu sudah tidak tersedia.')}</p>
        <button type="button" onClick={() => navigate('/')} style={S.ctaInk}>
          {tx('See all matches', 'Lihat semua pertandingan')}
        </button>
      </Shell>
    );
  }

  const home = fixture.home_team;
  const away = fixture.away_team;
  const kickoffLabel = fixture.kickoff_at
    ? formatMatchDayTime(fixture.kickoff_at, lang, effectiveTimeZone, { uppercase: true })
    : '';

  // Options come from the skin, so Basket renders two and Bola three.
  const options = (skin.primaryLabels || []).map((o) => ({
    ...o,
    label: o.value === 'H' ? home : o.value === 'A' ? away : tx('Draw', 'Seri'),
  }));

  const q2 = buildSportQ2(skin.key, fixture, outcome, showAllScores, tx);

  const handleSelectOutcome = (nextOut) => {
    tapsRef.current += 1;
    setOutcome(nextOut);
    setSaved(false);
    // Keep Q2 score aligned with Q1 winner!
    if (score) {
      const [sh, sa] = score;
      if (nextOut === 'D' && sh !== sa) setScore([1, 1]);
      else if (nextOut === 'H' && sh <= sa) setScore(sh === sa ? null : [sa, sh]);
      else if (nextOut === 'A' && sa <= sh) setScore(sh === sa ? null : [sa, sh]);
    }
  };

  const answered = (outcome ? 1 : 0) + (score ? 1 : 0);
  const totalQuestions = 2; // winner + exact score / margin. Props are R6-parked.

  return (
    <Shell inviteCode={inviteCode}>
      <SEO
        title={`${home} vs ${away} — pick | gibol.co`}
        description={`Pick ${home} vs ${away} di gibol.co. Gratis — semua demi gengsi.`}
        noindex
      />

      {/* Header: back · title · live lock countdown */}
      <header style={S.header}>
        <button
          type="button"
          onClick={() => navigate(inviteCode ? `/g/${inviteCode}` : '/')}
          aria-label={tx('Back', 'Kembali')}
          style={S.iconBtn}
        >
          <IconChevronLeft size={20} />
        </button>
        <span style={S.headerTitle}>
          {tx('Pick', 'Pick')} · {competition?.label || fixture.league}
        </span>
        <Countdown4a lockAt={fixture.lock_at} locked={locked} lang={lang} />
      </header>

      <div className="g4-body" style={S.body}>
        <div className="g4-split-2col">
          {/* Left Column: Floodlight Match Stage + Post-Lock Consensus + Round Queue */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                ...S.banner,
                ...dualClubMeshStyle(home, away, { alpha: 0.20 }),
              }}
            >
              <div style={{ ...S.bannerStrip, background: skin.accent }}>
                <span>{stageLabel(fixture, lang)}</span>
                <span>{kickoffLabel}</span>
              </div>
              <div style={S.bannerTeams}>
                <div style={S.bannerClubCol}>
                  <ClubShield4a name={home} size={40} />
                  <span>{home}</span>
                </div>
                <span style={S.vs}>{skin.key === 'basket' ? '@' : 'VS'}</span>
                <div style={S.bannerClubCol}>
                  <ClubShield4a name={away} size={40} />
                  <span>{away}</span>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div style={S.progressRow}>
              <span style={S.progressLabel}>
                {tx(`Pick ${answered} of ${totalQuestions}`, `Pick ${answered} dari ${totalQuestions}`)}
              </span>
              <div style={S.progressTrack}>
                <div
                  style={{
                    ...S.progressFill,
                    width: `${(answered / totalQuestions) * 100}%`,
                    background: skin.accent,
                  }}
                />
              </div>
              {mwTotal > 0 && (
                <span style={S.progressLabel}>
                  {mwUnit}{fixture.matchday}: {mwPicked}/{mwTotal}
                </span>
              )}
            </div>

            {/* Wave 3: Post-lock Crowd Consensus ("Suara Publik") + Underdog ×1.5 indicator */}
            {locked && consensus && consensus.total_picks > 0 && (
              <section style={S.consensusBox} aria-label={tx('Crowd picks', 'Suara publik')}>
                <div style={S.consensusHead}>
                  <span>
                    {tx(`CROWD PULSE · ${consensus.total_picks} PICKS`, `SUARA PUBLIK · ${consensus.total_picks} PICK`)}
                  </span>
                  {consensus.star_pct > 0 && (
                    <span style={{ color: 'var(--g4-gold)' }}>
                      ★ {consensus.star_pct}% {tx('starred', 'pasang bintang')}
                    </span>
                  )}
                </div>
                <div style={S.consensusBar}>
                  {options.map((o) => {
                    const bucket = consensus.outcomes?.[o.value];
                    const pct = bucket?.pct || 0;
                    if (pct <= 0) return null;
                    const bg = o.value === 'H' ? skin.accent : o.value === 'A' ? 'var(--g4-cyan)' : '#64748B';
                    return (
                      <div
                        key={o.value}
                        style={{ width: `${Math.max(pct, 6)}%`, background: bg, height: '100%' }}
                        title={`${o.label}: ${pct}%`}
                      />
                    );
                  })}
                </div>
                <div style={S.consensusChips}>
                  {options.map((o) => {
                    const bucket = consensus.outcomes?.[o.value] || { pct: 0, is_underdog: false };
                    return (
                      <span key={o.value} style={S.consensusPill}>
                        <strong>{o.label}</strong> {bucket.pct}%
                        {bucket.is_underdog && (
                          <span style={S.underdogBadge} title={tx('Under 25% crowd share · ×1.5 bonus', 'Di bawah 25% suara publik · poin ×1,5')}>
                            <IconBoltUnderdog size={11} /> ×1.5
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
                {Array.isArray(consensus.top_scores) && consensus.top_scores.length > 0 && (
                  <div style={S.topScoresRow}>
                    <span style={{ color: 'var(--g4-text-muted)' }}>
                      {tx('Top picks:', 'Skor favorit:')}
                    </span>
                    {consensus.top_scores.map((ts) => (
                      <span key={`${ts.h}-${ts.a}`} style={S.scoreTag}>
                        {formatConsensusScore(ts.h, ts.a, skin.key, home, away)} ({ts.pct}%)
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Matchweek Quick-Jump Strip */}
            {mw.fixtures.length > 1 && (
              <section style={S.card} aria-label={tx('Matchweek slate', 'Daftar laga pekan ini')}>
                <div style={S.consensusHead}>
                  <span>{tx(`${mwUnit}${fixture.matchday} MATCHES`, `DAFTAR LAGA ${mwUnit}${fixture.matchday}`)}</span>
                  <span>{mwPicked}/{mwTotal}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                  {mw.fixtures.slice(0, 8).map((fx) => {
                    const active = fx.id === fixtureId;
                    const done = fx.id === fixtureId ? saved || mw.pickedIds.has(fx.id) : mw.pickedIds.has(fx.id);
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => {
                          if (active) return;
                          setSaved(false);
                          setOutcome(null);
                          setScore(null);
                          setStar(false);
                          setError(null);
                          navigate(`/pick/${fx.id}?league=${encodeURIComponent(fixture.league)}${inviteCode ? `&invite=${encodeURIComponent(inviteCode)}` : ''}`);
                        }}
                        style={{
                          appearance: 'none',
                          border: active ? '1px solid var(--g4-accent)' : '1px solid var(--g4-border-soft)',
                          background: active ? 'var(--g4-surface-2)' : 'var(--g4-bg)',
                          color: 'var(--g4-text)',
                          borderRadius: 9,
                          padding: '7px 10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          font: '600 12px/1.2 var(--g4-font-ui)',
                          cursor: active ? 'default' : 'pointer',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <ClubShield4a name={fx.home_team} size={17} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {fx.home_team} vs {fx.away_team}
                          </span>
                        </span>
                        <span style={{ color: done ? 'var(--g4-win)' : 'var(--g4-text-muted)', font: '700 10.5px/1 var(--g4-font-mono)', flexShrink: 0 }}>
                          {done ? '✓' : active ? '•' : '→'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Questions 1 & 2 + Star + Desktop Confirm Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Q1 — winner. The only required answer. */}
        <section style={S.card}>
          <h2 style={S.q}>1 · {tx('Who wins?', 'Siapa yang menang?')}</h2>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                disabled={locked}
                aria-pressed={outcome === o.value}
                onClick={() => handleSelectOutcome(o.value)}
                style={{
                  ...S.outcomeBtn,
                  ...(locked
                    ? S.outcomeLocked
                    : outcome === o.value
                      ? { background: skin.accent, color: '#fff', border: `1.5px solid ${skin.accent}` }
                      : {}),
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        {/* Q2 — sport-native score / series / margin (Decision P3). Optional, never a gate. */}
        <section style={S.card}>
          <h2 style={S.q}>
            2 · {q2.title}{' '}
            <span style={S.optional}>{tx('optional', 'opsional')}</span>
          </h2>
          <p style={S.hint}>
            {q2.hint}{' '}
            <button type="button" onClick={() => navigate('/aturan')} aria-label={tx('How points work', 'Cara hitung poin')} style={S.infoBtn}>ⓘ</button>
          </p>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {q2.items.map(({ h, a, label }) => {
              const isSel = score && score[0] === h && score[1] === a;
              return (
                <PickChip
                  key={`${h}-${a}`}
                  state={locked ? 'locked' : isSel ? 'selected' : 'default'}
                  onClick={locked ? undefined : () => {
                    tapsRef.current += 1;
                    if (isSel) {
                      setScore(null);
                    } else {
                      setScore([h, a]);
                      if (!outcome) {
                        setOutcome(h > a ? 'H' : a > h ? 'A' : 'D');
                      }
                    }
                    setSaved(false);
                  }}
                >
                  {label}
                </PickChip>
              );
            })}
            {!showAllScores && q2.canExpand && !locked && (
              <button type="button" onClick={() => setShowAllScores(true)} style={S.moreChip}>
                {tx('more…', 'lainnya…')}
              </button>
            )}
          </div>
          {score && !locked && skin.key !== 'basket' && skin.key !== 'footy' && (
            <p style={S.hint}>
              {tx(
                `${home} ${score[0]}–${score[1]} ${away}`,
                `${home} ${score[0]}–${score[1]} ${away}`
              )}
            </p>
          )}
        </section>

        {/* ★ card — the existing jagoan mechanic, new presentation. */}
        <section style={{ ...S.card, ...S.starCard }}>
          <div>
            <div style={S.starTitle}>
              <IconStar size={15} filled={star} /> {tx('Add your star?', 'Pasang bintang?')}
            </div>
            <div style={S.starMeta}>
              {tx(
                'Double points · one star per matchday',
                'Poin ×2 · satu bintang per matchday'
              )}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={star}
            aria-label={tx('Add your star', 'Pasang bintang')}
            disabled={locked}
            onClick={() => { setStar((v) => !v); setSaved(false); }}
            style={{
              ...S.switch,
              background: star ? 'var(--g4-scarlet)' : 'rgba(255,255,255,.25)',
              cursor: locked ? 'default' : 'pointer',
            }}
          >
            <span style={{ ...S.switchKnob, left: star ? 23 : 3 }} />
          </button>
        </section>

        {error && <p style={S.error}>{error}</p>}

            {/* Inline CTA card (always accessible on Desktop & Mobile scroll) */}
            <div style={S.inlineActionCard}>
              {locked ? (
                <div style={{ ...S.cta, background: 'var(--g4-locked-chip-bg)', color: 'var(--g4-locked-chip-fg)' }}>
                  {tx('Picks are locked', 'Pick sudah terkunci')}
                </div>
              ) : saved ? (
                nextOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSaved(false); setOutcome(null); setScore(null); setStar(false); setError(null);
                      navigate(`/pick/${nextOpen.id}?league=${encodeURIComponent(fixture.league)}${inviteCode ? `&invite=${encodeURIComponent(inviteCode)}` : ''}`);
                    }}
                    style={{ ...S.cta, background: 'var(--g4-scarlet)', color: '#fff', cursor: 'pointer' }}
                  >
                    <IconCheck size={17} /> {tx(`Saved · next: ${nextOpen.home_team} vs ${nextOpen.away_team} →`, `Tersimpan · berikutnya: ${nextOpen.home_team} vs ${nextOpen.away_team} →`)}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(inviteCode ? `/grup/${inviteCode}` : '/')}
                    style={{ ...S.cta, background: 'var(--g4-win)', cursor: 'pointer' }}
                  >
                    <IconCheck size={17} /> {mwTotal > 0 && mwPicked >= mwTotal ? tx(`All ${mwUnit}${fixture.matchday} picks in`, `Semua pick ${mwUnit}${fixture.matchday} masuk`) : tx('Pick locked in', 'Pick kamu tersimpan')}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={!outcome || saving}
                  onClick={handleConfirm}
                  style={{
                    ...S.cta,
                    background: outcome ? 'var(--g4-scarlet)' : 'var(--g4-locked-chip-bg)',
                    color: outcome ? '#fff' : 'var(--g4-locked-chip-fg)',
                    cursor: outcome && !saving ? 'pointer' : 'default',
                  }}
                >
                  {saving
                    ? tx('Saving…', 'Menyimpan…')
                    : !outcome
                      ? tx('Choose a winner first', 'Pilih pemenang dulu')
                      : score
                        ? tx('Lock my pick', 'Kunci pick')
                        : tx('Lock my pick → add a score?', 'Kunci pick → tambah skor?')}
                </button>
              )}
              {saved && outcome && (
                <button
                  type="button"
                  style={S.shareBtn}
                  onClick={() => shareCard({
                    type: 'matchday',
                    params: { home, away, pick: outcome === 'H' ? home : outcome === 'A' ? away : tx('Draw', 'Seri'), code: inviteCode },
                    title: `${home} vs ${away}`,
                    text: tx(`My pick: ${outcome === 'H' ? home : outcome === 'A' ? away : 'draw'}${score ? ` ${score[0]}–${score[1]}` : ''} · gibol.co`, `Pick-ku: ${outcome === 'H' ? home : outcome === 'A' ? away : 'seri'}${score ? ` ${score[0]}–${score[1]}` : ''} · gibol.co`),
                    url: inviteCode ? `https://www.gibol.co/g/${inviteCode}` : 'https://www.gibol.co/',
                  })}
                >
                  {tx('Share my pick', 'Bagikan pick-ku')}
                </button>
              )}
              {!user && (
                <p style={S.guestNote}>
                  {tx(
                    'No sign-up needed — your pick saves on this device and follows you when you join.',
                    'Tanpa daftar — pickmu tersimpan di perangkat ini dan ikut waktu kamu gabung.'
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky mobile footer CTA (<900px only) */}
      <footer className="g4-mobile-only" style={S.footer}>
        {locked ? (
          <div style={{ ...S.cta, background: 'var(--g4-locked-chip-bg)', color: 'var(--g4-locked-chip-fg)' }}>
            {tx('Picks are locked', 'Pick sudah terkunci')}
          </div>
        ) : saved ? (
          <>
            {mwTotal > 0 && (
              <p style={S.progress}>
                {tx(`${mwPicked} of ${mwTotal} picks ${mwUnit}${fixture.matchday}`, `${mwPicked} dari ${mwTotal} pick ${mwUnit}${fixture.matchday}`)}
              </p>
            )}
            {nextOpen ? (
              <button
                type="button"
                // Chain straight into the next unpicked match of this matchweek
                // (doc 17 S2): one tap per fixture, not ~40 per matchweek.
                onClick={() => {
                  setSaved(false); setOutcome(null); setScore(null); setStar(false); setError(null);
                  navigate(`/pick/${nextOpen.id}?league=${encodeURIComponent(fixture.league)}${inviteCode ? `&invite=${encodeURIComponent(inviteCode)}` : ''}`);
                }}
                style={{ ...S.cta, background: 'var(--g4-scarlet)', color: '#fff' }}
              >
                <IconCheck size={17} /> {tx(`Saved · next: ${nextOpen.home_team} vs ${nextOpen.away_team} →`, `Tersimpan · berikutnya: ${nextOpen.home_team} vs ${nextOpen.away_team} →`)}
              </button>
            ) : (
              <button
                type="button"
                // After the last pick the payoff is seeing where you stand.
                onClick={() => navigate(inviteCode ? `/grup/${inviteCode}` : '/')}
                style={{ ...S.cta, background: 'var(--g4-win)' }}
              >
                <IconCheck size={17} /> {mwTotal > 0 && mwPicked >= mwTotal ? tx(`All ${mwUnit}${fixture.matchday} picks in`, `Semua pick ${mwUnit}${fixture.matchday} masuk`) : tx('Pick locked in', 'Pick kamu tersimpan')}
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            disabled={!outcome || saving}
            onClick={handleConfirm}
            style={{
              ...S.cta,
              background: outcome ? 'var(--g4-scarlet)' : 'var(--g4-locked-chip-bg)',
              color: outcome ? '#fff' : 'var(--g4-locked-chip-fg)',
              cursor: outcome && !saving ? 'pointer' : 'default',
            }}
          >
            {saving
              ? tx('Saving…', 'Menyimpan…')
              : !outcome
                ? tx('Choose a winner first', 'Pilih pemenang dulu')
                : score
                  ? tx('Lock my pick', 'Kunci pick')
                  : tx('Lock my pick → add a score?', 'Kunci pick → tambah skor?')}
          </button>
        )}
        {saved && outcome && (
          <button
            type="button"
            style={S.shareBtn}
            onClick={() => shareCard({
              type: 'matchday',
              params: { home, away, pick: outcome === 'H' ? home : outcome === 'A' ? away : tx('Draw', 'Seri'), code: inviteCode },
              title: `${home} vs ${away}`,
              text: tx(`My pick: ${outcome === 'H' ? home : outcome === 'A' ? away : 'draw'}${score ? ` ${score[0]}–${score[1]}` : ''} · gibol.co`, `Pick-ku: ${outcome === 'H' ? home : outcome === 'A' ? away : 'seri'}${score ? ` ${score[0]}–${score[1]}` : ''} · gibol.co`),
              url: inviteCode ? `https://www.gibol.co/g/${inviteCode}` : 'https://www.gibol.co/',
            })}
          >
            {tx('Share my pick', 'Bagikan pick-ku')}
          </button>
        )}
        {!user && (
          <p style={S.guestNote}>
            {tx(
              'No sign-up needed — your pick saves on this device and follows you when you join.',
              'Tanpa daftar — pickmu tersimpan di perangkat ini dan ikut waktu kamu gabung.'
            )}
          </p>
        )}
      </footer>
    </Shell>
  );
}

/** "SEMIFINAL 1" / "MATCHWEEK 3" / "GROUP · MD2" from the fixture row. */
function stageLabel(fixture, lang) {
  const s = String(fixture.stage || '').toLowerCase();
  const md = fixture.matchday;
  if (s === 'final') return lang === 'id' ? 'FINAL' : 'FINAL';
  if (s.startsWith('sf')) return lang === 'id' ? 'SEMIFINAL' : 'SEMIFINAL';
  if (s.startsWith('f-l')) return `FINAL ${s.slice(-2).toUpperCase()}`;
  if (s === 'qf') return lang === 'id' ? 'PEREMPAT FINAL' : 'QUARTERFINAL';
  if (s === 'r16') return lang === 'id' ? '16 BESAR' : 'ROUND OF 16';
  if (s === 'r32') return lang === 'id' ? '32 BESAR' : 'ROUND OF 32';
  if (s === '3rd') return lang === 'id' ? 'PEREBUTAN TEMPAT 3' : 'THIRD PLACE';
  if (s === 'regular') return lang === 'id' ? `PEKAN ${md}` : `MATCHWEEK ${md}`;
  return lang === 'id' ? `GRUP · MD${md}` : `GROUP · MD${md}`;
}

function formatConsensusScore(h, a, skinKey, home, away) {
  if ((skinKey === 'footy' || skinKey === 'basket') && (h >= 100 || a >= 100)) {
    const diff = Math.abs(h - a);
    const side = h >= a ? home : away;
    return `${side} +${diff}`;
  }
  return `${h}–${a}`;
}

function Shell({ inviteCode, children }) {
  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <WebMasthead4a grupCode={inviteCode || undefined} />
      {children}
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    display: 'flex',
    flexDirection: 'column',
    maxWidth: 480,
    margin: '0 auto',
    paddingBottom: 110, // room for the sticky footer
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: '18px var(--g4-gutter) 10px',
  },
  iconBtn: {
    appearance: 'none',
    background: 'none',
    border: 'none',
    color: 'var(--g4-text)',
    padding: 4,
    cursor: 'pointer',
    display: 'flex',
  },
  headerTitle: {
    font: '800 16px/1.2 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    flex: 1,
    textAlign: 'center',
  },
  banner: {
    backgroundColor: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-card)',
    overflow: 'hidden',
    boxShadow: 'var(--g4-shadow-card)',
  },
  bannerStrip: {
    color: '#fff',
    display: 'flex',
    justifyContent: 'space-between',
    padding: '7px 14px',
    font: '700 10px/1.3 var(--g4-font-mono)',
    letterSpacing: '0.05em',
  },
  bannerTeams: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
    alignItems: 'center',
    padding: '18px 14px',
    font: '800 18px/1.15 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    gap: 10,
    textAlign: 'center',
  },
  bannerClubCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  vs: { font: '700 11px/1 var(--g4-font-mono)', color: 'var(--g4-text-muted)', flex: 'none' },
  progressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 2px',
  },
  inlineActionCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '12px 14px',
  },
  progressLabel: { font: '700 11px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)', flex: 'none' },
  progressTrack: {
    flex: 1,
    height: 6,
    background: 'var(--g4-locked-chip-bg)',
    borderRadius: 'var(--g4-radius-pill)',
    overflow: 'hidden',
  },
  progressFill: { height: 6, borderRadius: 'var(--g4-radius-pill)', transition: 'width .18s ease' },
  body: {
    padding: '8px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--g4-gap-card-sm)',
  },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: 'var(--g4-pad-card-sm) var(--g4-pad-card)',
  },
  consensusBox: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '10px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
  },
  consensusHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    font: '800 9px/1 var(--g4-font-ui)',
    letterSpacing: '0.5px',
    color: 'var(--g4-text-muted)',
  },
  consensusBar: {
    display: 'flex',
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    background: 'var(--g4-locked-chip-bg)',
    gap: 2,
  },
  consensusChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  consensusPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border)',
    borderRadius: '999px',
    padding: '4px 9px',
    font: '600 11px/1.2 var(--g4-font-ui)',
  },
  underdogBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    background: 'var(--g4-gold-bg)',
    color: 'var(--g4-gold)',
    borderRadius: 999,
    padding: '2px 6px',
    font: '800 9.5px/1 var(--g4-font-mono)',
  },
  topScoresRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    font: '600 10px/1.2 var(--g4-font-ui)',
  },
  scoreTag: {
    background: 'var(--g4-bg)',
    borderRadius: 6,
    padding: '3px 7px',
    font: '700 10px/1.1 var(--g4-font-ui)',
  },
  q: {
    font: '800 14px/1.25 var(--g4-font-display)',
    color: 'var(--g4-text)',
    margin: 0,
  },
  optional: {
    font: '600 9px/1 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  outcomeBtn: {
    appearance: 'none',
    flex: 1,
    textAlign: 'center',
    padding: '11px 4px',
    borderRadius: 10,
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    font: '700 13px/1.2 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  outcomeLocked: {
    background: 'var(--g4-locked-chip-bg)',
    color: 'var(--g4-locked-chip-fg)',
    border: '1.5px solid transparent',
    cursor: 'default',
  },
  moreChip: {
    appearance: 'none',
    padding: '8px 14px',
    borderRadius: 'var(--g4-radius-pill)',
    border: '1.5px solid var(--g4-border)',
    background: 'transparent',
    color: 'var(--g4-text-muted)',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  hint: { font: '600 10px/1.4 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: '7px 0 0' },
  starCard: {
    background: 'var(--g4-obsidian-card)',
    border: '1px solid var(--g4-obsidian-line)',
    color: 'var(--g4-obsidian-ink)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  starTitle: {
    font: '800 14px/1.2 var(--g4-font-display)',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  starMeta: { font: '500 11px/1.4 var(--g4-font-ui)', opacity: 0.7, marginTop: 2 },
  switch: {
    appearance: 'none',
    border: 'none',
    position: 'relative',
    width: 48,
    height: 28,
    borderRadius: 'var(--g4-radius-pill)',
    flex: 'none',
    transition: 'background .15s ease',
  },
  switchKnob: {
    position: 'absolute',
    top: 3,
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: 'var(--g4-paper)',
    transition: 'left .15s ease',
  },
  footer: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 480,
    margin: '0 auto',
    padding: '12px var(--g4-gutter) 20px',
    background: 'var(--g4-bg)',
    borderTop: '1px solid var(--g4-border)',
    boxSizing: 'border-box',
  },
  cta: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    borderRadius: 'var(--g4-radius-cta-lg)',
    padding: 15,
    font: '700 15px/1.2 var(--g4-font-ui)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    boxSizing: 'border-box',
  },
  ctaInk: {
    appearance: 'none',
    border: 'none',
    marginTop: 14,
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '13px 22px',
    font: '700 14px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  infoBtn: {
    appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)',
    font: '700 12px/1 var(--g4-font-ui)', padding: '0 2px', cursor: 'pointer', verticalAlign: 'baseline',
  },
  shareBtn: {
    appearance: 'none', border: '1.5px solid var(--g4-text)', background: 'transparent', color: 'var(--g4-text)',
    font: '700 13px/1 var(--g4-font-ui)', padding: '12px 16px', borderRadius: 'var(--g4-radius-pill)',
    cursor: 'pointer', width: '100%', marginTop: 8, boxSizing: 'border-box',
  },
  progress: {
    margin: '0 0 8px', textAlign: 'center',
    font: '700 12px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)',
  },
  guestNote: {
    font: '500 10px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    textAlign: 'center',
    margin: '8px 0 0',
  },
  error: { font: '600 12px/1.4 var(--g4-font-ui)', color: 'var(--g4-lose)', margin: 0 },
  muted: {
    font: '500 13px/1.5 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    padding: '40px var(--g4-gutter)',
    textAlign: 'center',
  },
};
