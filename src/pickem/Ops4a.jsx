/**
 * /ops — LiveOps 5-Tab Command Center · Floodlight Arena v3.0.0.
 *
 * Responsive 1320px desktop workspace + 1-hand mobile operations console,
 * guarded by `x-admin-token` (held in `sessionStorage` only).
 *
 * Five unified tabs:
 *   1. `Kesehatan & Cron` — upstream provider latency (`espn-nba`, `openf1`,
 *      `jolpica-f1`, `espn-soccer-eng1`, `squiggle-afl`, `api-football`) +
 *      R0-7 per-competition scoring liveness badges.
 *   2. `Skor Bagan` — 2-tap official node winner + series score with
 *      `<ClubShield4a />`, Undo, Preset Seed Loader, and Draw Seed Overrides.
 *   3. `Jadwal & Skor Live` — quick fixture creator + `[LIVE]` interim score
 *      push (`live_update`) alongside `[FT]` final settlement (`result`).
 *   4. `Grup, Pass & Nobar` — waiting-cap grup queue, 1-tap QRIS Pass grant,
 *      `/p/:slug` Partner Nobar publisher (`#FF5238`), and 1-tap
 *      `table_predictions` rescore.
 *   5. `Redaksi & Studio` — live `/content/index.json` editorial counts +
 *      1-click launchers to `/editor` and `admin.kasstudio.id` (`KAS-11`).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  opsGetPlayoff,
  opsPostPlayoff,
  opsEnterFixtures,
  opsGetHealth,
  opsGetEditorialQueue,
  opsSyncLiveScores,
} from './api.js';
import {
  COMPETITIONS,
  COMPETITION_ORDER,
  BRACKET_COMPETITION_ORDER,
} from './competitions.js';
import {
  getTopology,
  resolveNodeTeams,
} from './playoffTopology.js';
import Logo4a from './components/Logo4a.jsx';
import { WebMasthead4a } from './components/TabBar4a.jsx';
import ClubShield4a from './components/ClubShield4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import {
  IconClipboardCheck,
  IconRocketPublish,
  IconCrownChamp,
  IconGiftReward,
} from './components/ArenaBadges4a.jsx';
import { IconChevronLeft, IconCheck, IconShield } from './components/icons4a.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

const TOKEN_KEY = 'gibol:ops:admin-token';

const TABS = [
  { key: 'health', id: 'Kesehatan & Cron', en: 'Health & Cron' },
  { key: 'bracket', id: 'Skor Bagan', en: 'Bracket Score' },
  { key: 'fixtures', id: 'Jadwal & Skor Live', en: 'Fixtures & Live' },
  { key: 'pass', id: 'Grup, Pass & Nobar', en: 'Grup, Pass & Partner' },
  { key: 'studio', id: 'Redaksi & Studio', en: 'Editorial & Studio' },
];

export default function Ops4a() {
  const navigate = useNavigate();
  const { lang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [adminToken, setAdminToken] = useState(() => {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  });
  const [tokenInput, setTokenInput] = useState('');
  const [compKey, setCompKey] = useState(BRACKET_COMPETITION_ORDER[0] || 'M8-KO-2027');
  const [tab, setTab] = useState('health');

  const [data, setData] = useState(null);
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [editorial, setEditorial] = useState({ items: [], loaded: false });

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  // Pass grant state
  const [grantCode, setGrantCode] = useState('');
  const [grantProduct, setGrantProduct] = useState('season_pass');

  // Partner / Watch-Party Sponsor Pool (/p/:slug) state
  const [spCode, setSpCode] = useState('');
  const [spSlug, setSpSlug] = useState('');
  const [spBrand, setSpBrand] = useState('');
  const [spTagline, setSpTagline] = useState('');
  const [spPrize, setSpPrize] = useState('');
  const [spAccent, setSpAccent] = useState('#FF5238');

  // Seed override editor state
  const [editTeamCode, setEditTeamCode] = useState('');
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamSeed, setEditTeamSeed] = useState('');

  // Quick fixture creator state
  const [fxHome, setFxHome] = useState('');
  const [fxAway, setFxAway] = useState('');
  const [fxStage, setFxStage] = useState('QF');
  const [fxMatchday, setFxMatchday] = useState('1');
  const [fxKickoff, setFxKickoff] = useState('');

  const loadOps = useCallback(async (tok = adminToken, comp = compKey) => {
    if (!tok) return;
    setLoading(true);
    setErr(null);
    const res = await opsGetPlayoff({ competition: comp, adminToken: tok });
    setLoading(false);
    if (!res?.ok) {
      setErr(res?.error || 'Unauthorized');
      if (/unauth|401/i.test(String(res?.error || ''))) {
        try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
        setAdminToken('');
      }
      return;
    }
    setData(res);
  }, [adminToken, compKey]);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    const res = await opsGetHealth();
    setHealthLoading(false);
    setHealth(res);
  }, []);

  const loadEditorial = useCallback(async () => {
    const res = await opsGetEditorialQueue();
    setEditorial({ items: res?.items || [], loaded: true });
  }, []);

  useEffect(() => {
    if (adminToken) {
      loadOps(adminToken, compKey);
    }
  }, [adminToken, compKey, loadOps]);

  useEffect(() => {
    if (adminToken) {
      loadHealth();
      loadEditorial();
    }
  }, [adminToken, loadHealth, loadEditorial]);

  const submitToken = (e) => {
    e.preventDefault();
    const clean = tokenInput.trim();
    if (!clean) return;
    try { sessionStorage.setItem(TOKEN_KEY, clean); } catch {}
    setAdminToken(clean);
    setTokenInput('');
  };

  const topology = useMemo(
    () => getTopology(compKey, data?.official?.teamOverrides),
    [compKey, data?.official?.teamOverrides]
  );

  const officialState = useMemo(() => ({
    groups: { ...(topology?.groups || {}), ...(data?.official?.groups || {}) },
    nodes: { ...(data?.official?.nodes || {}) },
  }), [topology, data?.official]);

  const editorialStats = useMemo(() => {
    const items = editorial.items || [];
    let published = 0;
    let pending = 0;
    const byType = {};
    for (const a of items) {
      const t = a.type || 'article';
      byType[t] = (byType[t] || 0) + 1;
      if (a.published || a.status === 'published' || a.approved_at) published += 1;
      else pending += 1;
    }
    return { total: items.length, published, pending, byType, recent: items.slice(0, 6) };
  }, [editorial.items]);

  const waitingGrups = useMemo(
    () => (data?.recent_grups || []).filter((g) => (g.waiting_count || 0) > 0),
    [data?.recent_grups]
  );

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 3400);
  };

  const handleSaveNodeResult = async (nodeId, winner, detail = null) => {
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'save-topology',
      competition: compKey,
      season: COMPETITIONS[compKey]?.season || '2027',
      node_id: nodeId,
      winner,
      detail,
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx(`Saved & rescored ${res.bracketsScored ?? 0} brackets`, `Tersimpan & ${res.bracketsScored ?? 0} bagan dihitung ulang`));
    loadOps();
  };

  const handleClearNodeResult = async (nodeId) => {
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'save-topology',
      competition: compKey,
      clear_node: nodeId,
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx('Result cleared & rescored', 'Hasil dihapus & bagan dihitung ulang'));
    loadOps();
  };

  const handleSaveSeedOverride = async (e) => {
    e.preventDefault();
    if (!editTeamCode || !editTeamName.trim()) return;
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'save-topology',
      competition: compKey,
      team_overrides: {
        [editTeamCode]: {
          code: editTeamCode,
          name: editTeamName.trim(),
          seed: editTeamSeed.trim(),
        },
      },
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx(`Updated ${editTeamCode}`, `Unggulan ${editTeamCode} diperbarui`));
    loadOps();
  };

  const handleLoadPresetSeeds = async () => {
    if (busy || !data?.preset) return;
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'load-preset-seeds',
      competition: compKey,
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(
      tx(
        `Loaded ${res.seed_order?.length || 0} seeds & ${res.fixtures_seeded ?? 0} opening matches!`,
        `${res.seed_order?.length || 0} unggulan & ${res.fixtures_seeded ?? 0} laga pembuka dimuat!`
      )
    );
    loadOps();
  };

  const handleAddFixture = async (e) => {
    e.preventDefault();
    if (!fxHome.trim() || !fxAway.trim() || !fxKickoff) return;
    setBusy(true);
    setErr(null);
    const res = await opsEnterFixtures({
      adminToken,
      fixtures: [{
        league: compKey,
        season: COMPETITIONS[compKey]?.season || '2027',
        stage: fxStage.trim() || 'QF',
        matchday: Number(fxMatchday) || 1,
        home_team: fxHome.trim().toUpperCase(),
        away_team: fxAway.trim().toUpperCase(),
        kickoff_at: new Date(fxKickoff).toISOString(),
      }],
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    setFxHome('');
    setFxAway('');
    flash(tx('Fixture added!', 'Jadwal laga ditambahkan!'));
    loadOps();
  };

  const handleLiveFixtureUpdate = async (fixtureId, hScore, aScore) => {
    setBusy(true);
    setErr(null);
    const res = await opsEnterFixtures({
      adminToken,
      live_update: {
        fixture_id: fixtureId,
        home_score: Number(hScore),
        away_score: Number(aScore),
        status: 'live',
      },
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx('Live score pushed to scoreboard!', 'Skor LIVE berhasil dikirim ke papan skor!'));
    loadOps();
  };

  const handleScoreFixture = async (fixtureId, hScore, aScore) => {
    setBusy(true);
    setErr(null);
    const res = await opsEnterFixtures({
      adminToken,
      result: {
        fixture_id: fixtureId,
        home_score: Number(hScore),
        away_score: Number(aScore),
      },
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx('Match finalized & scored!', 'Laga selesai & poin dihitung!'));
    loadOps();
  };

  const handleGrantByCode = async (e) => {
    e.preventDefault();
    if (!grantCode.trim()) return;
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'grant-by-code',
      invite_code: grantCode.trim(),
      product: grantProduct,
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Grant failed'); return; }
    setGrantCode('');
    flash(tx(`Upgraded grup ${res.grup} (${res.invite_code})!`, `Grup ${res.grup} (${res.invite_code}) resmi aktif!`));
    loadOps();
  };

  const handleSetSponsor = async (e) => {
    e.preventDefault();
    if (!spCode.trim() || !spSlug.trim() || !spBrand.trim()) return;
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'set-sponsor',
      invite_code: spCode.trim(),
      slug: spSlug.trim(),
      brand_name: spBrand.trim(),
      tagline: spTagline.trim(),
      prize_summary: spPrize.trim(),
      accent_color: spAccent.trim(),
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(tx(`Partner grup live at /p/${res.sponsor?.slug}`, `Grup Partner aktif di /p/${res.sponsor?.slug}`));
    loadOps();
  };

  const handleRescoreTables = async () => {
    setBusy(true);
    setErr(null);
    const res = await opsPostPlayoff({
      adminToken,
      sub_action: 'rescore-table-predictions',
    });
    setBusy(false);
    if (!res?.ok) { setErr(res?.error || 'Failed'); return; }
    flash(
      tx(
        `Rescored ${res.rescored_count ?? 0} standings predictions!`,
        `${res.rescored_count ?? 0} prediksi klasemen berhasil dihitung ulang!`
      )
    );
    loadOps();
  };

  const handleForceLiveSync = async () => {
    setBusy(true);
    setErr(null);
    const res = await opsSyncLiveScores({ adminToken });
    setBusy(false);
    if (!res?.ok) {
      setErr(res?.error || 'Live sync failed');
      return;
    }
    const totals = (res.results || []).reduce(
      (acc, r) => ({
        live: acc.live + (r.updatedLive || 0),
        fin: acc.fin + (r.finalized || 0),
      }),
      { live: 0, fin: 0 }
    );
    flash(
      tx(
        `Live sync done: ${totals.live} live updated, ${totals.fin} finalized & scored.`,
        `Sinkronisasi selesai: ${totals.live} skor live diperbarui, ${totals.fin} laga diselesaikan & dihitung poinnya.`
      )
    );
    loadHealth();
    loadOps();
  };

  const providerEntries = Object.entries(health?.providers || {});
  const livenessEntries = Object.entries(health?.scoring?.competitions || {});

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO title="LiveOps Command Center · gibol.co" description="Konsol operasi LiveOps Gibol." noindex />
      <WebMasthead4a />

      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={S.backBtn}
            aria-label={tx('Back', 'Kembali')}
          >
            <IconChevronLeft size={20} />
          </button>
          <Logo4a size={12} />
          <div style={{ minWidth: 0 }}>
            <div style={S.headerEyebrow}>KAS-11 · FLOODLIGHT LIVEOPS</div>
            <h1 style={S.title}>{tx('LiveOps Command Center', 'Konsol Operasi LiveOps')}</h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/editor" style={S.ghostLinkBtn}>
            <IconClipboardCheck size={13} />
            <span>{tx('Editorial /editor', 'Antrean /editor')}</span>
          </Link>
          {adminToken && (
            <button
              type="button"
              onClick={() => {
                try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
                setAdminToken('');
                setData(null);
              }}
              style={S.lockBtn}
            >
              {tx('Lock Session', 'Kunci Sesi')}
            </button>
          )}
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        {!adminToken ? (
          <form onSubmit={submitToken} style={{ ...S.card, maxWidth: 520, margin: '28px auto', width: '100%' }}>
            <div style={S.eyebrow}>ADMIN TOKEN · SESSION ONLY</div>
            <h2 style={{ font: '700 20px/1.2 var(--g4-font-display)', margin: 0 }}>
              {tx('Unlock Gibol LiveOps', 'Buka Konsol LiveOps Gibol')}
            </h2>
            <p style={S.hint}>
              {tx(
                'Enter PICKEM_ADMIN_TOKEN to manage feed health, official bracket nodes, live score pushes, QRIS pass activations, and editorial queues.',
                'Masukkan PICKEM_ADMIN_TOKEN untuk memantau kesehatan data, skor bagan resmi, skor live pertandingan, aktivasi pass QRIS, dan antrean redaksi.'
              )}
            </p>
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="x-admin-token…"
              style={S.input}
              autoFocus
            />
            {err && <p style={S.err}>{err}</p>}
            <button type="submit" style={S.primaryBtn}>
              {tx('Unlock Ops Console →', 'Buka Konsol Ops →')}
            </button>
          </form>
        ) : (
          <>
            {/* KPI overview strip */}
            <div className="g4-ops-kpi-row">
              <div style={S.kpiCard}>
                <span style={S.kpiLabel}>{tx('UPSTREAM FEEDS', 'SUMBER DATA')}</span>
                <strong className="g4-tabular" style={{ ...S.kpiValue, color: health?.ok ? 'var(--g4-win)' : 'var(--g4-gold)' }}>
                  {providerEntries.length
                    ? `${providerEntries.filter(([, p]) => p?.ok).length}/${providerEntries.length} OK`
                    : (healthLoading ? '…' : '—')}
                </strong>
                <span style={S.kpiSub}>
                  {health?.checkedAt
                    ? new Date(health.checkedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                    : tx('Probing feeds', 'Memeriksa feed')}
                </span>
              </div>

              <div style={S.kpiCard}>
                <span style={S.kpiLabel}>{tx('BRACKETS (COMP)', 'BAGAN KOMPETISI')}</span>
                <strong className="g4-tabular" style={S.kpiValue}>
                  {data?.stats?.total_brackets ?? 0}
                </strong>
                <span style={S.kpiSub}>
                  {data?.stats?.locked_brackets ?? 0} {tx('locked', 'terkunci')} · {(data?.fixtures || []).length} {tx('matches', 'laga')}
                </span>
              </div>

              <div style={S.kpiCard}>
                <span style={S.kpiLabel}>{tx('WAITING / PASS', 'ANTRIAN GRUP')}</span>
                <strong
                  className="g4-tabular"
                  style={{
                    ...S.kpiValue,
                    color: (data?.stats?.waiting_members_total || 0) > 0 ? 'var(--g4-gold)' : 'var(--g4-text)',
                  }}
                >
                  {data?.stats?.waiting_members_total ?? 0}
                </strong>
                <span style={S.kpiSub}>
                  {(data?.pending_orders || []).length} {tx('pending orders', 'pesanan menunggu')} · {data?.stats?.table_predictions_count ?? 0} {tx('tables', 'klasemen')}
                </span>
              </div>

              <div style={S.kpiCard}>
                <span style={S.kpiLabel}>{tx('EDITORIAL QUEUE', 'ANTREAN REDAKSI')}</span>
                <strong className="g4-tabular" style={S.kpiValue}>
                  {editorialStats.total}
                </strong>
                <span style={S.kpiSub}>
                  {editorialStats.published} {tx('live', 'terbit')} · {editorialStats.pending} {tx('in index', 'di indeks')}
                </span>
              </div>
            </div>

            {/* Full COMPETITION_ORDER selector */}
            <div style={S.compBarWrap}>
              <div style={S.eyebrow}>
                {tx('ACTIVE COMPETITION SCOPE (ALL PLAYOFFS & RUN-IN TOURNAMENTS)', 'CAKUPAN KOMPETISI AKTIF (SEMUA PLAYOFF & PEKAN PENENTUAN)')}
              </div>
              <div style={S.compStrip}>
                {COMPETITION_ORDER.map((k) => {
                  const c = COMPETITIONS[k];
                  if (!c) return null;
                  const on = k === compKey;
                  const hasTopo = Boolean(c.topologyKey);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setCompKey(k)}
                      style={{
                        ...S.compPill,
                        ...(on ? S.compPillOn : null),
                      }}
                    >
                      <span>{lang === 'id' ? c.labelI18n?.id || c.label : c.labelI18n?.en || c.label}</span>
                      <span style={{ opacity: 0.65, fontSize: 9.5, marginLeft: 4 }}>
                        {hasTopo ? 'KO' : 'MD'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5-Tab bar */}
            <div style={S.tabs} role="tablist">
              {TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.key)}
                    style={{ ...S.tabBtn, ...(active ? S.tabBtnOn : null) }}
                  >
                    {lang === 'id' ? t.id : t.en}
                  </button>
                );
              })}
            </div>

            {msg && (
              <div style={S.toast}>
                <IconCheck size={15} /> <span>{msg}</span>
              </div>
            )}
            {err && <p style={S.err}>{err}</p>}
            {loading && <p style={S.hint}>{tx('Syncing competition state…', 'Menyelaraskan data kompetisi…')}</p>}

            {/* ── TAB 1: HEALTH & CRON LIVENESS ────────────────────────────── */}
            {tab === 'health' && (
              <div className="g4-ops-grid">
                <div style={S.card}>
                  <div style={S.rowBetween}>
                    <div>
                      <div style={S.eyebrow}>{tx('UPSTREAM DATA PROVIDERS', 'PENYEDIA DATA UPSTREAM')}</div>
                      <div style={S.cardTitle}>{tx('Live Feed Latency & Status', 'Latensi & Status Feed Langsung')}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleForceLiveSync}
                        style={S.primaryBtn}
                      >
                        {busy ? tx('Syncing…', 'Menyinkronkan…') : tx('Sync Live Scores & Settle', 'Sinkronkan Skor Live & Poin')}
                      </button>
                      <button
                        type="button"
                        disabled={healthLoading}
                        onClick={loadHealth}
                        style={S.secondaryBtn}
                      >
                        {healthLoading ? tx('Checking…', 'Memeriksa…') : tx('Refresh Probe', 'Periksa Ulang')}
                      </button>
                    </div>
                  </div>

                  {providerEntries.length === 0 ? (
                    <p style={S.hint}>
                      {healthLoading
                        ? tx('Pinging upstream APIs…', 'Menghubungi API sumber data…')
                        : tx('Health probe unavailable in offline preview; active on Vercel runtime.', 'Probe kesehatan aktif penuh di server produksi Vercel.')}
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                      {providerEntries.map(([name, info]) => {
                        const ok = Boolean(info?.ok);
                        return (
                          <div key={name} style={S.probeBox}>
                            <div style={S.rowBetween}>
                              <strong style={{ font: '700 12.5px/1.2 var(--g4-font-mono)', color: 'var(--g4-text)' }}>
                                {name}
                              </strong>
                              <span style={ok ? S.badgeOk : S.badgeRed}>
                                {ok ? 'OK' : 'ISSUE'}
                              </span>
                            </div>
                            <div className="g4-tabular" style={{ font: '600 11.5px/1.3 var(--g4-font-mono)', color: 'var(--g4-text-muted)' }}>
                              HTTP {info?.status ?? 0} · {info?.ms ?? 0} ms
                            </div>
                            {(info?.detail || info?.error) && (
                              <div style={{ fontSize: 11, color: 'var(--g4-accent)' }}>
                                {info.detail || info.error}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div style={S.card}>
                  <div style={S.eyebrow}>{tx('R0-7 SCORING CRON LIVENESS', 'KESEHATAN CRON PENILAIAN SKOR (R0-7)')}</div>
                  <div style={S.cardTitle}>
                    {tx('Per-Competition Settlement Watchdog', 'Pemantau Penyelesaian Laga per Kompetisi')}
                  </div>
                  <p style={S.hint}>
                    {tx(
                      'Flags any competition with past-kickoff fixtures still unscored inside the 14-day active window.',
                      'Menandai kompetisi yang memiliki laga lewat jadwal kickoff tetapi belum dinilai dalam jendela 14 hari.'
                    )}
                  </p>

                  {livenessEntries.length === 0 ? (
                    <p style={S.hint}>
                      {health?.scoring?.skipped || health?.scoring?.error || tx('No competition liveness rows yet.', 'Belum ada baris liveness kompetisi.')}
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {livenessEntries.map(([leagueKey, st]) => {
                        const badgeStyle =
                          st.state === 'red' ? S.badgeRed
                          : st.state === 'amber' ? S.badgeAmber
                          : st.state === 'pending' ? S.badgeNeutral
                          : S.badgeOk;
                        return (
                          <div key={leagueKey} style={S.livenessRow}>
                            <div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (COMPETITIONS[leagueKey]) {
                                    setCompKey(leagueKey);
                                    setTab('fixtures');
                                  }
                                }}
                                style={S.linkCodeBtn}
                              >
                                {leagueKey}
                              </button>
                              <div style={{ fontSize: 11, color: 'var(--g4-text-muted)' }}>
                                {st.staleFixtures || 0} {tx('stale', 'tertunda')}
                                {st.daysSinceLastScoredFixture != null
                                  ? ` · ${st.daysSinceLastScoredFixture}d ${tx('since last FT', 'sejak FT terakhir')}`
                                  : ''}
                              </div>
                            </div>
                            <span style={badgeStyle}>{String(st.state || 'ok').toUpperCase()}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB 2: BRACKET SCORING & SEEDS ───────────────────────────── */}
            {tab === 'bracket' && (
              <div className="g4-ops-grid">
                <div style={S.stack}>
                  <div style={S.statBanner}>
                    <span>{COMPETITIONS[compKey]?.labelLong || compKey}</span>
                    <span className="g4-tabular">
                      {data?.stats?.total_brackets ?? 0} {tx('brackets', 'bagan')} ({data?.stats?.locked_brackets ?? 0} {tx('locked', 'terkunci')})
                    </span>
                  </div>

                  {!topology ? (
                    <div style={S.card}>
                      <div style={S.eyebrow}>{tx('MATCHDAY FORMAT', 'FORMAT PEKAN LAGA')}</div>
                      <p style={S.hint}>
                        {tx(
                          'This tournament uses matchday fixtures rather than a knockout tree. Switch to Fixtures & Live to push live scores or settle FT results.',
                          'Turnamen ini memakai format pekan pertandingan (tanpa pohon bagan). Buka tab Jadwal & Skor Live untuk kirim skor LIVE atau hasil akhir FT.'
                        )}
                      </p>
                      <button type="button" onClick={() => setTab('fixtures')} style={S.secondaryBtn}>
                        {tx('Open Fixtures & Live →', 'Buka Jadwal & Skor Live →')}
                      </button>
                    </div>
                  ) : (
                    topology.nodes.map((node) => {
                      const [a, b] = resolveNodeTeams(topology, officialState, node.id);
                      const cur = data?.official?.nodes?.[node.id] || null;
                      return (
                        <div key={node.id} style={S.card}>
                          <div style={S.rowBetween}>
                            <span style={S.eyebrow}>{lang === 'id' ? node.roundLabel.id : node.roundLabel.en}</span>
                            {cur?.winner && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleClearNodeResult(node.id)}
                                style={S.clearLink}
                              >
                                {tx('Undo Result', 'Batalkan Hasil')}
                              </button>
                            )}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                            {[a, b].map((code, idx) => {
                              const team = code ? topology.teams[code] : null;
                              const isWin = !!code && cur?.winner === code;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={!code || busy}
                                  onClick={() => code && handleSaveNodeResult(node.id, code, cur?.winner === code ? cur.detail : null)}
                                  style={{
                                    ...S.teamBtn,
                                    ...(isWin ? S.teamBtnWin : null),
                                    opacity: code ? 1 : 0.45,
                                  }}
                                >
                                  {code ? (
                                    <ClubShield4a name={team?.name || code} code={code} size={24} />
                                  ) : null}
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {team ? `${team.code} · ${team.name}` : 'TBD'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          {cur?.winner && Array.isArray(node.detailOptions) && node.detailOptions.length > 0 && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
                              {node.detailOptions.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleSaveNodeResult(node.id, cur.winner, opt)}
                                  style={{
                                    ...S.detailBtn,
                                    ...(cur.detail === opt ? S.detailBtnOn : null),
                                  }}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={S.stack}>
                  {data?.preset && (
                    <div style={S.card}>
                      <div style={S.eyebrow}>{tx('1-TAP OFFICIAL PRESET SEED LOADER', 'PEMUAT PAKET UNGGULAN & JADWAL RESMI · 1 TAP')}</div>
                      <p style={S.hint}>
                        {lang === 'id' ? data.preset.label?.id : data.preset.label?.en}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(data.preset.seedOrder || []).map((code, idx) => (
                          <span key={code} style={S.seedChip}>
                            <ClubShield4a name={data.preset.teams?.[code]?.name || code} code={code} size={18} />
                            <span>#{idx + 1} {code}</span>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLoadPresetSeeds}
                        style={S.primaryBtn}
                      >
                        {tx('Load Official Seeds & Opening Matches →', 'Muat Unggulan & Laga Pembuka →')}
                      </button>
                    </div>
                  )}

                  {topology && (
                    <form onSubmit={handleSaveSeedOverride} style={S.card}>
                      <div style={S.eyebrow}>{tx('UPDATE DRAW SEED / TEAM NAME', 'UBAH TIM UNGGULAN BAGAN')}</div>
                      <div style={S.cardTitle}>{tx('Draw Slot Override', 'Koreksi Slot Undian Resmi')}</div>
                      <select
                        value={editTeamCode}
                        onChange={(e) => {
                          const c = e.target.value;
                          setEditTeamCode(c);
                          setEditTeamName(topology.teams[c]?.name || '');
                          setEditTeamSeed(topology.teams[c]?.seed || '');
                        }}
                        style={S.input}
                      >
                        <option value="">{tx('Select slot code…', 'Pilih kode tim…')}</option>
                        {Object.values(topology.teams).map((tm) => (
                          <option key={tm.code} value={tm.code}>
                            {tm.code} — {tm.name} ({tm.seed || 'seed'})
                          </option>
                        ))}
                      </select>
                      {editTeamCode && (
                        <>
                          <input
                            value={editTeamName}
                            onChange={(e) => setEditTeamName(e.target.value)}
                            placeholder={tx('Official team/player name', 'Nama tim / atlet resmi')}
                            style={S.input}
                          />
                          <input
                            value={editTeamSeed}
                            onChange={(e) => setEditTeamSeed(e.target.value)}
                            placeholder={tx('Seed label (e.g. ID #1)', 'Label unggulan (mis. ID #1)')}
                            style={S.input}
                          />
                          <button type="submit" disabled={busy} style={S.primaryBtn}>
                            {tx('Save Draw Update', 'Simpan Tim Unggulan')}
                          </button>
                        </>
                      )}
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB 3: FIXTURES & LIVE SCORE PUSH ────────────────────────── */}
            {tab === 'fixtures' && (
              <div className="g4-ops-grid">
                <div style={S.card}>
                  <div style={S.rowBetween}>
                    <div>
                      <div style={S.eyebrow}>{tx('COMPETITION FIXTURES', 'DAFTAR LAGA KOMPETISI INI')}</div>
                      <div style={S.cardTitle}>
                        {COMPETITIONS[compKey]?.labelLong || compKey} ({(data?.fixtures || []).length})
                      </div>
                    </div>
                  </div>
                  <p style={S.hint}>
                    {tx(
                      'Tap LIVE to broadcast interim scores without settling points, or FT to finalize and score every prediction & grup.',
                      'Ketuk LIVE untuk menampilkan skor sementara di papan skor tanpa mengunci poin, atau FT untuk menyelesaikan laga & menghitung semua poin grup.'
                    )}
                  </p>

                  {(data?.fixtures || []).length === 0 ? (
                    <p style={S.hint}>{tx('No fixtures scheduled for this competition yet.', 'Belum ada jadwal laga di kompetisi ini.')}</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {data.fixtures.map((fx) => (
                        <FixtureScoreRow
                          key={fx.id}
                          fx={fx}
                          busy={busy}
                          onLive={handleLiveFixtureUpdate}
                          onScore={handleScoreFixture}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddFixture} style={S.card}>
                  <div style={S.eyebrow}>{tx('QUICK FIXTURE CREATOR', 'TAMBAH JADWAL LAGA CEPAT')}</div>
                  <div style={S.cardTitle}>{tx('Schedule Match in Competition', 'Jadwalkan Laga Baru')}</div>
                  <p style={S.hint}>
                    {tx(
                      'Deterministic UUID prevents duplicates when re-submitting the same teams and date.',
                      'ID deterministik mencegah duplikasi saat tim dan tanggal yang sama dikirim ulang.'
                    )}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      value={fxHome}
                      onChange={(e) => setFxHome(e.target.value)}
                      placeholder="HOME (e.g. PSB)"
                      maxLength={6}
                      style={S.input}
                    />
                    <input
                      value={fxAway}
                      onChange={(e) => setFxAway(e.target.value)}
                      placeholder="AWAY (e.g. PSJ)"
                      maxLength={6}
                      style={S.input}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
                    <input
                      value={fxStage}
                      onChange={(e) => setFxStage(e.target.value)}
                      placeholder="Stage (QF/SF/final/regular)"
                      style={S.input}
                    />
                    <input
                      type="number"
                      min="1"
                      value={fxMatchday}
                      onChange={(e) => setFxMatchday(e.target.value)}
                      placeholder="Round #"
                      style={S.input}
                    />
                  </div>
                  <input
                    type="datetime-local"
                    value={fxKickoff}
                    onChange={(e) => setFxKickoff(e.target.value)}
                    style={S.input}
                  />
                  <button type="submit" disabled={busy} style={S.primaryBtn}>
                    {tx('Add Match Fixture →', 'Tambah Jadwal Laga →')}
                  </button>
                </form>
              </div>
            )}

            {/* ── TAB 4: GRUPS, PASS, NOBAR & TABLE RESCORE ────────────────── */}
            {tab === 'pass' && (
              <div className="g4-ops-grid">
                <div style={S.stack}>
                  {((data?.pending_orders || []).length > 0 || waitingGrups.length > 0) && (
                    <div style={S.card}>
                      <div style={S.eyebrow}>{tx('ACTION QUEUE · WAITING CAP / ORDERS', 'ANTREAN AKTIVASI · ANGGOTA MENUNGGU')}</div>
                      <div style={S.cardTitle}>{tx('Tap Any Grup to Pre-Fill Activation', 'Ketuk Grup untuk Isi Kode Otomatis')}</div>
                      {waitingGrups.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => { setGrantCode(g.invite_code); setSpCode(g.invite_code); }}
                          style={S.grupQuickRow}
                        >
                          <div>
                            <div style={{ fontWeight: 700 }}>{g.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--g4-text-muted)' }}>
                              {g.invite_code} · {g.competition}
                            </div>
                          </div>
                          <span style={S.badgeAmber}>
                            +{g.waiting_count} {tx('waiting', 'menunggu')}
                          </span>
                        </button>
                      ))}
                      {(data?.pending_orders || []).map((ord, idx) => (
                        <div key={ord.id || idx} style={S.livenessRow}>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>
                            {ord.product || 'pass'} · {ord.invite_code || ord.order_id || 'order'}
                          </span>
                          <span style={S.badgeAmber}>PENDING</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleGrantByCode} style={S.card}>
                    <div style={S.eyebrow}>{tx('1-TAP MANUAL QRIS PASS ACTIVATION', 'AKTIVASI PASS QRIS MANUAL · 1 TAP')}</div>
                    <div style={S.cardTitle}>
                      <IconCrownChamp size={16} />{' '}
                      <span>{tx('Unlock Grup Cap & Approve Waiting Members', 'Buka Kuota Grup & Setujui Anggota')}</span>
                    </div>
                    <p style={S.hint}>
                      {tx(
                        'Enter the grup invite code (case-sensitive). Grants commissioner entitlement, upgrades grup tier, and approves every waiting member.',
                        'Masukkan kode undangan grup (sesuai huruf besar/kecil). Langsung mengaktifkan pass komisioner, menaikkan kuota grup, dan menyetujui semua anggota yang menunggu.'
                      )}
                    </p>
                    <input
                      value={grantCode}
                      onChange={(e) => setGrantCode(e.target.value)}
                      placeholder={tx('Invite code, e.g. FgdGibol', 'Kode grup, mis. FgdGibol')}
                      style={S.input}
                    />
                    <select value={grantProduct} onChange={(e) => setGrantProduct(e.target.value)} style={S.input}>
                      <option value="season_pass">Playoff Pass (Rp79.000 · turnamen ini)</option>
                      <option value="lifetime">Pass Selamanya (Rp249.000 · semua turnamen)</option>
                    </select>
                    <button type="submit" disabled={busy || !grantCode.trim()} style={S.primaryBtn}>
                      {tx('Activate Pass & Approve Members →', 'Aktifkan Pass & Setujui Anggota →')}
                    </button>
                  </form>

                  <div style={S.card}>
                    <div style={S.eyebrow}>{tx('SEASON STANDINGS PREDICTOR ENGINE', 'MESIN PREDIKSI KLASEMEN MUSIM')}</div>
                    <div style={S.cardTitle}>{tx('1-Tap Rescore All Table Predictions', 'Hitung Ulang Semua Prediksi Klasemen')}</div>
                    <p style={S.hint}>
                      {tx(
                        `Re-evaluates ${data?.stats?.table_predictions_count ?? 0} saved club/constructor standings tables against the latest official reference order.`,
                        `Menghitung ulang ${data?.stats?.table_predictions_count ?? 0} susunan klasemen tersimpan terhadap urutan klasemen resmi terbaru.`
                      )}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRescoreTables}
                      style={S.secondaryBtn}
                    >
                      {tx('Rescore All Standings Tables →', 'Hitung Ulang Semua Klasemen →')}
                    </button>
                  </div>
                </div>

                <div style={S.stack}>
                  <form onSubmit={handleSetSponsor} style={S.card}>
                    <div style={S.eyebrow}>{tx('VERIFIED PARTNER / WATCH-PARTY (/p/:slug)', 'GRUP PARTNER / NOBAR RESMI (/p/:slug)')}</div>
                    <div style={S.cardTitle}>
                      <IconGiftReward size={16} />{' '}
                      <span>{tx('Publish Branded Watch-Party Hub', 'Publikasikan Halaman Grup Partner / Nobar')}</span>
                    </div>
                    <p style={S.hint}>
                      {tx(
                        'Attaches a verified partner banner + non-cash merch/voucher appreciation note and publishes at gibol.co/p/:slug.',
                        'Memasang banner partner resmi + info apresiasi merch/voucher non-tunai dan mempublikasikannya di gibol.co/p/:slug.'
                      )}
                    </p>
                    <input value={spCode} onChange={(e) => setSpCode(e.target.value)} placeholder={tx('Grup invite code', 'Kode grup, mis. FgdGibol')} style={S.input} />
                    <input value={spSlug} onChange={(e) => setSpSlug(e.target.value)} placeholder={tx('URL slug, e.g. nobar-m8-jkt', 'Slug URL, mis. nobar-m8-jkt')} style={S.input} />
                    <input value={spBrand} onChange={(e) => setSpBrand(e.target.value)} placeholder={tx('Partner / Brand name', 'Nama Partner / Komunitas')} style={S.input} />
                    <input value={spTagline} onChange={(e) => setSpTagline(e.target.value)} placeholder={tx('Short tagline (optional)', 'Tagline singkat (opsional)')} style={S.input} />
                    <input value={spPrize} onChange={(e) => setSpPrize(e.target.value)} placeholder={tx('Merch / voucher note (optional)', 'Info merch / voucher (opsional)')} style={S.input} />
                    <input value={spAccent} onChange={(e) => setSpAccent(e.target.value)} placeholder="#FF5238" style={S.input} />
                    <button type="submit" disabled={busy || !spCode.trim() || !spSlug.trim() || !spBrand.trim()} style={S.primaryBtn}>
                      {tx('Publish Partner Grup →', 'Publikasikan Grup Partner →')}
                    </button>
                  </form>

                  {(data?.recent_grups || []).length > 0 && (
                    <div style={S.card}>
                      <div style={S.eyebrow}>{tx('RECENT GRUPS (TAP TO FILL CODE)', 'GRUP TERBARU (KETUK KODE)')}</div>
                      {data.recent_grups.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => { setGrantCode(g.invite_code); setSpCode(g.invite_code); }}
                          style={S.grupQuickRow}
                        >
                          <span style={{ fontWeight: 700 }}>{g.name}</span>
                          <span style={{ color: 'var(--g4-text-muted)', fontSize: 11 }}>
                            {g.invite_code} · {g.competition} · {g.tier || 'free'}
                            {g.waiting_count > 0 ? ` (+${g.waiting_count})` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB 5: EDITORIAL & KAS STUDIO CRM ────────────────────────── */}
            {tab === 'studio' && (
              <div className="g4-ops-grid">
                <div style={S.card}>
                  <div style={S.rowBetween}>
                    <div>
                      <div style={S.eyebrow}>{tx('KABAR EDITORIAL PIPELINE', 'ANTREAN ARTIKEL KABAR')}</div>
                      <div style={S.cardTitle}>{tx('Content Index & Review Desk', 'Indeks Artikel & Meja Editor')}</div>
                    </div>
                    <Link to="/editor" style={S.primaryLinkBtn}>
                      <IconRocketPublish size={14} />
                      <span>{tx('Open /editor →', 'Buka /editor →')}</span>
                    </Link>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                    <div style={S.probeBox}>
                      <span style={S.kpiLabel}>{tx('TOTAL INDEXED', 'TOTAL ARTIKEL')}</span>
                      <strong className="g4-tabular" style={{ font: '700 20px/1.1 var(--g4-font-display)' }}>
                        {editorialStats.total}
                      </strong>
                    </div>
                    <div style={S.probeBox}>
                      <span style={S.kpiLabel}>{tx('PUBLISHED', 'TERBIT')}</span>
                      <strong className="g4-tabular" style={{ font: '700 20px/1.1 var(--g4-font-display)', color: 'var(--g4-win)' }}>
                        {editorialStats.published}
                      </strong>
                    </div>
                    <div style={S.probeBox}>
                      <span style={S.kpiLabel}>{tx('IN QUEUE', 'MENUNGGU')}</span>
                      <strong className="g4-tabular" style={{ font: '700 20px/1.1 var(--g4-font-display)', color: 'var(--g4-gold)' }}>
                        {editorialStats.pending}
                      </strong>
                    </div>
                  </div>

                  {Object.keys(editorialStats.byType).length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {Object.entries(editorialStats.byType).map(([type, count]) => (
                        <span key={type} style={S.seedChip}>
                          {type.toUpperCase()}: {count}
                        </span>
                      ))}
                    </div>
                  )}

                  {editorialStats.recent.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                      {editorialStats.recent.map((art, i) => (
                        <Link
                          key={art.slug || i}
                          to={art.path || '/kabar'}
                          style={{ ...S.livenessRow, textDecoration: 'none', color: 'var(--g4-text)' }}
                        >
                          <span style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {art.title || art.slug}
                          </span>
                          <span style={S.badgeNeutral}>{String(art.type || 'kabar').toUpperCase()}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div style={S.card}>
                  <div style={S.eyebrow}>KAS STUDIO CENTRAL ADMIN · KAS-11</div>
                  <div style={S.cardTitle}>
                    <IconShield size={16} />{' '}
                    <span>{tx('CRM, Closed Beta & UU PDP Desks', 'Meja Layanan, Beta Tertutup & Privasi UU PDP')}</span>
                  </div>
                  <p style={S.hint}>
                    {tx(
                      'All Gibol player inquiries, partner watch-party requests, TestFlight / Play Closed Testing cohorts, and UU PDP erasure requests compile centrally in KAS Admin.',
                      'Seluruh pesan pemain, pengajuan grup partner/nobar, kuota beta TestFlight / Google Play, dan hak privasi UU PDP terpusat di KAS Admin.'
                    )}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {[
                      { role: tx('Player & Grup Support', 'Bantuan Pemain & Grup'), alias: 'halo@gibol.co' },
                      { role: tx('Partner / Media / Nobar', 'Partner / Media / Nobar'), alias: 'press@gibol.co' },
                      { role: tx('UU PDP Data Controller Desk', 'Hak Privasi Data Pribadi (UU PDP)'), alias: 'privacy@kasstudio.id' },
                    ].map((desk) => (
                      <div key={desk.alias} style={S.livenessRow}>
                        <span style={{ fontSize: 12, color: 'var(--g4-text-muted)' }}>{desk.role}</span>
                        <code style={{ font: '600 11.5px/1 var(--g4-font-mono)', color: 'var(--g4-text)' }}>
                          {desk.alias}
                        </code>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <a
                      href="https://admin.kasstudio.id"
                      target="_blank"
                      rel="noreferrer"
                      style={S.primaryLinkBtn}
                    >
                      {tx('Open KAS Admin (admin.kasstudio.id) ↗', 'Buka KAS Admin (admin.kasstudio.id) ↗')}
                    </a>
                    <a
                      href="https://kasstudio.id"
                      target="_blank"
                      rel="noreferrer"
                      style={S.ghostLinkBtn}
                    >
                      kasstudio.id ↗
                    </a>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <KasFooter4a lang={lang} />
      </div>
    </div>
  );
}

function FixtureScoreRow({ fx, busy, onLive, onScore }) {
  const [h, setH] = useState(fx.home_score ?? '');
  const [a, setA] = useState(fx.away_score ?? '');
  const isLive = fx.status === 'live';
  const isFinal = fx.status === 'final';

  useEffect(() => {
    setH(fx.home_score ?? '');
    setA(fx.away_score ?? '');
  }, [fx.home_score, fx.away_score]);

  return (
    <div style={S.fixtureRow}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
        <ClubShield4a name={fx.home_team} code={fx.home_team} size={22} />
        <ClubShield4a name={fx.away_team} code={fx.away_team} size={22} style={{ marginLeft: -6 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ font: '700 12.5px/1.2 var(--g4-font-ui)', color: 'var(--g4-text)' }}>
            {fx.home_team} vs {fx.away_team}
          </div>
          <div style={{ font: '500 10.5px/1.3 var(--g4-font-mono)', color: isLive ? 'var(--g4-accent)' : isFinal ? 'var(--g4-win)' : 'var(--g4-text-muted)' }}>
            {fx.stage} · R{fx.matchday} · {String(fx.status || 'scheduled').toUpperCase()}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
        <input
          type="number"
          min="0"
          value={h}
          onChange={(e) => setH(e.target.value)}
          placeholder="H"
          className="g4-tabular"
          style={{ ...S.input, width: 48, padding: '6px 8px', textAlign: 'center' }}
        />
        <span style={{ color: 'var(--g4-text-muted)' }}>–</span>
        <input
          type="number"
          min="0"
          value={a}
          onChange={(e) => setA(e.target.value)}
          placeholder="A"
          className="g4-tabular"
          style={{ ...S.input, width: 48, padding: '6px 8px', textAlign: 'center' }}
        />
        <button
          type="button"
          disabled={busy || h === '' || a === ''}
          onClick={() => onLive(fx.id, h, a)}
          style={S.liveBtn}
          title="Push interim LIVE score"
        >
          LIVE
        </button>
        <button
          type="button"
          disabled={busy || h === '' || a === ''}
          onClick={() => onScore(fx.id, h, a)}
          style={S.ftBtn}
          title="Finalize match & settle points"
        >
          FT
        </button>
      </div>
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    paddingBottom: 60,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '16px 0 14px',
    borderBottom: '1px solid var(--g4-border-strong)',
    margin: '0 var(--g4-gutter)',
  },
  headerEyebrow: {
    font: '700 9.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.09em',
    color: 'var(--g4-accent)',
    marginBottom: 3,
  },
  backBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 9,
    width: 34,
    height: 34,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    font: '800 20px/1.15 var(--g4-font-display)',
    letterSpacing: '-0.02em',
    margin: 0,
  },
  lockBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 999,
    padding: '7px 12px',
    font: '700 11.5px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  ghostLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 999,
    padding: '7px 12px',
    font: '700 11.5px/1 var(--g4-font-ui)',
    textDecoration: 'none',
  },
  primaryLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    border: 'none',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 999,
    padding: '8px 14px',
    font: '700 12px/1 var(--g4-font-ui)',
    textDecoration: 'none',
  },
  body: {
    padding: '16px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  kpiCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 14,
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  kpiLabel: {
    font: '700 9.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-muted)',
  },
  kpiValue: {
    font: '800 22px/1.1 var(--g4-font-display)',
    color: 'var(--g4-text)',
  },
  kpiSub: {
    font: '500 11px/1.3 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
  },
  compBarWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  compStrip: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 4,
  },
  compPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text-muted)',
    borderRadius: 999,
    padding: '7px 12px',
    font: '700 11.5px/1 var(--g4-font-ui)',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  },
  compPillOn: {
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderColor: 'var(--g4-accent)',
  },
  tabs: {
    display: 'flex',
    gap: 4,
    overflowX: 'auto',
    borderBottom: '1px solid var(--g4-border-strong)',
  },
  tabBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text-muted)',
    font: '700 12.5px/1.1 var(--g4-font-display)',
    padding: '10px 13px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  tabBtnOn: {
    color: 'var(--g4-text)',
    boxShadow: 'inset 0 -3px 0 var(--g4-accent)',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  statBanner: {
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border-strong)',
    color: 'var(--g4-text)',
    borderRadius: 12,
    padding: '11px 14px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    font: '700 12px/1.3 var(--g4-font-ui)',
  },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  cardTitle: {
    font: '700 15px/1.25 var(--g4-font-display)',
    color: 'var(--g4-text)',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  rowBetween: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  eyebrow: {
    font: '700 10px/1.1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-accent)',
    textTransform: 'uppercase',
  },
  hint: {
    font: '500 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  input: {
    font: '600 13.5px/1.25 var(--g4-font-ui)',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    boxSizing: 'border-box',
    width: '100%',
  },
  primaryBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: '12px 16px',
    font: '700 13px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  secondaryBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '9px 13px',
    font: '700 12px/1.1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  teamBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '9px 10px',
    font: '700 12px/1.2 var(--g4-font-ui)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
    textAlign: 'left',
  },
  teamBtnWin: {
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    borderColor: 'var(--g4-win)',
  },
  detailBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 999,
    padding: '5px 10px',
    font: '700 11px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  detailBtnOn: {
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderColor: 'var(--g4-accent)',
  },
  seedChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '5px 10px',
    borderRadius: 999,
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-bg)',
    font: '700 11px/1 var(--g4-font-mono)',
    color: 'var(--g4-text)',
  },
  probeBox: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-bg)',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  livenessRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    padding: '8px 10px',
    borderRadius: 9,
    background: 'var(--g4-bg)',
    border: '1px solid var(--g4-border-soft)',
  },
  linkCodeBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    padding: 0,
    color: 'var(--g4-text)',
    font: '700 12px/1.2 var(--g4-font-mono)',
    cursor: 'pointer',
    textAlign: 'left',
  },
  badgeOk: {
    padding: '3px 8px',
    borderRadius: 999,
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    font: '700 10px/1 var(--g4-font-mono)',
  },
  badgeAmber: {
    padding: '3px 8px',
    borderRadius: 999,
    background: 'var(--g4-gold-bg)',
    color: 'var(--g4-gold)',
    font: '700 10px/1 var(--g4-font-mono)',
  },
  badgeRed: {
    padding: '3px 8px',
    borderRadius: 999,
    background: 'var(--g4-lose-bg)',
    color: 'var(--g4-accent)',
    font: '700 10px/1 var(--g4-font-mono)',
  },
  badgeNeutral: {
    padding: '3px 8px',
    borderRadius: 999,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text-muted)',
    font: '700 10px/1 var(--g4-font-mono)',
  },
  fixtureRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: '10px 0',
    borderTop: '1px solid var(--g4-border-soft)',
  },
  liveBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-accent)',
    background: 'var(--g4-lose-bg)',
    color: 'var(--g4-accent)',
    borderRadius: 8,
    padding: '6px 9px',
    font: '700 10.5px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  ftBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-win)',
    color: '#FFFFFF',
    borderRadius: 8,
    padding: '7px 10px',
    font: '700 10.5px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  clearLink: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-accent)',
    font: '700 11px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  grupQuickRow: {
    appearance: 'none',
    border: 'none',
    borderTop: '1px solid var(--g4-border-soft)',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: '9px 0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
    textAlign: 'left',
  },
  toast: {
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    border: '1px solid rgba(16, 185, 129, 0.35)',
    borderRadius: 10,
    padding: '10px 13px',
    font: '700 12.5px/1.2 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
  },
  err: {
    font: '600 12.5px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-accent)',
    margin: 0,
  },
};
