/**
 * Sport skin config — R1-5 (v0.82.0) + Wave 2 APAC Skins.
 *
 * The design contract (README §"Skin config" / canvas #5c): all sports
 * use exactly the same 6 primitives, and THIS TABLE is the only thing
 * that changes between them. If a sport needs a new layout, the pattern
 * is wrong — fix the pattern, don't fork the sport.
 *
 * Keep this sport-generic: keys are sports ('bola', 'basket', 'footy'), never
 * competitions ('AFF2026'). Competitions map to a sport via
 * skinForCompetition() so EPL, AFF, SPL, and Super League all share 'bola'.
 *
 * Named mechanics keep their Indonesian names per the voice rule
 * (Tebak Skor, jagoan/★, colek) in both locales.
 */

import { COMPETITIONS } from './competitions.js';

export const SPORT_SKINS = {
  bola: {
    key: 'bola',
    label: 'Bola',
    emoji: '⚽',
    accent: 'var(--g4-sport-bola)',
    accentHex: '#D92D1C',
    eventUnit: { en: 'Match', id: 'Pertandingan' },
    // Primary pick: 1 / X / 2 — football draws, so three ways.
    primaryPick: '1X2',
    primaryLabels: [
      { value: 'H', short: '1' },
      { value: 'D', short: 'X' },
      { value: 'A', short: '2' },
    ],
    allowDraw: true,
    // Bonus picks: exact score ships now; scorer props are R6-parked.
    bonusPicks: [
      { key: 'exact_score', label: { en: 'Exact score', id: 'Skor akhir' }, shipped: true },
      { key: 'first_scorer', label: { en: 'First scorer', id: 'Pencetak gol' }, shipped: false },
    ],
    lockVerb: { en: 'Kick-off', id: 'Kick-off' },
    rhythm: { en: 'Weekly (EPL / SPL / Super League) · tournament', id: 'Mingguan (EPL / SPL / Super League) · turnamen' },
    // Live tile: minute + score.
    liveTile: 'minute',
  },
  basket: {
    key: 'basket',
    label: 'Basket',
    emoji: '🏀',
    accent: 'var(--g4-sport-basket)',
    accentHex: '#E07B00',
    eventUnit: { en: 'Game', id: 'Game' },
    // No draws in basketball — two ways, shown as team codes.
    primaryPick: 'WL',
    primaryLabels: [
      { value: 'H', short: 'W' },
      { value: 'A', short: 'L' },
    ],
    allowDraw: false,
    bonusPicks: [
      { key: 'point_diff', label: { en: 'Point margin', id: 'Selisih poin' }, shipped: true },
      { key: 'top_scorer', label: { en: 'Top scorer', id: 'Top scorer' }, shipped: false },
    ],
    lockVerb: { en: 'Tip-off', id: 'Tip-off' },
    rhythm: { en: 'Nightly, WIB morning', id: 'Nightly, pagi WIB' },
    liveTile: 'quarter',
  },
  motogp: {
    key: 'motogp',
    label: 'MotoGP',
    emoji: '🏍',
    accent: 'var(--g4-sport-motogp)',
    accentHex: '#1E3FBB',
    eventUnit: { en: 'Race', id: 'Race' },
    // A 20+ rider grid: the pick is a podium order, not a 2-way outcome.
    primaryPick: 'podium',
    primaryLabels: [],
    allowDraw: false,
    bonusPicks: [
      { key: 'pole', label: { en: 'Pole', id: 'Pole' }, shipped: false },
      { key: 'fastest_lap', label: { en: 'Fastest lap', id: 'Fastest lap' }, shipped: false },
      { key: 'dnf', label: { en: 'DNF', id: 'DNF' }, shipped: false },
    ],
    lockVerb: { en: 'Lights out', id: 'Lights out' },
    rhythm: { en: 'Biweekly, Sunday afternoon', id: '2-mingguan, Minggu sore' },
    liveTile: 'lap',
  },
  voli: {
    key: 'voli',
    label: 'Voli',
    emoji: '🏐',
    accent: 'var(--g4-sport-voli)',
    accentHex: '#7A2E8E',
    eventUnit: { en: 'Match', id: 'Pertandingan' },
    primaryPick: 'WL',
    primaryLabels: [
      { value: 'H', short: '1' },
      { value: 'A', short: '2' },
    ],
    allowDraw: false,
    bonusPicks: [
      { key: 'set_count', label: { en: 'Set score (3-0 / 3-1 / 3-2)', id: 'Skor set (3-0 / 3-1 / 3-2)' }, shipped: true },
    ],
    lockVerb: { en: 'First serve', id: 'Servis pertama' },
    rhythm: { en: 'Proliga Final Four · Bo5', id: 'Final Four Proliga · Bo5' },
    liveTile: 'set',
  },
  mlbb: {
    key: 'mlbb',
    label: 'Esports',
    emoji: '🎮',
    accent: 'var(--g4-sport-mlbb)',
    accentHex: '#C81E3A',
    eventUnit: { en: 'Series', id: 'Seri' },
    primaryPick: 'WL',
    primaryLabels: [
      { value: 'H', short: '1' },
      { value: 'A', short: '2' },
    ],
    allowDraw: false,
    bonusPicks: [
      { key: 'series_score', label: { en: 'Series score', id: 'Skor seri' }, shipped: true },
    ],
    lockVerb: { en: 'Draft lock', id: 'Draft terkunci' },
    rhythm: { en: 'Double-elim bracket · Bo5 / Bo7', id: 'Bagan double-elim · Bo5 / Bo7' },
    liveTile: 'game',
  },
  badminton: {
    key: 'badminton',
    label: 'Bulu Tangkis',
    emoji: '🏸',
    accent: 'var(--g4-sport-badminton)',
    accentHex: '#1F7A3D',
    eventUnit: { en: 'Match', id: 'Partai' },
    primaryPick: 'WL',
    primaryLabels: [
      { value: 'H', short: '1' },
      { value: 'A', short: '2' },
    ],
    allowDraw: false,
    bonusPicks: [
      { key: 'set_score', label: { en: 'Game score (2-0 / 2-1)', id: 'Skor gim (2-0 / 2-1)' }, shipped: true },
    ],
    lockVerb: { en: 'First serve', id: 'Servis pertama' },
    rhythm: { en: 'BWF Knockout · R16 to Final', id: 'Fase Gugur BWF · 16 Besar ke Final' },
    liveTile: 'set',
  },
  footy: {
    key: 'footy',
    label: 'Footy',
    emoji: '🏉',
    accent: 'var(--g4-sport-footy)',
    accentHex: '#0F4C81',
    eventUnit: { en: 'Match', id: 'Laga' },
    primaryPick: 'WL',
    primaryLabels: [
      { value: 'H', short: '1' },
      { value: 'A', short: '2' },
    ],
    allowDraw: false,
    bonusPicks: [
      { key: 'point_diff', label: { en: 'Winning margin', id: 'Selisih poin' }, shipped: true },
    ],
    lockVerb: { en: 'First bounce', id: 'Mulai laga' },
    rhythm: { en: 'Top-8 Finals · Sep–Oct', id: 'Finals Top-8 · Sep–Okt' },
    liveTile: 'quarter',
  },
};

/** Competition key → sport skin key — read from the registry (doc 17 §2.1). */
const COMPETITION_SPORT = Object.fromEntries(
  Object.values(COMPETITIONS).map((c) => [c.key, c.sportKey]),
);

export const DEFAULT_SKIN = 'bola';

/** Resolve a skin from a sport key; never returns undefined. */
export function skin(sportKey) {
  return SPORT_SKINS[sportKey] || SPORT_SKINS[DEFAULT_SKIN];
}

/**
 * Resolve a skin from a Pick'em competition key. Falls back through the
 * competition's own `sport` field, then to Bola — so a competition added
 * to the registry without a mapping here still renders coherently.
 */
export function skinForCompetition(competitionKey, competition) {
  const direct = COMPETITION_SPORT[competitionKey];
  if (direct) return skin(direct);
  const s = competition?.sport;
  if (s === 'nba' || s === 'basket') return skin('basket');
  if (s === 'motogp') return skin('motogp');
  if (s === 'esports' || s === 'mlbb') return skin('mlbb');
  if (s === 'badminton') return skin('badminton');
  if (s === 'volleyball' || s === 'voli') return skin('voli');
  if (s === 'footy' || s === 'afl' || s === 'nrl') return skin('footy');
  return skin(DEFAULT_SKIN);
}

/** Pick a localized string out of a { en, id } skin field. */
export function skinText(field, lang) {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return lang === 'id' ? (field.id ?? field.en) : (field.en ?? field.id);
}
