/**
 * RapidPickDeck4a.jsx — High-Velocity Single-Screen Matchday Pick Deck (Wave R2 · v3.0.0).
 *
 * Lets fans lock an entire matchday without navigating in and out of `/pick/:id`:
 *   - Football / MLBB / Badminton / Voli: `[-]` `[score]` `[+]` tabular score drums
 *     with `<ClubShield4a />` and automatic `H` / `D` / `A` outcome derivation
 *   - AFL / NRL / Basket: 2-way Winner pills + 4 Margin Bands encoded around `100`
 *   - 1-tap `★ Jagoan ×2` star transfer across the matchday
 *   - Zero-login-wall persistence (`upsertPrediction` when signed in, `saveGuestPrediction` for guests)
 */

import { useEffect, useMemo, useState } from 'react';
import { upsertPrediction, listPredictions } from '../api.js';
import { saveGuestPrediction, listGuestPredictions } from '../guestStore.js';
import ClubShield4a, { dualClubMeshStyle } from './ClubShield4a.jsx';
import { IconStar, IconCheck, IconChevronRight } from './icons4a.jsx';
import { formatMatchTime } from '../../lib/timezone.js';

function maxDrumForSkin(skinKey, fixture) {
  const stage = String(fixture?.stage || '').toLowerCase();
  const comp = String(fixture?.league || '');
  if (skinKey === 'mlbb') return stage === 'final' || stage.includes('grand') ? 4 : 3;
  if (skinKey === 'badminton') return comp.includes('SUDIRMAN') ? 3 : 2;
  if (skinKey === 'voli') return 3;
  return 9;
}

function marginBandsForSkin(skinKey, fixture, tx) {
  const comp = String(fixture?.league || '');
  if (skinKey === 'footy') {
    if (comp.includes('NRL')) {
      return [
        { diff: 4, label: tx('1–6p', '1–6p') },
        { diff: 10, label: tx('7–12p', '7–12p') },
        { diff: 16, label: tx('13–18p', '13–18p') },
        { diff: 24, label: tx('19+p', '19+p') },
      ];
    }
    return [
      { diff: 6, label: tx('1–12p', '1–12p') },
      { diff: 18, label: tx('13–24p', '13–24p') },
      { diff: 32, label: tx('25–39p', '25–39p') },
      { diff: 48, label: tx('40+p', '40+p') },
    ];
  }
  return [
    { diff: 3, label: tx('1–5p', '1–5p') },
    { diff: 8, label: tx('6–10p', '6–10p') },
    { diff: 13, label: tx('11–15p', '11–15p') },
    { diff: 20, label: tx('16+p', '16+p') },
  ];
}

function deriveOutcome(h, a, allowDraw) {
  if (h == null || a == null) return null;
  if (h > a) return 'H';
  if (a > h) return 'A';
  return allowDraw ? 'D' : 'H';
}

export default function RapidPickDeck4a({
  fixtures = [],
  competitionKey,
  skin,
  user,
  lang = 'id',
  effectiveTimeZone,
  onOpenDetail,
  onSaved,
}) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const isMarginSport = skin?.key === 'basket' || skin?.key === 'footy';
  const allowDraw = useMemo(
    () => (skin?.primaryLabels || []).some((o) => o.value === 'D'),
    [skin],
  );

  // Map fixture_id -> { outcome, home, away, dirty }
  const [drafts, setDrafts] = useState({});
  const [starId, setStarId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [justSavedCount, setJustSavedCount] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let existing = [];
      if (user) {
        const res = await listPredictions({ competition: competitionKey, limit: 300 });
        if (cancelled) return;
        existing = res?.predictions || [];
      } else {
        existing = listGuestPredictions(competitionKey);
      }
      const next = {};
      let starred = null;
      const fixSet = new Set(fixtures.map((f) => f.id));
      for (const p of existing) {
        if (!fixSet.has(p.fixture_id)) continue;
        next[p.fixture_id] = {
          outcome: p.picked_outcome || null,
          home: p.picked_home ?? null,
          away: p.picked_away ?? null,
          saved: true,
          dirty: false,
        };
        if (p.is_jagoan) starred = p.fixture_id;
      }
      setDrafts(next);
      setStarId(starred);
    })();
    return () => {
      cancelled = true;
    };
  }, [competitionKey, user, fixtures]);

  function adjustDrum(fixture, side, delta) {
    const maxVal = maxDrumForSkin(skin?.key, fixture);
    setJustSavedCount(0);
    setDrafts((prev) => {
      const cur = prev[fixture.id] || { home: null, away: null, outcome: null };
      let h = cur.home ?? (side === 'home' ? 0 : 0);
      let a = cur.away ?? (side === 'away' ? 0 : 0);
      if (cur.home == null && cur.away == null) {
        h = side === 'home' && delta > 0 ? 1 : 0;
        a = side === 'away' && delta > 0 ? 1 : 0;
      } else if (side === 'home') {
        h = Math.max(0, Math.min(maxVal, h + delta));
      } else {
        a = Math.max(0, Math.min(maxVal, a + delta));
      }
      if (!allowDraw && h === a) {
        if (side === 'home') h = Math.min(maxVal, h + 1);
        else a = Math.min(maxVal, a + 1);
      }
      return {
        ...prev,
        [fixture.id]: {
          home: h,
          away: a,
          outcome: deriveOutcome(h, a, allowDraw),
          saved: cur.saved,
          dirty: true,
        },
      };
    });
  }

  function pickMarginOutcome(fixture, nextOut, diffOverride = null) {
    const bands = marginBandsForSkin(skin?.key, fixture, tx);
    setJustSavedCount(0);
    setDrafts((prev) => {
      const cur = prev[fixture.id] || {};
      const curDiff =
        cur.home != null && cur.away != null
          ? Math.abs(cur.home - cur.away)
          : bands[1].diff;
      const diff = diffOverride ?? curDiff;
      const [h, a] = nextOut === 'A' ? [100, 100 + diff] : [100 + diff, 100];
      return {
        ...prev,
        [fixture.id]: {
          outcome: nextOut,
          home: h,
          away: a,
          saved: cur.saved,
          dirty: true,
        },
      };
    });
  }

  function toggleStar(fixtureId) {
    setJustSavedCount(0);
    setStarId((prev) => {
      const next = prev === fixtureId ? null : fixtureId;
      setDrafts((d) => {
        const cur = d[fixtureId];
        if (!cur) {
          return {
            ...d,
            [fixtureId]: {
              outcome: 'H',
              home: isMarginSport ? 108 : 2,
              away: isMarginSport ? 100 : 1,
              dirty: true,
            },
          };
        }
        return { ...d, [fixtureId]: { ...cur, dirty: true } };
      });
      return next;
    });
  }

  const readyRows = useMemo(
    () =>
      fixtures.filter((f) => {
        const d = drafts[f.id];
        return Boolean(d?.outcome);
      }),
    [fixtures, drafts],
  );

  const dirtyRows = useMemo(
    () =>
      fixtures.filter((f) => {
        const d = drafts[f.id];
        return Boolean(d?.outcome && d?.dirty);
      }),
    [fixtures, drafts],
  );

  async function handleSaveAll() {
    const toSave = dirtyRows.length > 0 ? dirtyRows : readyRows;
    if (!toSave.length || saving) return;
    setSaving(true);
    setErr('');
    let okCount = 0;

    for (const f of toSave) {
      const d = drafts[f.id];
      if (!d?.outcome) continue;
      const payload = {
        fixture_id: f.id,
        league: f.league || competitionKey,
        matchday: f.matchday,
        picked_outcome: d.outcome,
        is_jagoan: starId === f.id,
        ...(d.home != null && d.away != null
          ? { picked_home: d.home, picked_away: d.away }
          : {}),
      };
      if (user) {
        const res = await upsertPrediction(payload);
        if (res?.ok) okCount += 1;
        else setErr(String(res?.error || tx('Failed to save a pick', 'Gagal menyimpan salah satu pick')));
      } else {
        saveGuestPrediction(payload);
        okCount += 1;
      }
    }

    setDrafts((prev) => {
      const copy = { ...prev };
      for (const f of toSave) {
        if (copy[f.id]) copy[f.id] = { ...copy[f.id], saved: true, dirty: false };
      }
      return copy;
    });
    setSaving(false);
    setJustSavedCount(okCount);
    onSaved?.(toSave.map((f) => f.id));
  }

  if (!fixtures.length) return null;

  return (
    <div style={S.wrap}>
      <div className="g4-cards-grid">
        {fixtures.map((f) => {
          const d = drafts[f.id] || {};
          const isStar = starId === f.id;
          const timeStr = formatMatchTime(f.kickoff_at, lang, effectiveTimeZone);
          const bands = isMarginSport ? marginBandsForSkin(skin?.key, f, tx) : [];
          const curDiff =
            d.home != null && d.away != null ? Math.abs(d.home - d.away) : null;

          return (
            <div
              key={f.id}
              style={{
                ...S.card,
                ...dualClubMeshStyle(f.home_team, f.away_team, { alpha: 0.13 }),
                ...(d.outcome ? S.cardPicked : null),
              }}
            >
              <div style={S.cardTop}>
                <span style={{ color: skin?.accentHex || 'var(--g4-accent)' }}>
                  R{f.matchday ?? 1} · {timeStr}
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => toggleStar(f.id)}
                    aria-pressed={isStar}
                    title={tx('Star Jagoan ×2 (1 per matchday)', 'Jagoan ×2 (1 per pekan)')}
                    style={{
                      ...S.starBtn,
                      ...(isStar ? S.starBtnOn : null),
                    }}
                  >
                    <IconStar size={12} filled={isStar} />
                    <span>×2</span>
                  </button>
                  {onOpenDetail && (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(f)}
                      aria-label={tx('Open full pick sheet', 'Buka lembar pick lengkap')}
                      style={S.detailBtn}
                    >
                      <IconChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              {isMarginSport ? (
                <div style={S.marginBlock}>
                  <div style={S.winnerRow}>
                    {[
                      { val: 'H', team: f.home_team },
                      { val: 'A', team: f.away_team },
                    ].map((side) => {
                      const active = d.outcome === side.val;
                      return (
                        <button
                          key={side.val}
                          type="button"
                          onClick={() => pickMarginOutcome(f, side.val)}
                          style={{
                            ...S.teamSelectBtn,
                            ...(active ? S.teamSelectBtnOn : null),
                          }}
                        >
                          <ClubShield4a name={side.team} size={22} />
                          <span style={S.teamNameTrunc}>{side.team}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div style={S.bandRow}>
                    {bands.map((b) => {
                      const active = Boolean(d.outcome && curDiff === b.diff);
                      return (
                        <button
                          key={b.diff}
                          type="button"
                          onClick={() =>
                            pickMarginOutcome(f, d.outcome || 'H', b.diff)
                          }
                          style={{
                            ...S.bandChip,
                            ...(active ? S.bandChipOn : null),
                          }}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={S.drumRows}>
                  {[
                    { key: 'home', name: f.home_team, val: d.home },
                    { key: 'away', name: f.away_team, val: d.away },
                  ].map((row) => (
                    <div key={row.key} style={S.drumRow}>
                      <div style={S.clubCell}>
                        <ClubShield4a name={row.name} size={24} />
                        <span style={S.clubLabel}>{row.name}</span>
                      </div>
                      <div style={S.stepper}>
                        <button
                          type="button"
                          className="g4-drum-btn"
                          aria-label={tx(`Decrease ${row.name} score`, `Kurangi skor ${row.name}`)}
                          onClick={() => adjustDrum(f, row.key, -1)}
                        >
                          −
                        </button>
                        <span className="g4-tabular" style={S.scoreReadout}>
                          {row.val == null ? '–' : row.val}
                        </span>
                        <button
                          type="button"
                          className="g4-drum-btn"
                          aria-label={tx(`Increase ${row.name} score`, `Tambah skor ${row.name}`)}
                          onClick={() => adjustDrum(f, row.key, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Batch Lock Action Bar */}
      <div style={S.batchBar}>
        <div style={S.batchMeta}>
          <span className="g4-tabular" style={S.batchCount}>
            {tx(
              `${readyRows.length} / ${fixtures.length} ready`,
              `${readyRows.length} / ${fixtures.length} laga terisi`,
            )}
          </span>
          {justSavedCount > 0 && dirtyRows.length === 0 && (
            <span style={S.savedBadge}>
              <IconCheck size={13} />
              {tx(`Locked (${justSavedCount})`, `Terkunci (${justSavedCount})`)}
            </span>
          )}
          {err && <span style={S.errBadge}>{err}</span>}
        </div>
        <button
          type="button"
          disabled={readyRows.length === 0 || saving}
          onClick={handleSaveAll}
          style={{
            ...S.saveBtn,
            opacity: readyRows.length === 0 || saving ? 0.48 : 1,
            cursor: readyRows.length === 0 || saving ? 'default' : 'pointer',
          }}
        >
          <IconCheck size={15} />
          <span>
            {saving
              ? tx('Locking picks…', 'Mengunci prediksi…')
              : dirtyRows.length > 0
                ? tx(`Lock ${dirtyRows.length} Picks`, `Kunci ${dirtyRows.length} Prediksi`)
                : tx('Update Matchday Picks', 'Simpan Semua Prediksi')}
          </span>
        </button>
      </div>
    </div>
  );
}

const S = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    backgroundColor: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    boxShadow: 'var(--g4-shadow-card)',
  },
  cardPicked: {
    borderColor: 'rgba(16, 185, 129, 0.42)',
  },
  cardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    font: '600 10.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.04em',
  },
  starBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text-muted)',
    borderRadius: 999,
    padding: '4px 8px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    font: '700 10.5px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  starBtnOn: {
    background: 'var(--g4-accent)',
    borderColor: 'var(--g4-accent)',
    color: '#FFFFFF',
  },
  detailBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text-muted)',
    borderRadius: 7,
    width: 24,
    height: 24,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer',
  },
  drumRows: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  drumRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  clubCell: {
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
    flex: 1,
  },
  clubLabel: {
    font: '700 14px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  stepper: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  scoreReadout: {
    width: 26,
    textAlign: 'center',
    font: '800 18px/1 var(--g4-font-display)',
    color: 'var(--g4-text)',
  },
  marginBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  winnerRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 8,
  },
  teamSelectBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '8px 10px',
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    font: '700 13px/1.15 var(--g4-font-ui)',
    cursor: 'pointer',
    minWidth: 0,
  },
  teamSelectBtnOn: {
    background: 'var(--g4-accent)',
    borderColor: 'var(--g4-accent)',
    color: '#FFFFFF',
  },
  teamNameTrunc: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  bandRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 6,
  },
  bandChip: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text-muted)',
    borderRadius: 8,
    padding: '6px 4px',
    font: '700 11px/1 var(--g4-font-mono)',
    cursor: 'pointer',
    textAlign: 'center',
  },
  bandChipOn: {
    background: 'var(--g4-win-bg)',
    borderColor: 'var(--g4-win)',
    color: 'var(--g4-win)',
  },
  batchBar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 12,
    padding: '10px 14px',
  },
  batchMeta: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  batchCount: {
    font: '700 12.5px/1.2 var(--g4-font-mono)',
    color: 'var(--g4-text)',
  },
  savedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    font: '700 11.5px/1 var(--g4-font-ui)',
    color: 'var(--g4-win)',
    background: 'var(--g4-win-bg)',
    padding: '4px 8px',
    borderRadius: 999,
  },
  errBadge: {
    font: '600 11.5px/1.2 var(--g4-font-ui)',
    color: 'var(--g4-lose)',
  },
  saveBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: '10px 16px',
    font: '700 13px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  },
};
