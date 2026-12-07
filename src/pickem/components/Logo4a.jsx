/**
 * Gibol — Official Vector Brand Mark, Wordmark & Subtle Bottom Footer Signature (v3.1.0).
 *
 * Brand hierarchy rule:
 *   - Header, masthead, and hero lead 100% with the standalone Gibol brand (`gibol.`).
 *   - `TinyKasStudioMark` is reserved strictly for the subtle bottom-of-page studio signature
 *     (matching Survei Bontot, Deep Bench, Pung Mahjong, and Tanggal Tua).
 */

export const TAGLINE = 'Tebak Skor · Bagan Playoff · Grup WA.';
export const TAGLINE_EN = 'Match Picks · Playoff Brackets · Friend Pools.';

// Official KAS Studio vector monogram paths — reserved strictly for tiny footer micro-attribution.
const KAS_K_PATH =
  'M 0 11 L 174 11 L 174 217 L 284 11 L 484 11 L 336 253 L 387 330 L 318 502 L 291 502 L 174 300 L 174 502 L 0 502 Z';
const KAS_A_TILE_PATH =
  'M 558 11 L 723 11 L 908 502 L 719 502 L 642 252 L 560 502 L 377 502 L 406 420 C 444 334 516 246 605 196 L 659 227 L 659 165 L 605 134 L 605 168 C 542 184 498 214 468 252 Z M 668 149 L 614 118 L 668 87 L 722 118 Z M 677 165 L 731 134 L 731 196 L 677 227 Z';
const KAS_S_PATH =
  'M 1095.0 0.0 C 1108.3 -0.2 1123.0 0.2 1138.0 2.0 C 1153.0 3.8 1169.5 6.8 1185.0 11.0 C 1200.5 15.2 1217.3 21.3 1231.0 27.0 C 1244.7 32.7 1269.8 20.7 1267.0 45.0 L 1214.0 173.0 C 1197.7 190.0 1183.7 153.3 1169.0 147.0 C 1154.3 140.7 1137.3 137.0 1126.0 135.0 C 1114.7 133.0 1107.0 134.5 1101.0 135.0 C 1095.0 135.5 1094.0 135.8 1090.0 138.0 C 1086.0 140.2 1079.7 145.2 1077.0 148.0 C 1074.3 150.8 1074.0 152.0 1074.0 155.0 C 1074.0 158.0 1073.5 162.0 1077.0 166.0 C 1080.5 170.0 1086.7 175.0 1095.0 179.0 C 1103.3 183.0 1113.3 186.3 1127.0 190.0 C 1140.7 193.7 1162.0 196.2 1177.0 201.0 C 1192.0 205.8 1205.5 211.7 1217.0 219.0 C 1228.5 226.3 1237.7 234.5 1246.0 245.0 C 1254.3 255.5 1262.3 270.7 1267.0 282.0 C 1271.7 293.3 1272.8 301.7 1274.0 313.0 C 1275.2 324.3 1275.7 336.3 1274.0 350.0 C 1272.3 363.7 1267.3 383.8 1264.0 395.0 C 1260.7 406.2 1258.5 409.2 1254.0 417.0 C 1249.5 424.8 1246.7 431.7 1237.0 442.0 C 1227.3 452.3 1207.7 470.2 1196.0 479.0 C 1184.3 487.8 1175.8 490.8 1167.0 495.0 C 1158.2 499.2 1153.0 501.2 1143.0 504.0 C 1133.0 506.8 1118.8 510.2 1107.0 512.0 C 1095.2 513.8 1085.7 514.8 1072.0 515.0 C 1058.3 515.2 1039.7 514.5 1025.0 513.0 C 1010.3 511.5 998.2 509.3 984.0 506.0 C 969.8 502.7 956.5 499.3 940.0 493.0 C 923.5 486.7 887.3 496.5 885.0 468.0 L 926.0 322.0 C 940.2 302.3 957.2 342.8 970.0 350.0 C 982.8 357.2 994.0 361.5 903.0 365.0 C 1012.0 368.5 1013.7 369.8 1024.0 371.0 C 1034.3 372.2 1056.2 372.7 1065.0 372.0 C 1073.8 371.3 1073.3 369.8 1077.0 367.0 C 1080.7 364.2 1085.3 359.2 1087.0 355.0 C 1088.7 350.8 1089.0 346.2 1087.0 342.0 C 1085.0 337.8 1080.5 333.5 1075.0 330.0 C 1069.5 326.5 1066.5 324.5 1054.0 321.0 C 1041.5 317.5 1013.2 312.5 1000.0 309.0 C 986.8 305.5 983.8 304.2 975.0 300.0 C 966.2 295.8 954.8 289.5 947.0 284.0 C 939.2 278.5 933.5 273.0 928.0 267.0 C 922.5 261.0 918.2 255.2 914.0 248.0 C 909.8 240.8 905.8 233.0 903.0 224.0 C 900.2 215.0 898.0 204.5 897.0 194.0 C 896.0 183.5 896.0 172.2 897.0 161.0 C 898.0 149.8 899.8 138.0 903.0 127.0 C 906.2 116.0 911.0 104.5 916.0 95.0 C 921.0 85.5 926.2 78.2 933.0 70.0 C 939.8 61.8 948.7 53.0 957.0 46.0 C 965.3 39.0 971.5 34.0 983.0 28.0 C 994.5 22.0 1013.5 14.2 1026.0 10.0 C 1038.5 5.8 1046.5 4.7 1058.0 3.0 C 1069.5 1.3 1081.7 0.2 1095.0 0.0 Z';

/** Subtle KAS Studio vector monogram strictly for bottom-of-page footer signature. */
export function TinyKasStudioMark({ height = 10, fill = 'currentColor', style }) {
  const width = Math.round((height * 1275) / 518);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 1275 518"
      fill="none"
      aria-label="KAS Studio"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      <path d={KAS_K_PATH} fill={fill} />
      <path d={KAS_A_TILE_PATH} fill={fill} />
      <path d={KAS_S_PATH} fill={fill} />
    </svg>
  );
}

/** Standalone geometric SVG crest mark (byte-faithful to official Gibol brand mark). */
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
      <path
        d="M16 5.5v21"
        stroke="#FFFFFF"
        strokeOpacity="0.07"
        strokeWidth="1"
      />
      <path
        d="M21.4 10.6A7.6 7.6 0 1 0 23.6 16.2H17"
        stroke="#FFFFFF"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.2" cy="10.2" r="2.65" fill="#FF5238" />
    </svg>
  );
}

/**
 * Primary Gibol Logo component — pure Gibol identity, zero publisher badge in header/nav.
 */
export default function Logo4a({
  size = 14,
  markOnly = false,
  as: Tag = 'div',
  style,
  ...rest
}) {
  // Ignore legacy `showKasBadge` prop if passed by older call sites so header always stays 100% Gibol.
  const { showKasBadge: _ignored, ...cleanRest } = rest;
  const iconPx = size <= 16 ? Math.round(size * 2.1) : Math.round(size * 1.45);
  const wordPx = Math.max(16, Math.round(iconPx * 0.68));

  return (
    <Tag
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(8, Math.round(iconPx * 0.28)),
        verticalAlign: 'middle',
        ...style,
      }}
      {...cleanRest}
    >
      <GibolMark size={iconPx} />
      {!markOnly && (
        <span
          style={{
            fontFamily: 'var(--g4-font-display)',
            fontWeight: 800,
            fontSize: wordPx,
            letterSpacing: '-0.045em',
            lineHeight: 1,
            color: 'var(--g4-text)',
          }}
        >
          gibol
          <span style={{ color: 'var(--g4-scarlet-soft, var(--g4-scarlet))' }}>.</span>
        </span>
      )}
    </Tag>
  );
}

/** Full Gibol brand lockup (footer / standalone auth & invite headers). */
export function LogoLockup({ size = 24, lang = 'id', style }) {
  const iconPx = Math.max(34, Math.round(size * 1.45));
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, ...style }}>
      <GibolMark size={iconPx} />
      <div style={{ textAlign: 'left' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span
            style={{
              fontFamily: 'var(--g4-font-display)',
              fontWeight: 800,
              fontSize: Math.round(iconPx * 0.64),
              letterSpacing: '-0.045em',
              lineHeight: 1,
              color: 'var(--g4-text)',
            }}
          >
            gibol<span style={{ color: 'var(--g4-scarlet-soft, var(--g4-scarlet))' }}>.co</span>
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
          {lang === 'en' ? TAGLINE_EN : TAGLINE}
        </div>
      </div>
    </div>
  );
}
