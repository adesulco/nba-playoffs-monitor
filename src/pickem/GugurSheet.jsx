/**
 * /gugur/:code — Gugur (Survivor) sheet · R4a-1 / M1 (v0.85.0).
 *
 * The doc-16 pitch: pick ONE team to win per matchday, no team twice,
 * wrong = out, last standing wins the grup. The engine has existed since
 * migration 0017 (entries, no-reuse, elimination inside the scoring RPC)
 * and upsert-survivor-pick / list-survivor enforce everything server-side
 * — this screen is the surfacing, in the 4a grammar.
 *
 * Grup-scoped on purpose (/gugur/:code, not /gugur): survivor is a grup
 * game — "last standing wins THE GRUP" — so the sheet always knows whose
 * board to show. Route is gated on the grup's enabled_modes.survivor.
 *
 * Three states, one screen:
 *   alive       → team grid for the current matchday (used teams greyed,
 *                 one tap to pick, server confirms), then locked pick.
 *   eliminated  → "pantau" mode: the board, who's still alive, and the
 *                 "Gugur di MW_" share card CTA. Eliminated ≠ gone —
 *                 doc 16 explicitly wants re-engagement via pantau.
 *   guest       → the board + login CTA. Survivor entries are per-account
 *                 (elimination must survive device changes), so there is
 *                 deliberately NO guest survivor pick.
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  listFixtures, listSurvivor, upsertSurvivorPick, leagueDetail, survivorBoard,
} from './api.js';
import { COMPETITIONS } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import { LockBadge } from './components/primitives4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import ClubShield4a from './components/ClubShield4a.jsx';
import StoryTicketModal4a from './components/StoryTicketModal4a.jsx';
import { IconChevronLeft } from './components/icons4a.jsx';
import { IconStoryCard } from './components/ArenaBadges4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { formatShortDate } from '../lib/timezone.js';
import SEO from '../components/SEO.jsx';

export default function GugurSheet() {
  return (
    <AuthProvider>
      <GugurSheetInner />
    </AuthProvider>
  );
}

function GugurSheetInner() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { lang, effectiveTimeZone } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [league, setLeague] = useState(null);
  const [board, setBoard] = useState(null);
  const [fixtures, setFixtures] = useState([]);
  const [entry, setEntry] = useState(null);
  const [picks, setPicks] = useState([]);
  const [saving, setSaving] = useState(null); // tricode being saved
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [storyOpen, setStoryOpen] = useState(false);

  // Grup + board (public), fixtures for the grup's competition.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [ld, bd] = await Promise.all([
        leagueDetail({ code }),
        survivorBoard({ code }),
      ]);
      if (cancelled) return;
      setLeague(ld?.league || null);
      setBoard(bd?.ok ? bd : null);
      const comp = ld?.league?.competition;
      if (comp) {
        const fx = await listFixtures({ league: comp, status: 'scheduled', limit: 500 });
        if (cancelled) return;
        const nowMs = Date.now();
        setFixtures(
          (fx?.fixtures || [])
            .filter((f) => new Date(f.lock_at || f.kickoff_at).getTime() > nowMs)
            .sort((a, b) => new Date(a.kickoff_at) - new Date(b.kickoff_at))
        );
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [code]);

  // My survivor state (authed only).
  useEffect(() => {
    if (!user || !league?.competition) return undefined;
    let cancelled = false;
    (async () => {
      const res = await listSurvivor({ competition: league.competition, league_id: league.id });
      if (cancelled) return;
      if (res.ok) { setEntry(res.entry); setPicks(res.picks); }
    })();
    return () => { cancelled = true; };
  }, [user, league?.competition]);

  const competition = league?.competition ? COMPETITIONS[league.competition] : null;
  const skin = useMemo(
    () => skinForCompetition(league?.competition, competition),
    [league?.competition, competition]
  );

  const eliminated = entry?.status === 'out';
  const usedTricodes = useMemo(() => new Set(entry?.used_team_ids || []), [entry]);

  // Current matchday = the earliest one still open.
  const currentMatchday = fixtures[0]?.matchday ?? null;
  const mdFixtures = fixtures.filter((f) => f.matchday === currentMatchday);
  const myMdPick = picks.find((p) => p.matchday === currentMatchday) || null;
  const nextLock = mdFixtures[0]?.lock_at ? new Date(mdFixtures[0].lock_at).getTime() : null;

  async function pickTeam(fixture, tricode) {
    // A matchday pick made from another grup is shared; it may be reused
    // here only to start this grup's life (survivor-core keeps both in sync).
    if (saving || (myMdPick && entry)) return;
    setSaving(tricode);
    setError(null);
    const res = await upsertSurvivorPick({ fixture_id: fixture.id, picked_team_id: tricode, league_id: league.id });
    setSaving(null);
    if (!res.ok) {
      setError(
        res.error === 'team_already_used'
          ? tx('You already used that team (here or in another Gugur grup).', 'Tim itu udah pernah kamu pakai (di sini atau di grup Gugur lain).')
          : res.error === 'fixture locked'
            ? tx('That match is locked.', 'Laga itu udah terkunci.')
            : tx('Save failed. Try again.', 'Gagal simpan. Coba lagi.')
      );
      return;
    }
    // Refresh authoritative state rather than patching locally — the
    // server may have cleared another pick on this matchday.
    const fresh = await listSurvivor({ competition: league.competition, league_id: league.id });
    if (fresh.ok) { setEntry(fresh.entry); setPicks(fresh.picks); }
  }

  const title = `Gugur — ${league?.name || 'Pick’em'} | gibol.co`;

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO title={title} description="Satu tim per pekan. Salah sekali, gugur." noindex />

      <header style={S.header}>
        <button type="button" onClick={() => navigate(`/grup/${code}`)} aria-label={tx('Back', 'Kembali')} style={S.back}>
          <IconChevronLeft size={20} />
        </button>
        <span style={S.headerTitle}>Gugur · {league?.name || '…'}</span>
        {nextLock != null && (
          <LockBadge secondsLeft={Math.max(0, Math.floor((nextLock - Date.now()) / 1000))} lang={lang} />
        )}
      </header>

      <div className="g4-body" style={S.body}>
        {loading && <p style={S.muted}>{tx('Loading…', 'Memuat…')}</p>}

        {!loading && board && board.enabled === false && (
          <div style={S.calmCard}>
            <div style={S.calmTitle}>{tx('Gugur is off for this grup', 'Gugur belum aktif di grup ini')}</div>
            <p style={S.calmMeta}>{tx('Ask the commissioner to switch it on.', 'Minta komisioner buat menyalakannya.')}</p>
          </div>
        )}

        {!loading && board?.enabled && (
          <div className="g4-split-2col">
            {/* LEFT COLUMN: Rules + My Survivor Status + Matchday Picker */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={S.rules}>
                {tx(
                  'One team per matchday. Never the same team twice. One wrong pick and you are out. A draw counts as out.',
                  'Satu tim per pekan. Tidak boleh tim yang sama dua kali. Salah sekali langsung gugur. Seri terhitung gugur.'
                )}
              </p>

              {!user && (
                <div style={S.calmCard}>
                  <div style={S.calmTitle}>{tx('Playing needs an account', 'Main perlu akun')}</div>
                  <p style={S.calmMeta}>
                    {tx(
                      'Your survival has to follow you across devices.',
                      'Status bertahanmu harus ikut di semua perangkat.'
                    )}
                  </p>
                  <button type="button" style={S.cta} onClick={() => navigate(`/masuk?next=/gugur/${code}`)}>
                    {tx('Log in & play', 'Masuk & main')}
                  </button>
                </div>
              )}

              {user && eliminated && (
                <div style={{ ...S.calmCard, borderColor: 'var(--g4-lose)', borderWidth: 1.5 }}>
                  <div style={S.calmTitle}>
                    {tx(`Eliminated in MW${entry?.eliminated_matchday ?? '–'}`, `Gugur di MW${entry?.eliminated_matchday ?? '–'}`)}
                  </div>
                  <p style={S.calmMeta}>
                    {tx('You are in pantau mode — watch who falls next.', 'Kamu masuk mode pantau — tonton siapa yang gugur berikutnya.')}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                    <a
                      style={{ ...S.cta, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      href={`/api/og-recap?type=g4-gugur&mw=${entry?.eliminated_matchday ?? ''}&grup=${encodeURIComponent(league?.name || '')}&code=${encodeURIComponent(code)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {tx('1:1 Fall Card →', 'Kartu Gugur →')}
                    </a>
                    <button type="button" style={S.cta} onClick={() => setStoryOpen(true)}>
                      <IconStoryCard size={14} /> {tx('Story 1080×1350', 'Tiket Story')}
                    </button>
                  </div>
                </div>
              )}

              {user && !eliminated && myMdPick && (
                <div style={{ ...S.calmCard, borderColor: 'var(--g4-win)', borderWidth: 1.5 }}>
                  <div style={{ ...S.calmTitle, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <ClubShield4a name={myMdPick.picked_team_id || myMdPick.picked_outcome} size={24} />
                    <span>
                      {tx(`MW${currentMatchday}: you picked`, `MW${currentMatchday}: pilihanmu`)} {myMdPick.picked_team_id || myMdPick.picked_outcome}
                    </span>
                  </div>
                  <p style={S.calmMeta}>
                    {tx('Locked at kickoff. Survive and pick again next week.', 'Terkunci saat kickoff. Bertahan, lalu pilih lagi pekan depan.')}
                  </p>
                  {!entry && myMdPick.picked_team_id && (
                    <>
                      <p style={S.calmMeta}>
                        {tx(
                          'You made this pick in another grup. One pick counts for every grup you play Gugur in.',
                          'Pilihan ini kamu buat di grup lain. Satu pilihan berlaku di semua grup tempat kamu main Gugur.'
                        )}
                      </p>
                      <button
                        type="button"
                        style={S.cta}
                        disabled={saving != null}
                        onClick={() => pickTeam({ id: myMdPick.fixture_id }, myMdPick.picked_team_id)}
                      >
                        {tx('Play Gugur in this grup too', 'Ikut Gugur di grup ini juga')}
                      </button>
                      {error && <p style={S.error}>{error}</p>}
                    </>
                  )}
                </div>
              )}

              {user && !eliminated && !myMdPick && mdFixtures.length > 0 && (
                <>
                  <div style={S.sectionRule}>
                    <span style={S.sectionTitle}>{tx(`Pick one — MW${currentMatchday}`, `Pilih satu — MW${currentMatchday}`)}</span>
                    <span style={S.sectionMeta}>{usedTricodes.size} {tx('used', 'terpakai')}</span>
                  </div>
                  {mdFixtures.map((f) => (
                    <div key={f.id} style={S.fixtureRow}>
                      <span style={S.fixtureMeta}>
                        {formatShortDate(f.kickoff_at, lang, { weekday: 'short' }, effectiveTimeZone)}
                      </span>
                      {[
                        { code: f.home_team, name: f.home?.name || f.home_team },
                        { code: f.away_team, name: f.away?.name || f.away_team },
                      ].map((t) => {
                        const used = usedTricodes.has(t.code);
                        return (
                          <button
                            key={t.code}
                            type="button"
                            disabled={used || saving != null}
                            onClick={() => pickTeam(f, t.code)}
                            style={{
                              ...S.teamBtn,
                              opacity: used ? 0.38 : 1,
                              background: saving === t.code ? skin.accent : 'var(--g4-surface)',
                              color: saving === t.code ? '#fff' : 'var(--g4-text)',
                              textDecoration: used ? 'line-through' : 'none',
                            }}
                          >
                            <ClubShield4a name={t.name} code={t.code} size={20} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {t.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  {error && <p style={S.error}>{error}</p>}
                </>
              )}
            </div>

            {/* RIGHT COLUMN: Live Survival Board + Story Ticket CTA */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={S.sectionRule}>
                <span style={S.sectionTitle}>{tx('Still standing', 'Masih bertahan')}</span>
                <span style={S.sectionMeta}>
                  {board.rows.filter((r) => r.status !== 'eliminated').length}/{board.total_count}
                </span>
              </div>
              {board.rows.map((r) => (
                <div key={r.user_id} style={S.boardRow}>
                  <span style={{ ...S.boardDot, background: r.status === 'eliminated' ? 'var(--g4-lose)' : r.status === 'alive' ? 'var(--g4-win)' : 'var(--g4-border)' }} />
                  <span style={{ flex: 1, minWidth: 0, font: '600 13px/1.3 var(--g4-font-ui)' }}>{r.display_name}</span>
                  <span style={S.boardStatus}>
                    {r.status === 'eliminated'
                      ? tx(`out · MW${r.eliminated_matchday ?? '–'}`, `gugur · MW${r.eliminated_matchday ?? '–'}`)
                      : r.status === 'alive'
                        ? tx(`alive · ${r.used_count} used`, `hidup · ${r.used_count} terpakai`)
                        : tx('not started', 'belum mulai')}
                  </span>
                </div>
              ))}
              {board.rows.length > 0 && (
                <button type="button" style={S.cta} onClick={() => setStoryOpen(true)}>
                  <IconStoryCard size={15} /> {tx('Share Survivor Story Ticket (1080×1350)', 'Bagikan Tiket Story Gugur (1080×1350)')}
                </button>
              )}
            </div>
          </div>
        )}

        <StoryTicketModal4a
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          eyebrow={tx('GUGUR SURVIVOR MODE', 'MODE SURVIVOR GUGUR')}
          competitionLabel={league?.name || 'GUGUR'}
          headline={
            eliminated
              ? tx(`Out in MW${entry?.eliminated_matchday ?? '–'}`, `Gugur di MW${entry?.eliminated_matchday ?? '–'}`)
              : tx(
                  `${board?.rows?.filter((r) => r.status !== 'eliminated').length || 0} Still Standing`,
                  `${board?.rows?.filter((r) => r.status !== 'eliminated').length || 0} Masih Bertahan`,
                )
          }
          subheadline={tx('One team a week. Wrong once and you are out.', 'Satu tim per pekan. Salah sekali langsung gugur.')}
          accentHex={skin.accentHex}
          rows={(board?.rows || []).slice(0, 6).map((r, i) => ({
            rank: `#${i + 1}`,
            label: r.display_name,
            meta: r.status === 'eliminated' ? `MW${r.eliminated_matchday ?? '–'}` : 'HIDUP',
            highlight: r.status === 'alive',
          }))}
          inviteCode={code}
          shareUrl={`https://www.gibol.co/g/${encodeURIComponent(code || '')}`}
          lang={lang}
        />

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="grup" grupCode={code} lang={lang} />
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh', background: 'var(--g4-bg)', color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)', maxWidth: 480, margin: '0 auto',
    paddingBottom: 96, boxSizing: 'border-box',
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '14px var(--g4-gutter) 10px',
    borderBottom: 'var(--g4-rule-strong) solid var(--g4-text)',
    margin: '0 var(--g4-gutter)', paddingLeft: 0, paddingRight: 0,
  },
  back: {
    appearance: 'none', background: 'none', border: 'none', cursor: 'pointer',
    font: '800 22px/1 var(--g4-font-display)', color: 'var(--g4-text)', padding: '0 4px',
  },
  headerTitle: { flex: 1, font: '800 15px/1.2 var(--g4-font-display)', letterSpacing: '-0.3px', minWidth: 0 },
  body: { padding: '12px var(--g4-gutter) 0', display: 'flex', flexDirection: 'column', gap: 'var(--g4-gap-card-sm)' },
  rules: { font: '500 12px/1.5 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
  calmCard: {
    background: 'var(--g4-surface)', border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)', padding: '14px 16px',
  },
  calmTitle: { font: '800 17px/1.15 var(--g4-font-display)', letterSpacing: 'var(--g4-track-display)' },
  calmMeta: { font: '500 12px/1.5 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: '5px 0 0' },
  cta: {
    appearance: 'none', border: 'none', width: '100%', marginTop: 10,
    background: 'var(--g4-accent)', color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-cta)', padding: '11px 14px',
    font: '700 13px/1.2 var(--g4-font-ui)', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  sectionRule: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
    borderBottom: '1px solid var(--g4-border)', paddingBottom: 6, marginTop: 4,
  },
  sectionTitle: { font: '800 15px/1.1 var(--g4-font-display)' },
  sectionMeta: { font: '600 10px/1 var(--g4-font-mono)', color: 'var(--g4-text-muted)' },
  fixtureRow: { display: 'flex', alignItems: 'center', gap: 8 },
  fixtureMeta: { width: 38, font: '600 10px/1.2 var(--g4-font-mono)', color: 'var(--g4-text-muted)', flex: 'none' },
  teamBtn: {
    flex: 1, minWidth: 0, appearance: 'none', border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-cta)', padding: '10px 10px',
    font: '700 13px/1.2 var(--g4-font-ui)', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', gap: 7,
  },
  boardRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'var(--g4-surface)', border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card-sm)', padding: '9px 12px',
  },
  boardDot: { width: 8, height: 8, borderRadius: '50%', flex: 'none' },
  boardStatus: { font: '600 10px/1.2 var(--g4-font-ui)', color: 'var(--g4-text-muted)', flex: 'none' },
  error: { font: '500 12px/1.4 var(--g4-font-ui)', color: 'var(--g4-lose)', margin: 0 },
  muted: { font: '500 13px/1.5 var(--g4-font-ui)', color: 'var(--g4-text-muted)', textAlign: 'center', padding: '24px 0' },
};
