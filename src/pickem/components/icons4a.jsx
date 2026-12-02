/**
 * Gibol × KAS Studio — Architectural Vector Icon & Sport Glyph Suite (v2.0.0).
 *
 * Crisp 24×24 / 2px-stroke vector icons across navigation, scoring mechanics,
 * and every supported sport — replacing raw system emojis everywhere in UI chrome.
 */

function Svg({ size = 20, strokeWidth = 2, title, children, ...rest }) {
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
      style={{ flexShrink: 0 }}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/* ─── Primary Navigation ──────────────────────────────────────────── */

/** Arena / Home — stadium pitch crest. */
export function IconMain(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="3" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 4.5v4.5M12 15v4.5" />
    </Svg>
  );
}

/** Grup — private community / players. */
export function IconGrup(props) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
      <path d="M16.2 5.8a3.2 3.2 0 0 1 0 5.8" />
      <path d="M21 19.5c0-2.5-1.4-4.4-3.6-5.1" />
    </Svg>
  );
}

/** Skor — live broadcast scoreboard. */
export function IconSkor(props) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.8" />
      <path d="M12 8v8" />
      <path d="M6.5 10.5h2.5M6.5 13.5h2.5M15 10.5h2.5M15 13.5h2.5" />
    </Svg>
  );
}

/** Kabar / Rules — editorial sheet. */
export function IconKabar(props) {
  return (
    <Svg {...props}>
      <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" />
    </Svg>
  );
}

/** Bracket — tournament knockout tree. */
export function IconBracket(props) {
  return (
    <Svg {...props}>
      <path d="M4 6h5v5H4M4 13h5v5H4" />
      <path d="M9 8.5h4v7H9" />
      <path d="M13 12h7" />
      <circle cx="19.5" cy="12" r="1.5" fill="currentColor" />
    </Svg>
  );
}

/** Table — league standings rankings. */
export function IconTable(props) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h10" />
      <circle cx="18.5" cy="17" r="1.5" fill="currentColor" />
    </Svg>
  );
}

/** Trophy — championship / Papan Nasional. */
export function IconTrophy(props) {
  return (
    <Svg {...props}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5.5a2 2 0 0 0 0 4H8M16 6h2.5a2 2 0 0 1 0 4H16" />
      <path d="M12 13v4M8.5 20h7M10 17h4" />
    </Svg>
  );
}

/** Spark / Bolt — instant simulation & underdog multiplier. */
export function IconSpark(props) {
  return (
    <Svg {...props}>
      <path d="M13 2.5L5.5 13.5h6l-1 8 8-11h-6l.5-8z" />
    </Svg>
  );
}

/** Shield — KAS Studio trust & verified partner badge. */
export function IconShield(props) {
  return (
    <Svg {...props}>
      <path d="M12 3l7.5 3.2v5.4c0 4.8-3.1 8.2-7.5 9.9-4.4-1.7-7.5-5.1-7.5-9.9V6.2L12 3z" />
      <path d="M9 12.2l2 2 4.2-4.2" />
    </Svg>
  );
}

/* ─── Sport Vector Glyphs (Replaces Raw System Emojis) ────────────── */

export function SportIcon({ sport = 'bola', size = 15, ...rest }) {
  const key = String(sport || 'bola').toLowerCase();
  switch (key) {
    case 'basket':
    case 'nba':
      return (
        <Svg size={size} {...rest}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.6 12h16.8M12 3.6v16.8" />
          <path d="M6.2 6.2c2.8 2.4 2.8 9.2 0 11.6M17.8 6.2c-2.8 2.4-2.8 9.2 0 11.6" />
        </Svg>
      );
    case 'badminton':
      return (
        <Svg size={size} {...rest}>
          <circle cx="7.5" cy="16.5" r="3" />
          <path d="M9.8 14.2L19 5M9.2 13.5L14.5 4.5M10.5 14.8L19.5 9.5" />
        </Svg>
      );
    case 'mlbb':
    case 'esports':
      return (
        <Svg size={size} {...rest}>
          <rect x="3" y="7" width="18" height="10.5" rx="4.5" />
          <path d="M7.5 12.2h3M9 10.7v3" />
          <circle cx="15.2" cy="11.2" r="0.9" fill="currentColor" />
          <circle cx="17.2" cy="13.2" r="0.9" fill="currentColor" />
        </Svg>
      );
    case 'voli':
    case 'volleyball':
      return (
        <Svg size={size} {...rest}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5c2.5 3.2 2.5 6.8 0 8.5M19.4 16.2c-3.8-.5-6.4-2.2-7.4-4.2M4.6 16.2c2.2-3 4.8-4.5 7.4-4.2" />
        </Svg>
      );
    case 'footy':
    case 'afl':
    case 'nrl':
      return (
        <Svg size={size} {...rest}>
          <ellipse cx="12" cy="12" rx="8.8" ry="5.6" transform="rotate(-35 12 12)" />
          <path d="M9.5 14.5l5-5M10.2 11.2l2.6 2.6M11.6 9.8l2.6 2.6" />
        </Svg>
      );
    case 'motogp':
      return (
        <Svg size={size} {...rest}>
          <path d="M5 4v16M5 5h13l-2.8 4.5L18 14H5" />
        </Svg>
      );
    case 'bola':
    default:
      return (
        <Svg size={size} {...rest}>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="12,8.2 15.2,10.5 14,14.2 10,14.2 8.8,10.5" />
          <path d="M12 3.5v4.7M19.8 9.2l-4.6 1.3M16.8 18.8l-2.8-4.6M7.2 18.8l2.8-4.6M4.2 9.2l4.6 1.3" />
        </Svg>
      );
  }
}

/* ─── Scoring & Interactive Mechanics ─────────────────────────────── */

export function IconStar({ filled = false, ...props }) {
  return (
    <Svg fill={filled ? 'currentColor' : 'none'} {...props}>
      <path d="M12 3.5l2.6 5.5 5.9.8-4.3 4.2 1 6-5.2-2.9-5.2 2.9 1-6-4.3-4.2 5.9-.8z" />
    </Svg>
  );
}

export function IconLock(props) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14v2.5" />
    </Svg>
  );
}

export function IconCheck(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 12.5l5 5 10-10" />
    </Svg>
  );
}

export function IconShare(props) {
  return (
    <Svg {...props}>
      <path d="M12 3.5v11" />
      <path d="M8 7l4-3.5L16 7" />
      <path d="M5.5 13v6a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-6" />
    </Svg>
  );
}

export function IconWhatsApp({ size = 20, title, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      focusable="false"
      style={{ flexShrink: 0 }}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d="M12.04 2.5c-5.23 0-9.48 4.25-9.48 9.48 0 1.67.44 3.3 1.27 4.74L2.5 21.5l4.9-1.28a9.44 9.44 0 0 0 4.64 1.2h.01c5.22 0 9.47-4.25 9.47-9.48 0-2.53-.99-4.91-2.78-6.7a9.4 9.4 0 0 0-6.7-2.74zm5.57 13.45c-.23.65-1.36 1.25-1.88 1.3-.52.05-1 .07-1.55-.1a13.6 13.6 0 0 1-2.5-1.06c-2.2-1.27-3.63-3.6-3.74-3.76-.11-.16-.9-1.24-.9-2.37 0-1.13.6-1.68.81-1.91.21-.23.46-.29.61-.29h.44c.14 0 .33-.05.51.39.19.46.64 1.6.7 1.71.05.12.09.25.01.4-.08.16-.15.26-.27.4l-.36.42c-.12.12-.24.25-.1.48.13.24.6 1 1.28 1.62.88.79 1.62 1.04 1.85 1.16.23.11.37.09.5-.06.14-.15.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.6-.17 1.25z" />
    </svg>
  );
}

export function IconCopy(props) {
  return (
    <Svg {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M15 6.5A1.5 1.5 0 0 0 13.5 5H6.5A1.5 1.5 0 0 0 5 6.5v7A1.5 1.5 0 0 0 6.5 15" />
    </Svg>
  );
}

export function IconChevronRight(props) {
  return (
    <Svg {...props}>
      <path d="M9.5 5.5l6.5 6.5-6.5 6.5" />
    </Svg>
  );
}

export function IconChevronLeft(props) {
  return (
    <Svg {...props}>
      <path d="M14.5 5.5L8 12l6.5 6.5" />
    </Svg>
  );
}

export function IconLiveDot({ size = 8, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 10"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
      {...rest}
    >
      <circle cx="5" cy="5" r="5">
        <animate
          attributeName="opacity"
          values="1;0.38;1"
          dur="1.8s"
          repeatCount="indefinite"
        />
      </circle>
    </svg>
  );
}

export function IconMoon(props) {
  return (
    <Svg {...props}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </Svg>
  );
}

export function IconSun(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
    </Svg>
  );
}
