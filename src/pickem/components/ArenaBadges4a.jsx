/**
 * ArenaBadges4a.jsx — Crisp Vector Award, Multiplier & LiveOps Glyphs (v3.0.0).
 *
 * Replaces raw OS Unicode emojis across Pick'em, Grup Clubhouse, LiveOps,
 * and Editorial screens so badges render identically on macOS, iOS, Android,
 * Windows, and Linux.
 */

function BadgeSvg({ size = 16, strokeWidth = 2, title, children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      focusable="false"
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** Underdog ×1.5 lightning bolt (replaces raw ⚡). */
export function IconBoltUnderdog(props) {
  return (
    <BadgeSvg {...props}>
      <path d="M13.2 2.5L5.5 13.4h5.8l-1 8.1 8.2-10.9h-5.8l.5-8.1z" fill="currentColor" fillOpacity="0.18" />
    </BadgeSvg>
  );
}

/** Topi Pekan championship cap (replaces raw 🧢). */
export function IconCapTopi(props) {
  return (
    <BadgeSvg {...props}>
      <path d="M4 14c0-4.4 3.6-8 8-8s8 3.6 8 8H4z" fill="currentColor" fillOpacity="0.18" />
      <path d="M3 14h18.5c1 0 1.5.7 1.5 1.5S22.3 17 21 17H4.5A1.5 1.5 0 0 1 3 15.5V14z" />
      <circle cx="12" cy="5.5" r="1" fill="currentColor" />
    </BadgeSvg>
  );
}

/** Exact score bullseye target (replaces raw 🎯). */
export function IconTargetExact(props) {
  return (
    <BadgeSvg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </BadgeSvg>
  );
}

/** Partner merch / voucher prize box (replaces raw 🎁). */
export function IconGiftReward(props) {
  return (
    <BadgeSvg {...props}>
      <rect x="3.5" y="8.5" width="17" height="4" rx="1.2" />
      <path d="M5 12.5h14v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-7z" />
      <path d="M12 8.5V21" />
      <path d="M12 8.5c-1.8 0-3.5-1.1-3.5-2.6S10 3.5 11.4 4.8L12 5.6l.6-.8C14 3.5 15.5 4.4 15.5 5.9S13.8 8.5 12 8.5z" />
    </BadgeSvg>
  );
}

/** Championship crown (replaces raw 🏆 / 👑). */
export function IconCrownChamp(props) {
  return (
    <BadgeSvg {...props}>
      <path
        d="M3.5 18.5h17l-1.6-10.2-4.4 3.7L12 6l-2.5 6-4.4-3.7L3.5 18.5z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M4.5 21h15" />
    </BadgeSvg>
  );
}

/** Editorial / queue clipboard (replaces raw 📋). */
export function IconClipboardCheck(props) {
  return (
    <BadgeSvg {...props}>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2.2" />
      <path d="M9 4.5h6v2.5H9z" />
      <path d="M9 13l2.2 2.2 4.3-4.4" />
    </BadgeSvg>
  );
}

/** Rocket launch / publish action (replaces raw 🚀). */
export function IconRocketPublish(props) {
  return (
    <BadgeSvg {...props}>
      <path d="M14.5 4.5c3.2-.5 5 .8 5 5-1.4 3.2-3.9 5.7-7.1 7.1l-4.9-4.9c1.4-3.2 3.8-5.8 7-7.2z" />
      <circle cx="14.5" cy="9.5" r="1.4" fill="currentColor" />
      <path d="M7.5 11.7L4.5 13l1.8 2.2M12.3 16.5L11 19.5l-2.2-1.8" />
    </BadgeSvg>
  );
}

/** Story / vertical card frame (9:16 / 4:5 share ticket). */
export function IconStoryCard(props) {
  return (
    <BadgeSvg {...props}>
      <rect x="6" y="2.8" width="12" height="18.4" rx="2.6" />
      <path d="M9.5 7.5h5M9.5 11h5M10.5 17.5h3" />
    </BadgeSvg>
  );
}

/** Expand / Bird's-Eye Fit toggle. */
export function IconBirdsEye(props) {
  return (
    <BadgeSvg {...props}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </BadgeSvg>
  );
}

/** Compact vector pill pairing any ArenaBadge icon with text. */
export function ArenaBadgePill({
  icon: Icon,
  label,
  tone = 'gold',
  size = 'sm',
  style,
}) {
  const tones = {
    gold: {
      bg: 'var(--g4-gold-bg)',
      fg: 'var(--g4-gold)',
      border: 'rgba(250, 204, 21, 0.30)',
    },
    emerald: {
      bg: 'var(--g4-win-bg)',
      fg: 'var(--g4-win)',
      border: 'rgba(16, 185, 129, 0.30)',
    },
    coral: {
      bg: 'var(--g4-lose-bg)',
      fg: 'var(--g4-accent)',
      border: 'rgba(255, 82, 56, 0.30)',
    },
    cyan: {
      bg: 'var(--g4-cyan-bg)',
      fg: 'var(--g4-cyan)',
      border: 'rgba(56, 189, 248, 0.30)',
    },
    neutral: {
      bg: 'var(--g4-surface-2)',
      fg: 'var(--g4-text-muted)',
      border: 'var(--g4-border)',
    },
  };
  const palette = tones[tone] || tones.neutral;
  const pad = size === 'md' ? '4px 10px' : '2.5px 7.5px';
  const fontSize = size === 'md' ? 11.5 : 10.5;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: pad,
        borderRadius: 999,
        background: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
        font: `700 ${fontSize}px/1.15 var(--g4-font-mono)`,
        letterSpacing: '0.03em',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {Icon ? <Icon size={size === 'md' ? 13.5 : 12} /> : null}
      <span>{label}</span>
    </span>
  );
}
