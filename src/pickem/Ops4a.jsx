/**
 * /ops — Mobile Playoff Operations Console · Sistem 4a (v0.91.0, Decision P6).
 *
 * Phone-first (`maxWidth: 520`), guarded by `x-admin-token` (held in
 * `sessionStorage` only). Lets the founder run M8 / BWF / IBL / UCL live ops
 * in 10 seconds from a phone without terminal `curl`:
 *   1. `Skor Bagan` — 2-tap official node winner + series score → auto-rescores
 *      every user's Full & Babak Baru bracket across all grups!
 *   2. `Unggulan & Laga` — live draw/team seed overrides + quick match fixture
 *      creation & finalization (`enter-result`).
 *   3. `Aktifkan Pass` — 1-tap Playoff Pass / Lifetime Pass activation by grup
 *      `invite_code` (approves all pending members automatically).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  opsGetPlayoff,
  opsPostPlayoff,
  opsEnterFixtures,
} from './api.js';
import {
  COMPETITIONS,
  PLAYOFF_COMPETITION_ORDER,
  BRACKET_COMPETITION_ORDER,
} from './competitions.js';
import {
  getTopology,
  resolveNodeTeams,
} from './playoffTopology.js';
import Logo4a from './components/Logo4a.jsx';
import { IconChevronLeft, IconCheck } from './components/icons4a.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

const TOKEN_KEY = 'gibol:ops:admin-token';

export default function Ops4a() {
  const navigate = useNavigate();
  const { lang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const [adminToken, setAdminToken] = useState(() => {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  });
  const [tokenInput, setTokenInput] = useState('');
  const [compKey, setCompKey] = useState(BRACKET_COMPETITION_ORDER[0] || 'M8-KO-2027');
  const [tab, setTab] = useState('bracket'); // 'bracket' | 'seeds' | 'pass'

  const [data, setData] = useState(null);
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
  const [spAccent, setSpAccent] = useState('#D92D1C');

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

  useEffect(() => {
    if (adminToken) loadOps(adminToken, compKey);
  }, [adminToken, compKey, loadOps]);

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

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 3200);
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

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO title="Playoff Ops · gibol.co" description="Konsol operasi Playoff Gibol." noindex />

      <header style={S.header}>
        <button type="button" onClick={() => navigate('/')} style={S.backBtn} aria-label={tx('Back', 'Kembali')}>
          <IconChevronLeft size={20} />
        </button>
        <Logo4a size={11} />
        <h1 style={S.title}>Playoff Ops</h1>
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
            {tx('Lock', 'Kunci')}
          </button>
        )}
      </header>

      <div className="g4-body" style={S.body}>
        {!adminToken ? (
          <form onSubmit={submitToken} style={S.card}>
            <div style={S.eyebrow}>ADMIN TOKEN</div>
            <p style={S.hint}>
              {tx(
                'Enter PICKEM_ADMIN_TOKEN to unlock live Playoff scoring & pass grants on this phone.',
                'Masukkan PICKEM_ADMIN_TOKEN untuk membuka konsol skor Playoff & aktivasi pass di HP ini.'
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
            {/* Competition selector */}
            <div style={S.compStrip}>
              {PLAYOFF_COMPETITION_ORDER.map((k) => {
                const c = COMPETITIONS[k];
                if (!c) return null;
                const on = k === compKey;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCompKey(k)}
                    style={{ ...S.compPill, ...(on ? S.compPillOn : {}) }}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Sub-navigation */}
            <div style={S.tabs}>
              {[
                { key: 'bracket', id: 'Skor Bagan', en: 'Bracket Score' },
                { key: 'seeds', id: 'Unggulan & Laga', en: 'Seeds & Matches' },
                { key: 'pass', id: 'Aktifkan Pass', en: 'Grant Pass' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  style={{ ...S.tabBtn, ...(tab === t.key ? S.tabBtnOn : {}) }}
                >
                  {lang === 'id' ? t.id : t.en}
                </button>
              ))}
            </div>

            {msg && (
              <div style={S.toast}>
                <IconCheck size={15} /> <span>{msg}</span>
              </div>
            )}
            {err && <p style={S.err}>{err}</p>}
            {loading && <p style={S.hint}>{tx('Loading…', 'Memuat…')}</p>}

            {/* ── TAB 1: BRACKET SCORING ───────────────────────────────────── */}
            {tab === 'bracket' && (
              <div style={S.stack}>
                <div style={S.statBanner}>
                  <span>{COMPETITIONS[compKey]?.labelLong || compKey}</span>
                  <span>
                    {data?.stats?.total_brackets ?? 0} {tx('brackets', 'bagan')} ({data?.stats?.locked_brackets ?? 0} locked)
                  </span>
                </div>

                {!topology ? (
                  <p style={S.hint}>
                    {tx('This is a 5-week Run-In competition (match picks only). Switch to Seeds & Matches to add/score matches.', 'Kompetisi ini format 5-pekan penentuan (tanpa bagan). Buka tab Unggulan & Laga untuk skor pertandingan.')}
                  </p>
                ) : (
                  topology.nodes.map((node) => {
                    const [a, b] = resolveNodeTeams(topology, officialState, node.id);
                    const cur = data?.official?.nodes?.[node.id] || null;
                    return (
                      <div key={node.id} style={S.card}>
                        <div style={S.rowBetween}>
                          <span style={S.eyebrow}>{node.roundLabel.id}</span>
                          {cur?.winner && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleClearNodeResult(node.id)}
                              style={S.clearLink}
                            >
                              {tx('Undo', 'Batal')}
                            </button>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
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
                                  ...(isWin ? S.teamBtnWin : {}),
                                  opacity: code ? 1 : 0.45,
                                }}
                              >
                                {team ? `${team.code} · ${team.name}` : 'TBD'}
                              </button>
                            );
                          })}
                        </div>
                        {cur?.winner && Array.isArray(node.detailOptions) && node.detailOptions.length > 0 && (
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', paddingTop: 4 }}>
                            {node.detailOptions.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                disabled={busy}
                                onClick={() => handleSaveNodeResult(node.id, cur.winner, opt)}
                                style={{
                                  ...S.detailBtn,
                                  ...(cur.detail === opt ? S.detailBtnOn : {}),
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
            )}

            {/* ── TAB 2: SEEDS & MATCH FIXTURES ────────────────────────────── */}
            {tab === 'seeds' && (
              <div style={S.stack}>
                {data?.preset && (
                  <div style={S.card}>
                    <div style={S.eyebrow}>{tx('1-TAP OFFICIAL PRESET SEED LOADER', 'PEMUAT PAKET UNGGULAN & JADWAL RESMI · 1 TAP')}</div>
                    <p style={S.hint}>
                      {lang === 'id' ? data.preset.label?.id : data.preset.label?.en}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {(data.preset.seedOrder || []).map((code, idx) => (
                        <span key={code} style={S.detailBtn}>
                          #{idx + 1} {code}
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

                <form onSubmit={handleAddFixture} style={S.card}>
                  <div style={S.eyebrow}>{tx('ADD PLAYOFF MATCH FIXTURE', 'TAMBAH LAGA PLAYOFF')}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input value={fxHome} onChange={(e) => setFxHome(e.target.value)} placeholder="HOME (e.g. BTR)" maxLength={6} style={{ ...S.input, flex: 1 }} />
                    <input value={fxAway} onChange={(e) => setFxAway(e.target.value)} placeholder="AWAY (e.g. TLP)" maxLength={6} style={{ ...S.input, flex: 1 }} />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input value={fxStage} onChange={(e) => setFxStage(e.target.value)} placeholder="Stage (QF/SF/final)" style={{ ...S.input, flex: 1 }} />
                    <input type="number" min="1" value={fxMatchday} onChange={(e) => setFxMatchday(e.target.value)} placeholder="Round #" style={{ ...S.input, width: 84 }} />
                  </div>
                  <input type="datetime-local" value={fxKickoff} onChange={(e) => setFxKickoff(e.target.value)} style={S.input} />
                  <button type="submit" disabled={busy} style={S.primaryBtn}>
                    {tx('Add Match Fixture →', 'Tambah Laga →')}
                  </button>
                </form>

                {(data?.fixtures || []).length > 0 && (
                  <div style={S.card}>
                    <div style={S.eyebrow}>{tx('FIXTURES IN THIS COMPETITION', 'DAFTAR LAGA KOMPETISI INI')}</div>
                    {data.fixtures.map((fx) => (
                      <FixtureScoreRow key={fx.id} fx={fx} busy={busy} onScore={handleScoreFixture} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 3: 1-TAP PASS GRANT BY INVITE CODE ───────────────────── */}
            {tab === 'pass' && (
              <div style={S.stack}>
                <form onSubmit={handleGrantByCode} style={S.card}>
                  <div style={S.eyebrow}>{tx('1-TAP MANUAL QRIS PASS ACTIVATION', 'AKTIVASI PASS QRIS MANUAL · 1 TAP')}</div>
                  <p style={S.hint}>
                    {tx(
                      'Enter the grup invite code (case-sensitive). Grants owner entitlement, unlocks the grup cap, and approves all waiting members.',
                      'Masukkan kode undangan grup (sesuai huruf besar/kecil). Langsung mengaktifkan pass komisioner, membuka batas grup, dan menyetujui semua anggota yang menunggu.'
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

                <form onSubmit={handleSetSponsor} style={S.card}>
                  <div style={S.eyebrow}>{tx('VERIFIED PARTNER / WATCH-PARTY (/p/:slug)', 'GRUP PARTNER / NOBAR RESMI (/p/:slug)')}</div>
                  <p style={S.hint}>
                    {tx(
                      'Attach a creator or brand partner banner + merch voucher slot and publish at gibol.co/p/:slug.',
                      'Pasang banner partner/nobar + slot apresiasi merch/voucher dan publikasikan di gibol.co/p/:slug.'
                    )}
                  </p>
                  <input value={spCode} onChange={(e) => setSpCode(e.target.value)} placeholder={tx('Grup invite code', 'Kode grup, mis. FgdGibol')} style={S.input} />
                  <input value={spSlug} onChange={(e) => setSpSlug(e.target.value)} placeholder={tx('URL slug, e.g. nobar-m8-jkt', 'Slug URL, mis. nobar-m8-jkt')} style={S.input} />
                  <input value={spBrand} onChange={(e) => setSpBrand(e.target.value)} placeholder={tx('Partner / Brand name', 'Nama Partner / Brand')} style={S.input} />
                  <input value={spTagline} onChange={(e) => setSpTagline(e.target.value)} placeholder={tx('Short tagline (optional)', 'Tagline singkat (opsional)')} style={S.input} />
                  <input value={spPrize} onChange={(e) => setSpPrize(e.target.value)} placeholder={tx('Merch / voucher summary (optional)', 'Info merch / voucher (opsional)')} style={S.input} />
                  <input value={spAccent} onChange={(e) => setSpAccent(e.target.value)} placeholder="#D92D1C" style={S.input} />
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
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function FixtureScoreRow({ fx, busy, onScore }) {
  const [h, setH] = useState(fx.home_score ?? '');
  const [a, setA] = useState(fx.away_score ?? '');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0', borderTop: '1px solid var(--g4-border-soft)' }}>
      <span style={{ flex: 1, font: '700 12px/1.2 var(--g4-font-ui)' }}>
        {fx.home_team} vs {fx.away_team}
        <span style={{ display: 'block', fontWeight: 500, fontSize: 10, color: 'var(--g4-text-muted)' }}>
          {fx.stage} · R{fx.matchday} · {fx.status}
        </span>
      </span>
      <input type="number" min="0" value={h} onChange={(e) => setH(e.target.value)} placeholder="H" style={{ ...S.input, width: 46, padding: '6px 8px' }} />
      <span>–</span>
      <input type="number" min="0" value={a} onChange={(e) => setA(e.target.value)} placeholder="A" style={{ ...S.input, width: 46, padding: '6px 8px' }} />
      <button
        type="button"
        disabled={busy || h === '' || a === ''}
        onClick={() => onScore(fx.id, h, a)}
        style={S.detailBtnOn}
      >
        FT
      </button>
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    maxWidth: 520,
    margin: '0 auto',
    paddingBottom: 60,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '14px 0 10px',
    borderBottom: 'var(--g4-rule-strong) solid var(--g4-text)',
    margin: '0 var(--g4-gutter)',
  },
  backBtn: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)', padding: 2, cursor: 'pointer', display: 'flex' },
  title: { font: '800 18px/1.1 var(--g4-font-display)', margin: 0, flex: 1 },
  lockBtn: { appearance: 'none', border: '1px solid var(--g4-text)', background: 'transparent', color: 'var(--g4-text)', borderRadius: 999, padding: '5px 10px', font: '700 11px/1 var(--g4-font-ui)', cursor: 'pointer' },
  body: { padding: '12px var(--g4-gutter) 0', display: 'flex', flexDirection: 'column', gap: 10 },
  compStrip: { display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 },
  compPill: { appearance: 'none', border: '1px solid var(--g4-border)', background: 'var(--g4-surface)', color: 'var(--g4-text)', borderRadius: 999, padding: '6px 11px', font: '700 11px/1 var(--g4-font-ui)', whiteSpace: 'nowrap', cursor: 'pointer' },
  compPillOn: { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderColor: 'var(--g4-ink-block)' },
  tabs: { display: 'flex', borderBottom: '2px solid var(--g4-text)' },
  tabBtn: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text-muted)', font: '800 12px/1 var(--g4-font-display)', padding: '9px 12px', cursor: 'pointer' },
  tabBtnOn: { color: 'var(--g4-text)', boxShadow: 'inset 0 -3px 0 var(--g4-scarlet)' },
  stack: { display: 'flex', flexDirection: 'column', gap: 10 },
  statBanner: { background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderRadius: 12, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', font: '700 11px/1.2 var(--g4-font-ui)' },
  card: { background: 'var(--g4-surface)', border: '1px solid var(--g4-border)', borderRadius: 'var(--g4-radius-card)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 },
  rowBetween: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { font: '700 10px/1 var(--g4-font-ui)', letterSpacing: '0.5px', color: 'var(--g4-accent)', textTransform: 'uppercase' },
  hint: { font: '500 12px/1.4 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
  input: { font: '600 14px/1.2 var(--g4-font-ui)', padding: '10px 12px', borderRadius: 10, border: '1.5px solid var(--g4-text)', background: 'var(--g4-bg)', color: 'var(--g4-text)', boxSizing: 'border-box' },
  primaryBtn: { appearance: 'none', border: 'none', background: 'var(--g4-scarlet)', color: '#fff', borderRadius: 999, padding: '12px 16px', font: '700 13px/1 var(--g4-font-ui)', cursor: 'pointer' },
  teamBtn: { appearance: 'none', flex: 1, border: '1.5px solid var(--g4-text)', background: 'var(--g4-bg)', color: 'var(--g4-text)', borderRadius: 10, padding: '9px 10px', font: '700 12px/1.2 var(--g4-font-ui)', cursor: 'pointer' },
  teamBtnWin: { background: 'var(--g4-win)', color: '#fff', borderColor: 'var(--g4-win)' },
  detailBtn: { appearance: 'none', border: '1px solid var(--g4-text)', background: 'transparent', color: 'var(--g4-text)', borderRadius: 999, padding: '5px 10px', font: '700 11px/1 var(--g4-font-ui)', cursor: 'pointer' },
  detailBtnOn: { appearance: 'none', border: 'none', background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderRadius: 999, padding: '6px 11px', font: '700 11px/1 var(--g4-font-ui)', cursor: 'pointer' },
  clearLink: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-lose)', font: '700 11px/1 var(--g4-font-ui)', cursor: 'pointer' },
  grupQuickRow: { appearance: 'none', border: 'none', borderTop: '1px solid var(--g4-border-soft)', background: 'transparent', color: 'var(--g4-text)', padding: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left' },
  toast: { background: 'var(--g4-win-bg)', color: 'var(--g4-win)', borderRadius: 10, padding: '9px 12px', font: '700 12px/1.2 var(--g4-font-ui)', display: 'inline-flex', alignItems: 'center', gap: 6 },
  err: { font: '600 12px/1.3 var(--g4-font-ui)', color: 'var(--g4-scarlet)', margin: 0 },
};
