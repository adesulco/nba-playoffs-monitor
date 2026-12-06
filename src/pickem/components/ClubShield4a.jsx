/**
 * ClubShield4a.jsx — IP-Clean Procedural 2-Color Kit Shields & Dual Floodlight Mesh (v3.0.0).
 *
 * Matches Apple Sports, FotMob & Football Manager kit-shield clarity without
 * using third-party trademarked crests:
 *   - Curated authentic 2-color kit palettes + geometric shield patterns
 *     (`stripes`, `halves`, `sash`, `hoops`, `chevron`) across BRI Super League,
 *     Premier League, Champions League, SPL, AFL, NBA, M8 MLBB, BWF, & World Cup
 *   - Deterministic FNV-1a fallback palette for any ad-hoc club, player, or seed
 *   - `dualClubMeshStyle(home, away)` radial floodlight wash for match stages
 */

import { useId } from 'react';

const KNOWN_KITS = Object.freeze({
  // BRI Super League Indonesia
  'persib': ['#005BAC', '#FACC15', 'halves', 'PSB'],
  'psb': ['#005BAC', '#FACC15', 'halves', 'PSB'],
  'persija': ['#E2231A', '#F97316', 'stripes', 'PSJ'],
  'psj': ['#E2231A', '#F97316', 'stripes', 'PSJ'],
  'persebaya': ['#0E7A3E', '#FACC15', 'hoops', 'PBY'],
  'pby': ['#0E7A3E', '#FACC15', 'hoops', 'PBY'],
  'borneo': ['#F97316', '#7C2D12', 'sash', 'BOR'],
  'bor': ['#F97316', '#7C2D12', 'sash', 'BOR'],
  'bali united': ['#E11D2C', '#111827', 'stripes', 'BAL'],
  'bal': ['#E11D2C', '#111827', 'stripes', 'BAL'],
  'dewa united': ['#CA8A04', '#1F2937', 'halves', 'DEW'],
  'dew': ['#CA8A04', '#1F2937', 'halves', 'DEW'],
  'psm': ['#B91C1C', '#FFFFFF', 'sash', 'PSM'],
  'malut': ['#DC2626', '#111827', 'chevron', 'MLT'],
  'mlt': ['#DC2626', '#111827', 'chevron', 'MLT'],
  'arema': ['#1D4ED8', '#DC2626', 'stripes', 'ARE'],
  'are': ['#1D4ED8', '#DC2626', 'stripes', 'ARE'],
  'persita': ['#7E22CE', '#F472B6', 'sash', 'PTA'],
  'pta': ['#7E22CE', '#F472B6', 'sash', 'PTA'],
  'persik': ['#7E22CE', '#FACC15', 'hoops', 'PSK'],
  'psk': ['#7E22CE', '#FACC15', 'hoops', 'PSK'],
  'persis': ['#DC2626', '#991B1B', 'halves', 'PSS'],
  'pss': ['#DC2626', '#991B1B', 'halves', 'PSS'],
  'madura': ['#DC2626', '#FFFFFF', 'hoops', 'MDR'],
  'mdr': ['#DC2626', '#FFFFFF', 'hoops', 'MDR'],
  'psbs': ['#0284C7', '#FACC15', 'sash', 'BIA'],
  'bia': ['#0284C7', '#FACC15', 'sash', 'BIA'],
  'semen padang': ['#B91C1C', '#FACC15', 'chevron', 'SMP'],
  'smp': ['#B91C1C', '#FACC15', 'chevron', 'SMP'],
  'psim': ['#1E40AF', '#FFFFFF', 'stripes', 'JOG'],
  'jog': ['#1E40AF', '#FFFFFF', 'stripes', 'JOG'],
  'bhayangkara': ['#EAB308', '#1F2937', 'halves', 'BHY'],
  'bhy': ['#EAB308', '#1F2937', 'halves', 'BHY'],
  'persijap': ['#DC2626', '#FFFFFF', 'stripes', 'PJP'],
  'pjp': ['#DC2626', '#FFFFFF', 'stripes', 'PJP'],

  // Premier League & UCL
  'liverpool': ['#C8102E', '#F6EB61', 'halves', 'LIV'],
  'liv': ['#C8102E', '#F6EB61', 'halves', 'LIV'],
  'arsenal': ['#EF0107', '#FFFFFF', 'halves', 'ARS'],
  'ars': ['#EF0107', '#FFFFFF', 'halves', 'ARS'],
  'manchester city': ['#6CABDD', '#1C2C5B', 'sash', 'MCI'],
  'man city': ['#6CABDD', '#1C2C5B', 'sash', 'MCI'],
  'mci': ['#6CABDD', '#1C2C5B', 'sash', 'MCI'],
  'chelsea': ['#034694', '#DBA111', 'chevron', 'CHE'],
  'che': ['#034694', '#DBA111', 'chevron', 'CHE'],
  'manchester united': ['#DA291C', '#FBE122', 'halves', 'MUN'],
  'man utd': ['#DA291C', '#FBE122', 'halves', 'MUN'],
  'mun': ['#DA291C', '#FBE122', 'halves', 'MUN'],
  'newcastle': ['#241F20', '#FFFFFF', 'stripes', 'NEW'],
  'new': ['#241F20', '#FFFFFF', 'stripes', 'NEW'],
  'aston villa': ['#670E36', '#95BFE5', 'halves', 'AVL'],
  'avl': ['#670E36', '#95BFE5', 'halves', 'AVL'],
  'tottenham': ['#132257', '#FFFFFF', 'halves', 'TOT'],
  'spurs': ['#132257', '#FFFFFF', 'halves', 'TOT'],
  'tot': ['#132257', '#FFFFFF', 'halves', 'TOT'],
  'brighton': ['#0057B8', '#FFFFFF', 'stripes', 'BHA'],
  'bha': ['#0057B8', '#FFFFFF', 'stripes', 'BHA'],
  'nottingham': ['#DD0000', '#FFFFFF', 'sash', 'NFO'],
  'nfo': ['#DD0000', '#FFFFFF', 'sash', 'NFO'],
  'real madrid': ['#FEBE10', '#1E3A8A', 'sash', 'RMA'],
  'rma': ['#FEBE10', '#1E3A8A', 'sash', 'RMA'],
  'barcelona': ['#A50044', '#004D98', 'stripes', 'BAR'],
  'bar': ['#A50044', '#004D98', 'stripes', 'BAR'],
  'bayern': ['#DC052D', '#FFFFFF', 'chevron', 'BAY'],
  'inter': ['#010E80', '#111827', 'stripes', 'INT'],
  'psg': ['#004170', '#DA291C', 'stripes', 'PSG'],
  'dortmund': ['#FDE100', '#111827', 'hoops', 'BVB'],
  'atletico': ['#CB3524', '#FFFFFF', 'stripes', 'ATM'],
  'milan': ['#FB090B', '#111827', 'stripes', 'ACM'],

  // Singapore Premier League
  'lion city': ['#0033A0', '#FFFFFF', 'sash', 'LCS'],
  'lcs': ['#0033A0', '#FFFFFF', 'sash', 'LCS'],
  'tampines': ['#FACC15', '#111827', 'halves', 'TAM'],
  'albirex': ['#F97316', '#1D4ED8', 'stripes', 'ALB'],
  'geylang': ['#059669', '#FFFFFF', 'hoops', 'GEY'],
  'hougang': ['#EA580C', '#1E293B', 'chevron', 'HOU'],
  'balestier': ['#DC2626', '#FFFFFF', 'halves', 'BAL'],

  // AFL & NRL
  'collingwood': ['#111827', '#FFFFFF', 'stripes', 'COL'],
  'sydney': ['#E1251B', '#FFFFFF', 'chevron', 'SYD'],
  'brisbane': ['#7C0A02', '#0055A4', 'hoops', 'BRI'],
  'carlton': ['#031A29', '#FFFFFF', 'sash', 'CAR'],
  'geelong': ['#1C3C63', '#FFFFFF', 'hoops', 'GEE'],
  'essendon': ['#CC2031', '#111827', 'sash', 'ESS'],
  'melbourne': ['#DE0316', '#0F1A3C', 'chevron', 'MEL'],
  'hawthorn': ['#4D2004', '#FBBF24', 'stripes', 'HAW'],
  'fremantle': ['#2A0D54', '#FFFFFF', 'chevron', 'FRE'],

  // NBA
  'celtics': ['#007A33', '#BA9653', 'halves', 'BOS'],
  'bos': ['#007A33', '#BA9653', 'halves', 'BOS'],
  'lakers': ['#552583', '#FDB927', 'sash', 'LAL'],
  'lal': ['#552583', '#FDB927', 'sash', 'LAL'],
  'thunder': ['#007AC1', '#EF3B24', 'chevron', 'OKC'],
  'okc': ['#007AC1', '#EF3B24', 'chevron', 'OKC'],
  'nuggets': ['#0E2240', '#FEC524', 'hoops', 'DEN'],
  'den': ['#0E2240', '#FEC524', 'hoops', 'DEN'],
  'warriors': ['#1D428A', '#FFC72C', 'sash', 'GSW'],
  'gsw': ['#1D428A', '#FFC72C', 'sash', 'GSW'],
  'knicks': ['#006BB6', '#F58426', 'halves', 'NYK'],
  'nyk': ['#006BB6', '#F58426', 'halves', 'NYK'],
  'bucks': ['#00471B', '#EEE1C6', 'stripes', 'MIL'],
  'mavericks': ['#00538C', '#B8C4CA', 'chevron', 'DAL'],
  'cavaliers': ['#860038', '#FDBB30', 'sash', 'CLE'],
  'timberwolves': ['#0C2340', '#78BE20', 'chevron', 'MIN'],

  // M8 MLBB Esports & Nations
  'onic': ['#FACC15', '#111827', 'chevron', 'ONC'],
  'rrq': ['#F59E0B', '#1F2937', 'sash', 'RRQ'],
  'liquid': ['#0EA5E9', '#1E3A8A', 'halves', 'TLI'],
  'tlid': ['#0EA5E9', '#1E3A8A', 'halves', 'TLI'],
  'evos': ['#2563EB', '#FFFFFF', 'chevron', 'EVO'],
  'selangor': ['#DC2626', '#FACC15', 'stripes', 'SRG'],
  'srg': ['#DC2626', '#FACC15', 'stripes', 'SRG'],
  'falcon': ['#10B981', '#064E3B', 'sash', 'FLC'],
  'aurora': ['#38BDF8', '#7C3AED', 'halves', 'AUR'],
  'indonesia': ['#E11D2C', '#FFFFFF', 'hoops', 'IDN'],
  'timnas': ['#E11D2C', '#FFFFFF', 'hoops', 'IDN'],
  'thailand': ['#1E3A8A', '#DC2626', 'hoops', 'THA'],
  'vietnam': ['#DA251D', '#FACC15', 'chevron', 'VIE'],
  'malaysia': ['#FACC15', '#111827', 'stripes', 'MAS'],
  'singapore': ['#EF3340', '#FFFFFF', 'halves', 'SGP'],
});

const FALLBACK_PALETTES = Object.freeze([
  ['#E03A20', '#FACC15', 'stripes'],
  ['#2563EB', '#FFFFFF', 'halves'],
  ['#059669', '#FACC15', 'hoops'],
  ['#7C3AED', '#38BDF8', 'sash'],
  ['#DC2626', '#111827', 'stripes'],
  ['#0284C7', '#FDE047', 'chevron'],
  ['#D97706', '#1F2937', 'halves'],
  ['#E11D48', '#FFFFFF', 'sash'],
  ['#1D4ED8', '#EF4444', 'stripes'],
  ['#0D9488', '#FFFFFF', 'hoops'],
  ['#9333EA', '#FACC15', 'chevron'],
  ['#B91C1C', '#93C5FD', 'halves'],
]);

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function deriveMonogram(nameOrCode = '') {
  const clean = String(nameOrCode || '').trim();
  if (!clean) return 'GBL';
  if (/^[A-Z0-9]{2,4}$/.test(clean)) return clean;
  const words = clean
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !/^(fc|sc|united|utd|city|cf|club)$/i.test(w));
  if (words.length >= 2) {
    return (words[0][0] + words[1].slice(0, 2)).toUpperCase();
  }
  const base = words[0] || clean;
  return base.slice(0, 3).toUpperCase();
}

export function resolveClubColors(nameOrCode = '', explicitAccent = null) {
  const raw = String(nameOrCode || '').trim();
  const lower = raw.toLowerCase();

  if (KNOWN_KITS[lower]) {
    const [primary, secondary, pattern, code] = KNOWN_KITS[lower];
    return {
      primary: explicitAccent || primary,
      secondary,
      pattern,
      code,
    };
  }

  for (const [needle, kit] of Object.entries(KNOWN_KITS)) {
    if (needle.length >= 4 && lower.includes(needle)) {
      const [primary, secondary, pattern, code] = kit;
      return {
        primary: explicitAccent || primary,
        secondary,
        pattern,
        code,
      };
    }
  }

  const idx = fnv1a(lower || 'gibol') % FALLBACK_PALETTES.length;
  const [primary, secondary, pattern] = FALLBACK_PALETTES[idx];
  return {
    primary: explicitAccent || primary,
    secondary,
    pattern,
    code: deriveMonogram(raw),
  };
}

function hexToRgba(hex, alpha = 0.16) {
  const clean = String(hex || '#FF5238').replace('#', '').trim();
  if (clean.length !== 6) return `rgba(255, 82, 56, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(255, 82, 56, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Radial floodlight stadium stage blending Home (top-left) and Away (top-right)
 * primary kit colors subtly over `--g4-surface`.
 */
export function dualClubMeshStyle(homeTeam, awayTeam, { alpha = 0.17 } = {}) {
  const h = resolveClubColors(homeTeam);
  const a = resolveClubColors(awayTeam);
  return {
    backgroundImage: [
      `radial-gradient(circle at 12% 18%, ${hexToRgba(h.primary, alpha)} 0%, transparent 56%)`,
      `radial-gradient(circle at 88% 18%, ${hexToRgba(a.primary, alpha)} 0%, transparent 56%)`,
    ].join(', '),
  };
}

const SHIELD_PATH =
  'M16 2.2L27.6 6.4v8.7c0 7.4-4.8 12.4-11.6 14.9C9.2 27.5 4.4 22.5 4.4 15.1V6.4L16 2.2z';

export function ClubShield4a({
  name = '',
  code = '',
  accent = null,
  size = 28,
  style,
  title,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clipId = `g4-shield-${uid}`;
  const kit = resolveClubColors(name || code, accent);
  const label = title || name || code || kit.code;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label={label}
      style={{ display: 'inline-block', flexShrink: 0, verticalAlign: 'middle', ...style }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={SHIELD_PATH} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="32" height="32" fill={kit.primary} />

        {kit.pattern === 'stripes' && (
          <>
            <rect x="7.5" y="0" width="4.2" height="32" fill={kit.secondary} fillOpacity="0.92" />
            <rect x="16" y="0" width="4.2" height="32" fill={kit.secondary} fillOpacity="0.92" />
            <rect x="24.2" y="0" width="3.5" height="32" fill={kit.secondary} fillOpacity="0.92" />
          </>
        )}

        {kit.pattern === 'halves' && (
          <rect x="16" y="0" width="16" height="32" fill={kit.secondary} fillOpacity="0.92" />
        )}

        {kit.pattern === 'hoops' && (
          <>
            <rect x="0" y="9" width="32" height="5" fill={kit.secondary} fillOpacity="0.92" />
            <rect x="0" y="18.5" width="32" height="5" fill={kit.secondary} fillOpacity="0.92" />
          </>
        )}

        {kit.pattern === 'sash' && (
          <polygon points="-2,24 24,-2 31,4 4,31" fill={kit.secondary} fillOpacity="0.92" />
        )}

        {kit.pattern === 'chevron' && (
          <path
            d="M2 10l14 9 14-9v6.2L16 25.2 2 16.2V10z"
            fill={kit.secondary}
            fillOpacity="0.92"
          />
        )}

        {/* Specular stadium floodlight sheen */}
        <path d="M0 0h32v13L0 20V0z" fill="#FFFFFF" fillOpacity="0.12" />
        {/* Center dark pill for crisp monogram contrast */}
        <rect x="6.5" y="10.8" width="19" height="9.8" rx="4.9" fill="#07090E" fillOpacity="0.76" />
        <text
          x="16"
          y="17.6"
          textAnchor="middle"
          fill="#F8FAFC"
          fontFamily="Space Grotesk, system-ui, sans-serif"
          fontWeight="700"
          fontSize="7.4"
          letterSpacing="0.04em"
        >
          {(code || kit.code).slice(0, 3).toUpperCase()}
        </text>
      </g>

      {/* Outer metallic rim */}
      <path
        d={SHIELD_PATH}
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default ClubShield4a;
