// =====================================================================
// Flagship — WA matchday standings card (Step 5 share artifact)
// Engineered at 4:5 (1080×1350), designed here at 1/3 scale (360×450).
// The conversation-game centerpiece: the app is the scoreboard, WA is
// the table. Read legible at WhatsApp thumbnail size.
// =====================================================================

function WAStandingsCard() {
  const rows = [
    { rank: 1, name: 'Budi',  points: 96, movement: 2, streak: 4 },
    { rank: 2, name: 'You',   points: 88, movement: -1, you: true },
    { rank: 3, name: 'Sari',  points: 81, movement: 0 },
    { rank: 4, name: 'Ade',   points: 71, movement: 1, crown: true },
    { rank: 5, name: 'Dewi',  points: 66, movement: -2 },
  ];
  return (
    <div className="g-root" style={{
      width: '100%', height: '100%', background: 'var(--bg-paper)',
      fontFamily: 'var(--font-ui-pickem)', color: 'var(--ink-1)',
      display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
      padding: '20px 22px 16px', overflow: 'hidden', position: 'relative',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span className="p-eyebrow" style={{ fontSize: 9.5, color: 'var(--pickem-orange)' }}>Matchday 2 · WC 2026</span>
        <FLogo size={14} />
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 27, letterSpacing: '-0.018em', lineHeight: 1.05, margin: '8px 0 2px' }}>
        Tongkrongan FC
      </div>
      <div style={{ fontSize: 11, color: 'var(--ink-3)', marginBottom: 12 }}>
        Thu · Jun 11 — JPN 2–1 SWE · MAR 1–1 SCO · BRA 4–0 HAI
      </div>

      {/* Standings */}
      <div style={{ flex: 1, borderTop: '1px solid var(--line-2)' }}>
        {rows.map((r) => (
          <div key={r.rank} style={{
            display: 'grid', gridTemplateColumns: '26px 1fr auto', alignItems: 'center', gap: 8,
            padding: '9.5px 6px',
            background: r.you ? 'var(--pickem-orange-wash)' : 'transparent',
            borderBottom: '1px solid var(--line-1)',
            margin: r.you ? '0 -8px' : 0, paddingLeft: r.you ? 14 : 6, paddingRight: r.you ? 14 : 6,
            borderRadius: r.you ? 9 : 0,
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, color: r.rank === 1 ? 'var(--pickem-orange)' : 'var(--ink-3)' }}>{r.rank}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <span style={{ fontSize: 14.5, fontWeight: r.you ? 800 : 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {r.name}{r.crown ? ' 👑' : ''}
              </span>
              {r.streak && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, fontWeight: 700, color: 'var(--p-live)' }}>🔥{r.streak}</span>}
              {r.movement !== 0 && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: r.movement > 0 ? 'var(--p-up)' : 'var(--p-down)' }}>
                  {r.movement > 0 ? '▲' : '▼'}{Math.abs(r.movement)}
                </span>
              )}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 17, fontVariantNumeric: 'tabular-nums' }}>{r.points}</span>
          </div>
        ))}
        <div style={{ fontSize: 10.5, color: 'var(--ink-3)', padding: '7px 6px 0' }}>+ 4 more on the board</div>
      </div>

      {/* Recap line — auto-generated, the trash-talk seed */}
      <div style={{
        background: 'var(--bg-base)', borderRadius: 10, padding: '9px 12px',
        fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', lineHeight: 1.45, margin: '10px 0',
      }}>
        Budi just overtook you — thanks, Morocco 😂
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--pickem-orange)' }}>gibol.co/g/TKRG26</span>
        <span style={{ fontSize: 10, color: 'var(--ink-4)' }}>auto-scored · live data</span>
      </div>
    </div>
  );
}

Object.assign(window, { WAStandingsCard });
