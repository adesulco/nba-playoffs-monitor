/**
 * tablePredictor.js — Zero-Login Regional Standings & Ladder Predictor Engine
 * (Wave 1: Playoff Pick'Ems `/tools` + Official PL Table Predictor parity).
 *
 * Curated for Indonesia, Singapore, Australia & Global tentpoles:
 *   1. `super-league`   — BRI Super League Indonesia (18 clubs)
 *   2. `premier-league` — English Premier League (20 clubs)
 *   3. `spl`            — Singapore Premier League (8 clubs)
 *   4. `afl`            — Australian Football League Ladder (18 clubs)
 *
 * Features:
 *   - Compact 1-char-per-club base36 URL encoding (`?t=...`) for zero-DB WhatsApp sharing
 *   - Guest `localStorage` persistence (`gibol:table_pred:v1:<slug>`)
 *   - Proximity scoring (`25` exact, `19` off-by-1, `13` off-by-2, `7` off-by-3,
 *     `3` off-by-4, `1` otherwise + `+15` Champion bonus) + Superbru-style
 *     Total Distance (`totalDistance`) tiebreaker.
 */

export const TABLE_STORAGE_PREFIX = 'gibol:table_pred:v1:';

export const TABLE_PREDICTOR_ORDER = Object.freeze([
  'super-league',
  'premier-league',
  'spl',
  'afl',
]);

function makeClubs(rows) {
  return Object.freeze(
    rows.map(([code, name, city, accent]) =>
      Object.freeze({ code, name, city, accent })
    )
  );
}

export const TABLE_PREDICTORS = Object.freeze({
  'super-league': Object.freeze({
    slug: 'super-league',
    region: 'ID',
    emoji: '🇮🇩',
    season: '2026/27',
    linkedCompetition: 'LIGA1-RUNIN-2027',
    accent: '#D92D1C',
    title: Object.freeze({
      en: 'Indonesian Super League',
      id: 'BRI Super League Indonesia',
    }),
    subtitle: Object.freeze({
      en: 'Rank all 18 clubs from Champion to the 3 relegation spots.',
      id: 'Susun urutan 18 klub dari Juara sampai 3 zona degradasi.',
    }),
    zones: Object.freeze([
      {
        from: 1,
        to: 1,
        color: '#15803D',
        badge: { en: 'CHAMPION · ASIA', id: 'JUARA · ASIA' },
      },
      {
        from: 2,
        to: 4,
        color: '#1E5EFF',
        badge: { en: 'TOP 4', id: '4 BESAR' },
        cutlineAfter: { en: 'TOP 4 CHAMPIONSHIP CUT', id: 'BATAS 4 BESAR' },
      },
      {
        from: 16,
        to: 18,
        color: '#C9251A',
        badge: { en: 'RELEGATION', id: 'DEGRADASI' },
        cutlineBefore: { en: 'RELEGATION ZONE', id: 'ZONA DEGRADASI' },
      },
    ]),
    clubs: makeClubs([
      ['PSB', 'Persib Bandung', 'Bandung', '#005BAC'],
      ['PSJ', 'Persija Jakarta', 'Jakarta', '#E2231A'],
      ['PBY', 'Persebaya Surabaya', 'Surabaya', '#0E5C2F'],
      ['BOR', 'Borneo Samarinda', 'Samarinda', '#F59E0B'],
      ['BAL', 'Bali United', 'Gianyar', '#E11D2C'],
      ['DEW', 'Dewa United', 'Tangerang', '#CA8A04'],
      ['PSM', 'PSM Makassar', 'Makassar', '#B91C1C'],
      ['MLT', 'Malut United', 'Ternate', '#EA580C'],
      ['ARE', 'Arema FC', 'Malang', '#1E3A8A'],
      ['PTA', 'Persita Tangerang', 'Tangerang', '#7C2D12'],
      ['PSK', 'Persik Kediri', 'Kediri', '#7E22CE'],
      ['PSS', 'Persis Solo', 'Surakarta', '#DC2626'],
      ['MDR', 'Madura United', 'Pamekasan', '#DC2626'],
      ['BIA', 'PSBS Biak', 'Biak', '#16A34A'],
      ['SMP', 'Semen Padang FC', 'Padang', '#991B1B'],
      ['JOG', 'PSIM Yogyakarta', 'Yogyakarta', '#1E40AF'],
      ['BHY', 'Bhayangkara Surabaya', 'Surabaya', '#374151'],
      ['PJP', 'Persijap Jepara', 'Jepara', '#6D28D9'],
    ]),
  }),

  'premier-league': Object.freeze({
    slug: 'premier-league',
    region: 'GLOBAL',
    emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    season: '2026/27',
    linkedCompetition: 'EPL-RUNIN-2027',
    accent: '#38003C',
    title: Object.freeze({
      en: 'English Premier League',
      id: 'Premier League Inggris',
    }),
    subtitle: Object.freeze({
      en: 'Predict the full 1–20 table: title winner, UCL Top 4, and relegation trio.',
      id: 'Susun klasemen 1–20: juara, 4 besar Eropa, dan 3 tim degradasi.',
    }),
    zones: Object.freeze([
      {
        from: 1,
        to: 1,
        color: '#15803D',
        badge: { en: 'CHAMPION', id: 'JUARA' },
      },
      {
        from: 2,
        to: 4,
        color: '#1E5EFF',
        badge: { en: 'UCL', id: 'UCL' },
        cutlineAfter: { en: 'TOP 4 UCL CUT', id: 'BATAS 4 BESAR UCL' },
      },
      {
        from: 5,
        to: 6,
        color: '#0E7490',
        badge: { en: 'EUROPE', id: 'EROPA' },
        cutlineAfter: { en: 'EUROPEAN PLACES', id: 'BATAS ZONA EROPA' },
      },
      {
        from: 18,
        to: 20,
        color: '#C9251A',
        badge: { en: 'RELEGATION', id: 'DEGRADASI' },
        cutlineBefore: { en: 'RELEGATION ZONE', id: 'ZONA DEGRADASI' },
      },
    ]),
    clubs: makeClubs([
      ['LIV', 'Liverpool', 'Liverpool', '#C8102E'],
      ['ARS', 'Arsenal', 'London', '#EF0107'],
      ['MCI', 'Manchester City', 'Manchester', '#6CABDD'],
      ['CHE', 'Chelsea', 'London', '#034694'],
      ['NEW', 'Newcastle United', 'Newcastle', '#241F20'],
      ['AVL', 'Aston Villa', 'Birmingham', '#670E36'],
      ['TOT', 'Tottenham Hotspur', 'London', '#132257'],
      ['BHA', 'Brighton & Hove Albion', 'Brighton', '#0057B8'],
      ['MUN', 'Manchester United', 'Manchester', '#DA291C'],
      ['NFO', 'Nottingham Forest', 'Nottingham', '#DD0000'],
      ['BRE', 'Brentford', 'London', '#E30613'],
      ['FUL', 'Fulham', 'London', '#111827'],
      ['CRY', 'Crystal Palace', 'London', '#1B458F'],
      ['BOU', 'AFC Bournemouth', 'Bournemouth', '#DA291C'],
      ['EVE', 'Everton', 'Liverpool', '#003399'],
      ['LEE', 'Leeds United', 'Leeds', '#CA8A04'],
      ['SUN', 'Sunderland', 'Sunderland', '#EB172B'],
      ['IPS', 'Ipswich Town', 'Ipswich', '#3A64A3'],
      ['COV', 'Coventry City', 'Coventry', '#0284C7'],
      ['HUL', 'Hull City', 'Hull', '#D97706'],
    ]),
  }),

  spl: Object.freeze({
    slug: 'spl',
    region: 'SG',
    emoji: '🇸🇬',
    season: '2026/27',
    linkedCompetition: 'UCL-KO-2026-27',
    accent: '#DC2626',
    title: Object.freeze({
      en: 'Singapore Premier League',
      id: 'Singapore Premier League',
    }),
    subtitle: Object.freeze({
      en: 'Rank all 8 Singapore clubs across the 21-matchweek campaign.',
      id: 'Susun peringkat 8 klub Singapura sepanjang musim 21 pekan.',
    }),
    zones: Object.freeze([
      {
        from: 1,
        to: 1,
        color: '#15803D',
        badge: { en: 'CHAMPION · ACL2', id: 'JUARA · ACL2' },
      },
      {
        from: 2,
        to: 2,
        color: '#1E5EFF',
        badge: { en: 'ACL2 SPOT', id: 'TIKET ACL2' },
        cutlineAfter: { en: 'ASIAN CONTINENTAL CUT', id: 'BATAS ZONA ASIA' },
      },
    ]),
    clubs: makeClubs([
      ['LCS', 'Lion City Sailors FC', 'Bishan', '#004B87'],
      ['TAM', 'Tampines Rovers FC', 'Tampines', '#CA8A04'],
      ['GEY', 'Geylang International FC', 'Bedok', '#15803D'],
      ['BAL', 'Balestier Khalsa FC', 'Toa Payoh', '#DC2626'],
      ['HOU', 'Hougang United FC', 'Hougang', '#EA580C'],
      ['TPG', 'Tanjong Pagar United FC', 'Jurong East', '#B91C1C'],
      ['YLI', 'Young Lions FC', 'Jalan Besar', '#DC2626'],
      ['JUR', 'FC Jurong', 'Jurong', '#1E40AF'],
    ]),
  }),

  afl: Object.freeze({
    slug: 'afl',
    region: 'AU',
    emoji: '🇦🇺',
    season: '2027',
    linkedCompetition: 'NBA-Playoffs-2027',
    accent: '#0F4C81',
    title: Object.freeze({
      en: 'Australian Football League',
      id: 'Australian Football League',
    }),
    subtitle: Object.freeze({
      en: 'Predict the 18-club AFL ladder: Minor Premier, Top 4 Double Chance, and Finals Top 8.',
      id: 'Susun tangga 18 klub AFL: Minor Premier, 4 Besar Double Chance, dan Top 8 Finals.',
    }),
    zones: Object.freeze([
      {
        from: 1,
        to: 4,
        color: '#15803D',
        badge: { en: 'TOP 4 · 2× CHANCE', id: '4 BESAR · 2× NYAWA' },
        cutlineAfter: { en: 'TOP 4 DOUBLE CHANCE CUT', id: 'BATAS 4 BESAR DOUBLE CHANCE' },
      },
      {
        from: 5,
        to: 8,
        color: '#1E5EFF',
        badge: { en: 'FINALS TOP 8', id: 'FINALS TOP 8' },
        cutlineAfter: { en: 'FINALS EIGHT CUTLINE', id: 'BATAS LOLOS TOP 8 FINALS' },
      },
      {
        from: 18,
        to: 18,
        color: '#C9251A',
        badge: { en: 'WOODEN SPOON', id: 'JURU KUNCI' },
      },
    ]),
    clubs: makeClubs([
      ['SYD', 'Sydney Swans', 'Sydney', '#E1251B'],
      ['BRI', 'Brisbane Lions', 'Brisbane', '#A30046'],
      ['GEE', 'Geelong Cats', 'Geelong', '#1C3C63'],
      ['COL', 'Collingwood', 'Melbourne', '#111827'],
      ['CAR', 'Carlton', 'Melbourne', '#0E1E2D'],
      ['HAW', 'Hawthorn', 'Melbourne', '#4D2004'],
      ['GWS', 'GWS Giants', 'Western Sydney', '#F47920'],
      ['PTA', 'Port Adelaide', 'Adelaide', '#008AAB'],
      ['WBD', 'Western Bulldogs', 'Melbourne', '#014896'],
      ['FRE', 'Fremantle', 'Perth', '#2A1A54'],
      ['ESS', 'Essendon', 'Melbourne', '#CC2031'],
      ['MEL', 'Melbourne', 'Melbourne', '#0F1131'],
      ['GCS', 'Gold Coast Suns', 'Gold Coast', '#D92D1C'],
      ['STK', 'St Kilda', 'Melbourne', '#ED0F05'],
      ['ADE', 'Adelaide Crows', 'Adelaide', '#002B5C'],
      ['NME', 'North Melbourne', 'Melbourne', '#013B9F'],
      ['WCE', 'West Coast Eagles', 'Perth', '#003087'],
      ['RIC', 'Richmond', 'Melbourne', '#D97706'],
    ]),
  }),
});

export function getTablePredictor(slug) {
  return TABLE_PREDICTORS[String(slug || '').trim().toLowerCase()] || null;
}

/**
 * Resolve the natural default `/tools/:leagueSlug` table predictor for a Grup's
 * active competition (`LIGA1-*` → `super-league`, `SPL-*` → `spl`,
 * `AFL-*`/`NRL-*` → `afl`, `EPL-*`/`UCL-*` → `premier-league`).
 */
export function defaultPredictorForCompetition(competitionKey) {
  const k = String(competitionKey || '').trim().toUpperCase();
  if (k.startsWith('SPL')) return 'spl';
  if (k.startsWith('AFL') || k.startsWith('NRL')) return 'afl';
  if (k.startsWith('EPL') || k.startsWith('UCL')) return 'premier-league';
  return 'super-league';
}

export function defaultClubOrder(predictor) {
  if (!predictor?.clubs) return [];
  return predictor.clubs.map((c) => c.code);
}

export function normalizeClubOrder(predictor, rawOrder) {
  const def = defaultClubOrder(predictor);
  if (!Array.isArray(rawOrder) || rawOrder.length === 0) return def;
  const validSet = new Set(def);
  const seen = new Set();
  const out = [];
  for (const code of rawOrder) {
    const clean = String(code || '').trim().toUpperCase();
    if (validSet.has(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  for (const code of def) {
    if (!seen.has(code)) out.push(code);
  }
  return out;
}

/**
 * Immutable club reorder from `fromIndex` to `toIndex`.
 */
export function moveClubRank(order, fromIndex, toIndex) {
  if (!Array.isArray(order)) return [];
  const len = order.length;
  if (fromIndex < 0 || fromIndex >= len) return [...order];
  const clampedTo = Math.max(0, Math.min(len - 1, toIndex));
  if (fromIndex === clampedTo) return [...order];
  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(clampedTo, 0, moved);
  return next;
}

/**
 * Plausible "Spice / Upset" table shuffle — perturbs clubs within realistic
 * table bands (±4 ranks) so 1-tap shuffle creates believable hot-take tables.
 */
export function spiceShuffleOrder(predictor, rng = Math.random) {
  const base = defaultClubOrder(predictor);
  return base
    .map((code, idx) => ({
      code,
      weight: idx + (rng() * 8 - 4),
    }))
    .sort((a, b) => a.weight - b.weight)
    .map((x) => x.code);
}

/**
 * Lossless 1-char-per-club base36 URL state (`?t=10234...`) for up to 36 clubs.
 */
export function encodeTableQuery(predictor, order) {
  const def = defaultClubOrder(predictor);
  if (!def.length || def.length > 36) return '';
  const norm = normalizeClubOrder(predictor, order);
  return norm.map((code) => def.indexOf(code).toString(36)).join('');
}

export function decodeTableQuery(predictor, rawQuery) {
  const def = defaultClubOrder(predictor);
  if (!rawQuery || typeof rawQuery !== 'string' || !def.length || def.length > 36) {
    return def;
  }
  const clean = rawQuery.trim().toLowerCase();
  if (clean.length !== def.length) return def;
  const decoded = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = parseInt(clean[i], 36);
    if (Number.isNaN(idx) || idx < 0 || idx >= def.length) return def;
    decoded.push(def[idx]);
  }
  return normalizeClubOrder(predictor, decoded);
}

export function saveGuestTableOrder(slug, order) {
  const predictor = getTablePredictor(slug);
  if (!predictor || typeof localStorage === 'undefined') return;
  try {
    const norm = normalizeClubOrder(predictor, order);
    localStorage.setItem(
      `${TABLE_STORAGE_PREFIX}${predictor.slug}`,
      JSON.stringify({ order: norm, updatedAt: new Date().toISOString() }),
    );
  } catch {}
}

export function loadGuestTableOrder(slug) {
  const predictor = getTablePredictor(slug);
  if (!predictor) return [];
  if (typeof localStorage === 'undefined') return defaultClubOrder(predictor);
  try {
    const raw = localStorage.getItem(`${TABLE_STORAGE_PREFIX}${predictor.slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.order)) return null;
    return normalizeClubOrder(predictor, parsed.order);
  } catch {
    return null;
  }
}

export function zoneForRank(predictor, rank1Based) {
  if (!predictor?.zones) return null;
  for (const z of predictor.zones) {
    if (rank1Based >= z.from && rank1Based <= z.to) {
      return {
        color: z.color,
        badge: z.badge,
        cutlineAfter: rank1Based === z.to ? z.cutlineAfter || null : null,
        cutlineBefore: rank1Based === z.from ? z.cutlineBefore || null : null,
      };
    }
  }
  return null;
}

/**
 * Official PL Table Predictor proximity scoring + Superbru Total Distance (TDM)
 * tiebreaker:
 *   - Exact position (`diff = 0`): 25 pts
 *   - Off by 1 (`diff = 1`):       19 pts
 *   - Off by 2 (`diff = 2`):       13 pts
 *   - Off by 3 (`diff = 3`):        7 pts
 *   - Off by 4 (`diff = 4`):        3 pts
 *   - Off by 5+ (`diff >= 5`):      1 pt
 *   - Exact Champion (`#1` match): +15 bonus pts
 */
const PROXIMITY_LADDER = [25, 19, 13, 7, 3];

export function scoreTablePrediction(predictor, predictedOrder, officialOrder) {
  const pred = normalizeClubOrder(predictor, predictedOrder);
  const actual = normalizeClubOrder(predictor, officialOrder);
  if (!pred.length || pred.length !== actual.length) {
    return {
      total: 0,
      maxPossible: 0,
      accuracyPct: 0,
      exactHits: 0,
      nearHits: 0,
      championHit: false,
      totalDistance: 0,
      perClub: {},
    };
  }

  const actualRankByCode = new Map();
  actual.forEach((code, idx) => actualRankByCode.set(code, idx + 1));

  let baseTotal = 0;
  let exactHits = 0;
  let nearHits = 0;
  let totalDistance = 0;
  const perClub = {};

  pred.forEach((code, idx) => {
    const predRank = idx + 1;
    const actualRank = actualRankByCode.get(code) || predRank;
    const diff = Math.abs(predRank - actualRank);
    const pts = diff < PROXIMITY_LADDER.length ? PROXIMITY_LADDER[diff] : 1;
    if (diff === 0) exactHits++;
    if (diff <= 1) nearHits++;
    totalDistance += diff;
    baseTotal += pts;
    perClub[code] = { predictedRank: predRank, actualRank, diff, points: pts };
  });

  const championHit = pred[0] != null && pred[0] === actual[0];
  const championBonus = championHit ? 15 : 0;
  const total = baseTotal + championBonus;
  const maxPossible = pred.length * 25 + 15;

  return {
    total,
    maxPossible,
    accuracyPct: Math.round((total / maxPossible) * 100),
    exactHits,
    nearHits,
    championHit,
    totalDistance,
    perClub,
  };
}
