/**
 * Gibol × KAS Studio — Bespoke Vector Brand Mark & Wordmark (v2.0.0).
 *
 * Replaces the old CSS-box placeholder with a precision geometric SVG emblem:
 *   - Obsidian stadium squircle with subtle inner rim
 *   - Architectural pitch-circle & tournament-bracket "G" monogram
 *   - Signature KAS Studio Coral (#FF5238) live kickoff node
 */

export const TAGLINE = 'Arena Prediksi Olahraga.';
export const TAGLINE_SUPPORT = 'Murni adu gengsi.';

/** Standalone geometric SVG crest mark (square, scales cleanly from 20px to 64px). */
export function GibolMark({ size = 28, style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Gibol"
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      <rect width="32" height="32" rx="8.5" fill="#0F1419" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.75"
        stroke="#FFFFFF"
        strokeOpacity="0.15"
        strokeWidth="1.2"
      />
      {/* Subtle inner pitch meridian */}
      <path
        d="M16 5.5v21"
        stroke="#FFFFFF"
        strokeOpacity="0.07"
        strokeWidth="1"
      />
      {/* Precision Pitch-Bracket "G" */}
      <path
        d="M21.4 10.6A7.6 7.6 0 1 0 23.6 16.2H17"
        stroke="#FFFFFF"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* KAS Coral live kickoff node */}
      <circle cx="23.2" cy="10.2" r="2.65" fill="#FF5238" />
    </svg>
  );
}

/**
 * Primary Gibol Logo component.
 * Backwards-compatible with legacy `<Logo4a size={13} />` callers:
 * maps legacy typographic `size` (11..28) onto crisp icon pixel dimensions
 * and pairs the geometric crest with the tracked `gibol` wordmark.
 */
export default function Logo4a({
  size = 14,
  markOnly = false,
  showKasBadge = false,
  as: Tag = 'div',
  style,
  ...rest
}) {
  const iconPx = size <= 16 ? Math.round(size * 2.05) : Math.round(size * 1.45);
  const wordPx = Math.max(15, Math.round(iconPx * 0.66));

  return (
    <Tag
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(7, Math.round(iconPx * 0.28)),
        verticalAlign: 'middle',
        ...style,
      }}
      {...rest}
    >
      <GibolMark size={iconPx} />
      {!markOnly && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: 6,
            lineHeight: 1,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--g4-font-display)',
              fontWeight: 700,
              fontSize: wordPx,
              letterSpacing: '-0.04em',
              color: 'var(--g4-text)',
            }}
          >
            gibol
            <span style={{ color: 'var(--g4-scarlet)' }}>.</span>
          </span>
          {showKasBadge && (
            <span
              style={{
                fontFamily: 'var(--g4-font-mono)',
                fontWeight: 600,
                fontSize: 9.5,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                padding: '2px 6px',
                borderRadius: 5,
                background: 'var(--g4-surface-2)',
                border: '1px solid var(--g4-border)',
                color: 'var(--g4-text-muted)',
              }}
            >
              KAS STUDIO
            </span>
          )}
        </span>
      )}
    </Tag>
  );
}

/** Full landing lockup with tagline & KAS Studio attribution. */
export function LogoLockup({ size = 26, style }) {
  const iconPx = Math.max(34, Math.round(size * 1.45));
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, ...style }}>
      <GibolMark size={iconPx} />
      <div style={{ textAlign: 'left' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontFamily: 'var(--g4-font-display)',
              fontWeight: 700,
              fontSize: Math.round(iconPx * 0.62),
              letterSpacing: '-0.04em',
              lineHeight: 1,
              color: 'var(--g4-text)',
            }}
          >
            gibol<span style={{ color: 'var(--g4-scarlet)' }}>.co</span>
          </span>
          <span
            style={{
              fontFamily: 'var(--g4-font-mono)',
              fontWeight: 600,
              fontSize: 9.5,
              letterSpacing: '0.09em',
              padding: '2px 6px',
              borderRadius: 5,
              background: 'var(--g4-surface-2)',
              border: '1px solid var(--g4-border)',
              color: 'var(--g4-text-muted)',
            }}
          >
            KAS STUDIO
          </span>
        </div>
        <div
          style={{
            fontFamily: 'var(--g4-font-ui)',
            fontWeight: 500,
            fontSize: 12,
            color: 'var(--g4-text-muted)',
            marginTop: 3,
          }}
        >
          {TAGLINE} {TAGLINE_SUPPORT}
        </div>
      </div>
    </div>
  );
}
