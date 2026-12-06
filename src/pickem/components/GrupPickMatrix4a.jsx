/**
 * GrupPickMatrix4a.jsx — Side-by-Side Post-Lock Grup Scoreline Matrix (Wave R4 · v3.0.0).
 *
 * Sleeper & Superbru-inspired clubhouse pick grid:
 *   - Columns = matchday fixtures (`ClubShield4a` + live/FT score + lock status)
 *   - Rows = grup members (`kamu` highlighted, round points sum on right)
 *   - Cells:
 *       - Open fixture (other member): `TERISI` lock badge (anti-peek protected!)
 *       - Locked / Final fixture: exact `2–1` / margin + `★` Jagoan + `+pts` badge
 */

import ClubShield4a, { deriveMonogram } from './ClubShield4a.jsx';
import { IconLock, IconStar } from './icons4a.jsx';

function formatCellPick(cell, skinKey) {
  if (!cell?.has_picked) return '—';
  if (cell.redacted) return 'LOCKED';
  if (cell.picked_home != null && cell.picked_away != null) {
    if ((skinKey === 'basket' || skinKey === 'footy') && (cell.picked_home >= 100 || cell.picked_away >= 100)) {
      const diff = Math.abs(cell.picked_home - cell.picked_away);
      const side = cell.picked_home >= cell.picked_away ? 'H' : 'A';
      return `${side} +${diff}`;
    }
    return `${cell.picked_home}–${cell.picked_away}`;
  }
  return cell.picked_outcome || '✓';
}

export default function GrupPickMatrix4a({
  matrix,
  loading = false,
  skin,
  viewerUserId = null,
  onSelectMatchday,
  onOpenFixture,
  lang = 'id',
}) {
  const tx = (en, id) => (lang === 'id' ? id : en);

  if (loading) {
    return (
      <div style={S.emptyCard}>
        {tx('Loading grup pick matrix…', 'Memuat matriks tebakan grup…')}
      </div>
    );
  }

  const matchdays = matrix?.matchdays || [];
  const fixtures = matrix?.fixtures || [];
  const rows = matrix?.rows || [];

  if (!fixtures.length) {
    return (
      <div style={S.emptyCard}>
        {tx(
          'Match fixtures for this tournament will appear in the matrix once scheduled.',
          'Daftar laga pekanan akan tampil di matriks begitu jadwal pertandingan dibuka.',
        )}
      </div>
    );
  }

  return (
    <div style={S.wrap}>
      {matchdays.length > 1 && (
        <div style={S.roundStrip} role="tablist" aria-label={tx('Matchdays', 'Pekan pertandingan')}>
          {matchdays.map((md) => {
            const active = Number(md) === Number(matrix?.active_matchday);
            return (
              <button
                key={md}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectMatchday?.(md)}
                style={{
                  ...S.roundPill,
                  ...(active ? S.roundPillOn : null),
                }}
              >
                {tx(`Round ${md}`, `Pekan ${md}`)}
              </button>
            );
          })}
        </div>
      )}

      <div className="g4-matrix-scroll">
        <table style={S.table}>
          <thead>
            <tr>
              <th style={{ ...S.th, ...S.stickyNameCol }}>
                {tx('MEMBER', 'ANGGOTA')}
              </th>
              <th style={S.thPts}>{tx('RND', 'PKN')}</th>
              {fixtures.map((fx) => {
                const hCode = deriveMonogram(fx.home_team);
                const aCode = deriveMonogram(fx.away_team);
                return (
                  <th
                    key={fx.id}
                    style={S.thMatch}
                    onClick={onOpenFixture ? () => onOpenFixture(fx) : undefined}
                  >
                    <div style={S.matchHead}>
                      <div style={S.matchClubs}>
                        <ClubShield4a name={fx.home_team} size={15} />
                        <span>{hCode}</span>
                        <span style={{ color: 'var(--g4-muted)' }}>v</span>
                        <span>{aCode}</span>
                        <ClubShield4a name={fx.away_team} size={15} />
                      </div>
                      <div className="g4-tabular" style={S.matchResult}>
                        {fx.home_score != null && fx.away_score != null
                          ? `${fx.home_score}–${fx.away_score}${fx.status === 'live' ? ' LIVE' : ''}`
                          : fx.locked
                            ? tx('LOCKED', 'TERKUNCI')
                            : tx('OPEN', 'BUKA')}
                      </div>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isMe = Boolean(viewerUserId && row.user_id === viewerUserId);
              return (
                <tr key={row.user_id} style={isMe ? S.rowMe : undefined}>
                  <td style={{ ...S.tdName, ...S.stickyNameCol, ...(isMe ? S.stickyNameMe : null) }}>
                    <span style={S.nameText}>{row.display_name}</span>
                    {isMe && <span style={S.youPill}>kamu</span>}
                  </td>
                  <td className="g4-tabular" style={S.tdPts}>
                    {row.round_points}
                  </td>
                  {fixtures.map((fx) => {
                    const cell = row.cells?.[fx.id];
                    const label = formatCellPick(cell, skin?.key);
                    const pts = cell?.awarded_points;
                    const hit = pts != null && pts > 0;
                    const exact = pts != null && pts >= 5;
                    return (
                      <td key={fx.id} style={S.tdCell}>
                        {!cell?.has_picked ? (
                          <span style={S.cellEmpty}>—</span>
                        ) : cell.redacted ? (
                          <span
                            style={S.cellRedacted}
                            title={tx('Hidden until kickoff lock', 'Tersembunyi sampai waktu lock')}
                          >
                            <IconLock size={11} />
                            <span>{tx('IN', 'ISI')}</span>
                          </span>
                        ) : (
                          <div
                            style={{
                              ...S.cellChip,
                              ...(exact
                                ? S.cellExact
                                : hit
                                  ? S.cellHit
                                  : pts === 0
                                    ? S.cellMiss
                                    : null),
                            }}
                          >
                            <span className="g4-tabular" style={S.cellScore}>
                              {label}
                              {cell.is_jagoan && (
                                <IconStar
                                  size={10}
                                  filled
                                  style={{ color: 'var(--g4-gold)', marginLeft: 3 }}
                                />
                              )}
                            </span>
                            {pts != null && (
                              <span className="g4-tabular" style={S.cellPts}>
                                {pts > 0 ? `+${pts}` : '0'}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={S.legend}>
        <span>
          <IconLock size={11} /> {tx('Anti-peek: friends’ scorelines stay sealed until kickoff.', 'Anti-intip: skor teman terkunci rapat sampai kickoff.')}
        </span>
      </div>
    </div>
  );
}

const S = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  emptyCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 12,
    padding: '18px 16px',
    font: '500 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    textAlign: 'center',
  },
  roundStrip: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 2,
    scrollbarWidth: 'none',
  },
  roundPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text-muted)',
    borderRadius: 999,
    padding: '5px 11px',
    font: '700 11px/1 var(--g4-font-mono)',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  roundPillOn: {
    background: 'var(--g4-accent)',
    borderColor: 'var(--g4-accent)',
    color: '#FFFFFF',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    font: '500 12px/1.2 var(--g4-font-ui)',
  },
  th: {
    textAlign: 'left',
    padding: '9px 12px',
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
    color: 'var(--g4-text-muted)',
    borderBottom: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
  },
  thPts: {
    textAlign: 'center',
    padding: '9px 8px',
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
    color: 'var(--g4-gold)',
    borderBottom: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    minWidth: 42,
  },
  thMatch: {
    textAlign: 'center',
    padding: '8px 8px',
    borderBottom: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    minWidth: 92,
    cursor: 'pointer',
  },
  stickyNameCol: {
    position: 'sticky',
    left: 0,
    zIndex: 2,
    minWidth: 120,
    maxWidth: 155,
    background: 'var(--g4-surface)',
    borderRight: '1px solid var(--g4-border-soft)',
  },
  stickyNameMe: {
    background: 'var(--g4-surface-2)',
  },
  matchHead: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },
  matchClubs: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    font: '700 10.5px/1 var(--g4-font-mono)',
    color: 'var(--g4-text)',
  },
  matchResult: {
    font: '700 9.5px/1 var(--g4-font-mono)',
    color: 'var(--g4-text-muted)',
  },
  rowMe: {
    background: 'rgba(255, 82, 56, 0.06)',
  },
  tdName: {
    padding: '9px 12px',
    borderBottom: '1px solid var(--g4-border-soft)',
    font: '700 12.5px/1.25 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  nameText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  youPill: {
    marginLeft: 5,
    padding: '1.5px 5px',
    borderRadius: 999,
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    font: '700 9px/1 var(--g4-font-ui)',
  },
  tdPts: {
    textAlign: 'center',
    padding: '9px 8px',
    borderBottom: '1px solid var(--g4-border-soft)',
    font: '800 13px/1 var(--g4-font-display)',
    color: 'var(--g4-gold)',
  },
  tdCell: {
    textAlign: 'center',
    padding: '7px 6px',
    borderBottom: '1px solid var(--g4-border-soft)',
  },
  cellEmpty: {
    color: 'var(--g4-muted)',
    font: '600 11px/1 var(--g4-font-mono)',
  },
  cellRedacted: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 8px',
    borderRadius: 7,
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text-muted)',
    font: '700 10px/1 var(--g4-font-mono)',
  },
  cellChip: {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
    padding: '4px 8px',
    borderRadius: 8,
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border)',
    minWidth: 54,
  },
  cellExact: {
    background: 'var(--g4-win-bg)',
    borderColor: 'var(--g4-win)',
    color: 'var(--g4-win)',
  },
  cellHit: {
    background: 'rgba(16, 185, 129, 0.10)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
    color: 'var(--g4-win)',
  },
  cellMiss: {
    background: 'var(--g4-lose-bg)',
    borderColor: 'transparent',
    color: 'var(--g4-lose)',
  },
  cellScore: {
    font: '700 11.5px/1 var(--g4-font-mono)',
    display: 'inline-flex',
    alignItems: 'center',
  },
  cellPts: {
    font: '800 9.5px/1 var(--g4-font-mono)',
  },
  legend: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    font: '500 11px/1.35 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    padding: '0 2px',
  },
};
