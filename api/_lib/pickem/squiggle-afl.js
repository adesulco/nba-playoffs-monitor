/**
 * Squiggle AFL Feed Mapper — Wave 2 (APAC Australia).
 *
 * Pure, zero-dependency mapper converting Squiggle public AFL game records
 * onto Gibol's verified `public.fixtures` and `public.teams` schema.
 */

export const SQUIGGLE_USER_AGENT = 'Gibol.co (masuk@gibol.co)';

export const AFL_CLUB_TRICODES = Object.freeze({
  Adelaide: 'ADE',
  'Adelaide Crows': 'ADE',
  'Brisbane Lions': 'BRI',
  Brisbane: 'BRI',
  Carlton: 'CAR',
  Collingwood: 'COL',
  Essendon: 'ESS',
  Fremantle: 'FRE',
  Geelong: 'GEE',
  'Geelong Cats': 'GEE',
  'Gold Coast': 'GCS',
  'Gold Coast Suns': 'GCS',
  'Greater Western Sydney': 'GWS',
  GWS: 'GWS',
  'GWS Giants': 'GWS',
  Hawthorn: 'HAW',
  Melbourne: 'MEL',
  'North Melbourne': 'NTH',
  'Port Adelaide': 'PTA',
  Richmond: 'RIC',
  'St Kilda': 'STK',
  Sydney: 'SYD',
  'Sydney Swans': 'SYD',
  'West Coast': 'WCE',
  'West Coast Eagles': 'WCE',
  'Western Bulldogs': 'WBD',
  Footscray: 'WBD',
});

export const AFL_TRICODE_NAMES = Object.freeze({
  ADE: 'Adelaide Crows',
  BRI: 'Brisbane Lions',
  CAR: 'Carlton',
  COL: 'Collingwood',
  ESS: 'Essendon',
  FRE: 'Fremantle',
  GEE: 'Geelong Cats',
  GCS: 'Gold Coast Suns',
  GWS: 'GWS Giants',
  HAW: 'Hawthorn',
  MEL: 'Melbourne',
  NTH: 'North Melbourne',
  PTA: 'Port Adelaide',
  RIC: 'Richmond',
  STK: 'St Kilda',
  SYD: 'Sydney Swans',
  WCE: 'West Coast Eagles',
  WBD: 'Western Bulldogs',
});

function fnvHex(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function deterministicAflUuid(seed) {
  const s = `gibol-afl-fixture:${seed}`;
  const p1 = fnvHex(s, 0x811c9dc5);
  const p2 = fnvHex(s, 0x9e3779b9);
  const p3 = fnvHex(s, 0x85ebca6b);
  const p4 = fnvHex(s, 0xc2b2ae35);
  return `${p1}-${p2.slice(0, 4)}-5${p2.slice(5, 8)}-8${p3.slice(1, 4)}-${p3.slice(4, 8)}${p4}`;
}

export function aflMarginBand(homeScore, awayScore) {
  const diff = Math.abs(Number(homeScore || 0) - Number(awayScore || 0));
  if (diff <= 0) return null;
  if (diff <= 12) return '1-12';
  if (diff <= 24) return '13-24';
  if (diff <= 39) return '25-39';
  return '40+';
}

export function nrlMarginBand(homeScore, awayScore) {
  const diff = Math.abs(Number(homeScore || 0) - Number(awayScore || 0));
  if (diff <= 0) return null;
  if (diff <= 6) return '1-6';
  if (diff <= 12) return '7-12';
  if (diff <= 18) return '13-18';
  return '19+';
}

export function buildSquiggleUrl({ query = 'games', year = 2027 } = {}) {
  return `https://api.squiggle.com.au/?q=${encodeURIComponent(query)};year=${encodeURIComponent(String(year))}`;
}

/**
 * Extract official Top-8 AFL club tricodes (`#1..#8`) from Squiggle `standings`
 * rows (`{ rank, name }`) so `AFL-FINALS-2027` Qualifying & Elimination Finals
 * brackets (`#1v#4`, `#2v#3`, `#5v#8`, `#6v#7`) sync automatically.
 */
export function deriveAflTop8FromStandings(standings = [], { minPlayed = 18 } = {}) {
  if (!Array.isArray(standings) || standings.length < 8) return null;
  const sorted = [...standings]
    .filter((r) => r && Number.isFinite(Number(r.rank)) && Number(r.rank) >= 1 && Number(r.rank) <= 8)
    .sort((a, b) => Number(a.rank) - Number(b.rank));
  if (sorted.length < 8) return null;
  // Ignore pre-season alphabetical ladders (when Squiggle reports `played: 0`).
  if (minPlayed > 0 && sorted.some((r) => Number(r.played || 0) < minPlayed)) {
    return null;
  }
  const codes = [];
  for (const row of sorted.slice(0, 8)) {
    const code = AFL_CLUB_TRICODES[String(row.name || '').trim()];
    if (!code || codes.includes(code)) return null;
    codes.push(code);
  }
  return codes.length === 8 ? codes : null;
}

/**
 * Build a `teamOverrides` map (`__seedOrder` + 8 club metadata entries) from an
 * 8-club AFL seed order (`#1..#8`).
 */
export function buildAflTop8Overrides(top8Codes) {
  if (!Array.isArray(top8Codes) || top8Codes.length !== 8) return null;
  const overrides = { __seedOrder: [...top8Codes] };
  top8Codes.forEach((code, idx) => {
    overrides[code] = {
      code,
      name: AFL_TRICODE_NAMES[code] || code,
      seed: `#${idx + 1}`,
    };
  });
  return overrides;
}

export function mapSquiggleRound(game, finalsOnly = true) {
  const isFinal = Number(game?.is_final || 0);
  const rname = String(game?.roundname || '').toLowerCase();
  if (finalsOnly && isFinal <= 0 && !rname.includes('final')) return null;

  if (isFinal >= 5 || rname.includes('grand final')) return { stage: 'final', matchday: 4 };
  if (isFinal === 4 || rname.includes('preliminary')) return { stage: 'SF', matchday: 3 };
  if (isFinal === 3 || rname.includes('semi')) return { stage: 'QF', matchday: 2 };
  if (isFinal === 1 || isFinal === 2 || rname.includes('qualifying') || rname.includes('elimination')) {
    return { stage: 'R16', matchday: 1 };
  }
  return { stage: 'regular', matchday: Number(game?.round) || 1 };
}

export function mapSquiggleGame(game, { league = 'AFL-FINALS-2027', season = '2027', finalsOnly = true } = {}) {
  if (!game || typeof game !== 'object') return null;
  const roundInfo = mapSquiggleRound(game, finalsOnly);
  if (!roundInfo) return null;

  const homeTri = AFL_CLUB_TRICODES[String(game.hteam || '').trim()];
  const awayTri = AFL_CLUB_TRICODES[String(game.ateam || '').trim()];
  if (!homeTri || !awayTri) return null;

  const kickoffIso = game.unixtime
    ? new Date(Number(game.unixtime) * 1000).toISOString()
    : game.date
      ? new Date(game.date).toISOString()
      : null;
  if (!kickoffIso || Number.isNaN(Date.parse(kickoffIso))) return null;

  const completePct = Number(game.complete || 0);
  const status = completePct >= 100 ? 'final' : completePct > 0 ? 'live' : 'scheduled';
  const homeScore = completePct > 0 && game.hscore != null ? Number(game.hscore) : null;
  const awayScore = completePct > 0 && game.ascore != null ? Number(game.ascore) : null;

  let outcome = null;
  if (status === 'final' && homeScore != null && awayScore != null) {
    outcome = homeScore > awayScore ? 'H' : awayScore > homeScore ? 'A' : 'D';
  }

  return {
    id: deterministicAflUuid(`${league}:${game.id || `${roundInfo.stage}:${homeTri}:${awayTri}`}`),
    league,
    season: String(season),
    stage: roundInfo.stage,
    matchday: roundInfo.matchday,
    home_team: homeTri,
    away_team: awayTri,
    kickoff_at: kickoffIso,
    lock_at: kickoffIso,
    status,
    home_score: homeScore,
    away_score: awayScore,
    outcome,
    finalized_at: status === 'final' ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}
