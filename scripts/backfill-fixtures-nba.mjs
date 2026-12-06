#!/usr/bin/env node
/**
 * NBA Playoffs fixtures backfill — ships v0.79.1.
 *
 * Pulls the next ${WINDOW_DAYS} days of ESPN NBA scoreboard data and
 * UPSERTs into public.fixtures so the Pick'em UI has something to render.
 * Idempotent: each fixture's primary-key UUID is deterministically derived
 * from the ESPN event ID (SHA1 → UUIDv5 format), so re-running this script
 * updates existing rows instead of creating duplicates.
 *
 * What it does NOT do:
 *   - It does NOT score the fixtures (pickem_score_fixture RPC handles that
 *     separately, triggered when the score endpoint is called).
 *   - It does NOT touch the teams table — assumes the 30 NBA tricodes are
 *     already seeded (verified 2026-05-25: SELECT count(*) WHERE league='NBA'
 *     returned 30).
 *   - It does NOT pull regular-season games — postseason only. Filtered via
 *     ESPN's `season.type === 3` (post-season slug).
 *
 * Usage:
 *   # Pull live env from Vercel first if .env.production.fresh is stale
 *   npx vercel env pull .env.production.fresh --environment=production
 *
 *   # Dry run — print what would be upserted, don't write
 *   node scripts/backfill-fixtures-nba.mjs --dry-run
 *
 *   # Real run
 *   node scripts/backfill-fixtures-nba.mjs
 *
 *   # Custom window (default 14 days, max 30)
 *   WINDOW_DAYS=21 node scripts/backfill-fixtures-nba.mjs
 *
 * Env required:
 *   SUPABASE_SERVICE_ROLE_KEY — read from .env.production.fresh (or
 *                               .env.production.local, or set inline).
 *                               Service-role bypasses RLS, which we need
 *                               because Pick'em fixtures have no public-write
 *                               policy and shouldn't.
 *
 * Schema dependency: this script targets the columns defined in migration
 *   0015_pickem_match_prediction.sql:
 *     id (uuid PK) | league | season | stage | matchday | home_team |
 *     away_team | kickoff_at | lock_at | status | home_score | away_score |
 *     outcome | finalized_at
 *
 * Stage + matchday derivation (NBA postseason):
 *   ESPN's `notes[0].headline` shape:
 *     "1st Round - Game 1"
 *     "Conf. Semis - Game 3"     or  "East Semis - Game 3"
 *     "East Finals - Game 4"     or  "West Finals - Game 4"
 *     "NBA Finals - Game 2"
 *   → stage   = R1 / CSF / CF / F
 *   → matchday = 1 / 2 / 3 / 4 (round number, matches Pick'em §5 cadence
 *     groupings for Jagoan + Survivor scope)
 *
 * Outcome derivation: NBA has no draws, so outcome is H or A based on the
 * higher score. Schema check constraint `outcome in ('H','D','A')` accepts
 * H/D/A; we never emit D for NBA.
 *
 * Komdigi-aware: this script writes p_home / p_draw / p_away as NULL —
 * the futures-odds provider was removed in v0.79.0 and the schema accepts
 * (null,null,null) per the all-or-none check constraint. Pick'em scoring
 * still works (the upset multiplier just defaults to 1.0 when p_* is null;
 * see migration 0015 §7.2 RPC body).
 */

import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { syncTopologyFromFixtures } from '../api/_lib/pickem/espn-bracket-sync.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');

// ─── Env loading ────────────────────────────────────────────────────────────
// Prefer .env.production.fresh (just-pulled from Vercel) over the stale
// .env.production.local. Both have the same shape; the `fresh` variant is
// what `npx vercel env pull` produces.
function loadEnv() {
  const candidates = ['.env.production.fresh', '.env.production.local', '.env.local'];
  for (const name of candidates) {
    const p = join(REPO_ROOT, name);
    if (!existsSync(p)) continue;
    const raw = readFileSync(p, 'utf8');
    const lines = raw.split('\n');
    for (const line of lines) {
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      // Strip surrounding double quotes (Vercel CLI output format)
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
      // Don't override pre-set env (CLI > file)
      if (!process.env[k] && v) process.env[k] = v;
    }
    console.log(`[env] loaded ${name}`);
    break;
  }
}
loadEnv();

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://egzacjfbmgbcwhtvqixc.supabase.co';
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_ROLE) {
  console.error('FATAL: SUPABASE_SERVICE_ROLE_KEY not set');
  console.error('Run: npx vercel env pull .env.production.fresh --environment=production');
  process.exit(1);
}

const DRY_RUN = process.argv.includes('--dry-run');
const WINDOW_DAYS = Math.min(30, parseInt(process.env.WINDOW_DAYS || '14', 10));
// v0.79.3 — also walk a small lookback window so games that finalized
// since the last run pick up scores + outcome. 3 days back is enough
// for NBA (no game stays in 'live' or 'scheduled' longer than that
// without ESPN's status flipping to 'post'). Tunable via env if needed.
const LOOKBACK_DAYS = Math.min(14, parseInt(process.env.LOOKBACK_DAYS || '7', 10));
// ─── Registry (doc 17 §2.1) ─────────────────────────────────────────────────
// --competition picks the row (default: the first active basket row). The
// row carries the ESPN season type (2 regular, 3 postseason), the week
// anchor for regular-season "pekan" matchdays, and the tricode overrides.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REGISTRY = require('../src/pickem/competitions.json');
function argValue(flag) { const i = process.argv.indexOf(flag); return i !== -1 ? process.argv[i + 1] : null; }
const COMP_KEY = argValue('--competition')
  || REGISTRY.activeFeeds.find((k) => REGISTRY.competitions[k]?.sport === 'basket')
  || 'NBA-Playoffs-2026';
const COMP = REGISTRY.competitions[COMP_KEY];
if (!COMP || COMP.feed?.code !== 'nba') {
  console.error(`FATAL: --competition must be an NBA registry row. Known: ${Object.keys(REGISTRY.competitions).join(', ')}`);
  process.exit(1);
}
const LEAGUE_KEY = COMP.key;
const SEASON = COMP.season;
const SEASON_TYPE = COMP.feed.seasonType || 3;          // 2 regular · 3 postseason
const TEAMS_LEAGUE = COMP.teamsLeagueKey || 'NBA';
const WEEK_ANCHOR = COMP.rounds?.startsAt ? Date.parse(COMP.rounds.startsAt) : null;
console.log(`[nba] competition=${LEAGUE_KEY} season=${SEASON} seasonType=${SEASON_TYPE}`);

// ─── Deterministic UUID from ESPN event ID ─────────────────────────────────
// SHA1-based v5 UUID, namespaced to 'gibol-nba-fixture:' so the same ESPN
// event ID always maps to the same Supabase row UUID across runs.
function deterministicUuid(espnEventId) {
  const hash = createHash('sha1')
    .update(`gibol-nba-fixture:${espnEventId}`)
    .digest('hex');
  // Format as a UUIDv5: 8-4-4-4-12 with version nibble = 5, variant = 8/9/a/b
  const versionNibble = '5';
  const variantNibble = ((parseInt(hash[16], 16) & 0x3) | 0x8).toString(16);
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    versionNibble + hash.slice(13, 16),
    variantNibble + hash.slice(17, 20),
    hash.slice(20, 32),
  ].join('-');
}

// ─── ESPN tricode → DB tricode normalizer ──────────────────────────────────
// ESPN's NBA scoreboard returns 2-letter codes for a few teams while our
// teams table uses the canonical 3-letter NBA abbreviation everywhere.
// Verified mismatches as of 2026-05-25 by diffing ESPN scoreboard output
// against `SELECT tricode FROM teams WHERE league='NBA'`.
const ESPN_TO_DB_TRICODE = COMP.feed.tricodeOverrides || {
  SA: 'SAS', NY: 'NYK', NO: 'NOP', GS: 'GSW', WSH: 'WAS', UTAH: 'UTA',
};
function normalizeTricode(espnAbbr) {
  if (!espnAbbr) return espnAbbr;
  return ESPN_TO_DB_TRICODE[espnAbbr] || espnAbbr;
}

// ─── Stage + matchday from ESPN notes headline ──────────────────────────────
// Returns { stage, matchday, gameNumber } or null when the headline doesn't
// match a known postseason pattern (regular-season or All-Star).
function parsePostseasonHeadline(headline) {
  if (!headline) return null;
  const m = headline.match(/Game\s+(\d+)/i);
  const gameNumber = m ? parseInt(m[1], 10) : null;

  // Order matters: NBA Finals matches first because "Finals" appears
  // in both NBA Finals and Conference Finals strings.
  if (/NBA Finals/i.test(headline)) return { stage: 'F',   matchday: 4, gameNumber };
  if (/(East|West) Finals/i.test(headline)) return { stage: 'CF',  matchday: 3, gameNumber };
  if (/Conf\.?\s*Finals/i.test(headline)) return { stage: 'CF',  matchday: 3, gameNumber };
  if (/(East|West) Semis/i.test(headline)) return { stage: 'CSF', matchday: 2, gameNumber };
  if (/Conf\.?\s*Semis/i.test(headline)) return { stage: 'CSF', matchday: 2, gameNumber };
  if (/1st Round|First Round/i.test(headline)) return { stage: 'R1', matchday: 1, gameNumber };
  return null;
}

// ─── ESPN fetch ─────────────────────────────────────────────────────────────
const ESPN_BASE = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba';

function yyyymmdd(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

async function fetchEspnForDate(yyyymmddStr) {
  const url = `${ESPN_BASE}/scoreboard?dates=${yyyymmddStr}`;
  let res = await fetch(url);
  if (!res.ok) { await new Promise((r) => setTimeout(r, 2000)); res = await fetch(url); }
  if (!res.ok) throw new Error(`espn nba ${yyyymmddStr}: HTTP ${res.status}`);
  const data = await res.json();
  return data.events || [];
}

// ─── Map ESPN event → fixtures row ──────────────────────────────────────────
function regularSeasonWeek(isoDate) {
  // Monday-anchored week index from the registry's rounds.startsAt (opening
  // week). Falls back to week 1 when no anchor is configured.
  if (!WEEK_ANCHOR) return 1;
  const a = new Date(WEEK_ANCHOR);
  const dow = (a.getUTCDay() + 6) % 7;
  const monday = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() - dow);
  return Math.max(1, Math.floor((Date.parse(isoDate) - monday) / (7 * 86400000)) + 1);
}

function mapEvent(event) {
  // Filter on the registry's season type: 2 = regular season, 3 = postseason.
  if (event.season?.type !== SEASON_TYPE) return null;

  const c = event.competitions?.[0];
  if (!c) return null;

  const headline = c.notes?.[0]?.headline || '';
  let stageInfo;
  if (SEASON_TYPE === 2) {
    stageInfo = { stage: 'regular', matchday: regularSeasonWeek(event.date), gameNumber: null };
  } else {
    stageInfo = parsePostseasonHeadline(headline);
    // Play-In games have no round headline; they happen before the Pick'em
    // window opens, so they are skipped.
    if (!stageInfo) return null;
  }

  const teams = c.competitors || [];
  const home = teams.find((t) => t.homeAway === 'home') || teams[0];
  const away = teams.find((t) => t.homeAway === 'away') || teams[1];
  if (!home?.team?.abbreviation || !away?.team?.abbreviation) return null;
  // ESPN uses "TBD" for not-yet-determined matchups (NBA Finals before
  // the conference finals end). Skip — teams.tricode FK would reject it
  // anyway. We'll pick these up on a subsequent backfill run once the
  // series resolves.
  if (home.team.abbreviation === 'TBD' || away.team.abbreviation === 'TBD') return null;

  const statusState = c.status?.type?.state; // 'pre' | 'in' | 'post'
  const status = statusState === 'post' ? 'final' : statusState === 'in' ? 'live' : 'scheduled';
  const completed = c.status?.type?.completed === true;

  // Score parsing — ESPN's score field is sometimes a string, sometimes an object {value}
  function parseScore(s) {
    if (s == null) return null;
    if (typeof s === 'number') return s;
    if (typeof s === 'string' && s !== '') return parseInt(s, 10);
    if (typeof s === 'object' && s.value != null) return parseInt(s.value, 10);
    return null;
  }
  const homeScore = completed ? parseScore(home.score) : null;
  const awayScore = completed ? parseScore(away.score) : null;

  let outcome = null;
  if (completed && homeScore != null && awayScore != null) {
    outcome = homeScore > awayScore ? 'H' : 'A';
  }

  return {
    id: deterministicUuid(event.id),
    league: LEAGUE_KEY,
    season: SEASON,
    stage: stageInfo.stage,
    matchday: stageInfo.matchday,
    home_team: normalizeTricode(home.team.abbreviation),
    away_team: normalizeTricode(away.team.abbreviation),
    kickoff_at: event.date,
    lock_at: event.date, // lock at tip-off; the spec allows overriding later
    status,
    home_score: homeScore,
    away_score: awayScore,
    outcome,
    finalized_at: completed ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
    // ─── meta for logging only, stripped before upsert ────────────────────
    _espn_id: event.id,
    _headline: headline,
    _game_no: stageInfo.gameNumber,
  };
}

// ─── Teams allowlist (defensive: skip events whose tricodes don't exist) ──
async function fetchAllowedTricodes() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/teams?league=eq.${TEAMS_LEAGUE}&select=tricode`, {
    headers: { apikey: SERVICE_ROLE, Authorization: `Bearer ${SERVICE_ROLE}` },
  });
  if (!res.ok) throw new Error(`teams fetch failed: HTTP ${res.status}`);
  const rows = await res.json();
  return new Set(rows.map((r) => r.tricode));
}

// ─── PostgREST upsert ───────────────────────────────────────────────────────
async function upsertFixtures(rows) {
  if (rows.length === 0) return { inserted: 0, skipped: 0 };
  // Strip meta fields
  const payload = rows.map(({ _espn_id, _headline, _game_no, ...rest }) => rest);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/fixtures?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      'content-type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase upsert failed: HTTP ${res.status}\n${err}`);
  }
  const returned = await res.json();
  return { inserted: returned.length, skipped: 0 };
}

// ─── Score final fixtures ────────────────────────────────────────────────────
// v0.79.11 — after the UPSERT, trigger pickem_score_fixture for every
// fixture that's now `final` with an outcome. This is what makes the
// scoring loop autonomous — previously a human had to POST score-fixture
// per finished game.
//
// We call the Postgres RPC directly via PostgREST (/rest/v1/rpc/...)
// using the service-role key the script already holds — no admin token,
// no round-trip to our own API. The RPC is idempotent (migration 0015
// line 553: "Idempotent re-run overwrites prior values cleanly";
// points_cache is recomputed as a SUM, not incremented), so re-scoring
// an already-scored game every 6h is safe.
//
// The fixture must already be status='final' + outcome set — the UPSERT
// above writes both (mapEvent derives outcome H/A for completed games),
// so the RPC's not-final guard passes.
async function scoreFinalFixtures(finalRows) {
  if (finalRows.length === 0) return { scored: 0, awarded: 0, errors: 0 };
  let scored = 0;
  let awarded = 0;
  let errors = 0;
  for (const r of finalRows) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/pickem_score_fixture`, {
        method: 'POST',
        headers: {
          apikey: SERVICE_ROLE,
          Authorization: `Bearer ${SERVICE_ROLE}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ p_fixture_id: r.id }),
      });
      if (!res.ok) {
        const err = await res.text();
        console.warn(`[score] ${r.away_team}@${r.home_team} (${r.id}): HTTP ${res.status} ${err.slice(0, 120)}`);
        errors++;
        continue;
      }
      const result = await res.json();
      // RPC returns the jsonb result object: { ok, scored_count, total_awarded, ... }
      if (result?.ok === false) {
        // not_final etc. — skip silently (e.g. a fixture that flipped back).
        continue;
      }
      const sc = result?.scored_count ?? 0;
      const aw = result?.total_awarded ?? 0;
      scored += sc;
      awarded += aw;
      if (sc > 0) {
        console.log(`[score] ${r.away_team}@${r.home_team} (${r.outcome}) → ${sc} prediction(s) scored, ${aw} pts awarded`);
      }
    } catch (err) {
      console.warn(`[score] ${r.id}: ${String(err?.message || err)}`);
      errors++;
    }
  }
  return { scored, awarded, errors };
}

// ─── Main ───────────────────────────────────────────────────────────────────
async function main() {
  console.log(`[backfill] mode=${DRY_RUN ? 'DRY-RUN' : 'WRITE'} window=${WINDOW_DAYS}d league=${LEAGUE_KEY}`);

  const today = new Date();
  const dates = [];
  for (let i = -LOOKBACK_DAYS; i < WINDOW_DAYS; i++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() + i);
    dates.push(yyyymmdd(d));
  }
  console.log(`[backfill] fetching ESPN scoreboard for ${dates.length} dates: ${dates[0]} → ${dates[dates.length - 1]} (lookback=${LOOKBACK_DAYS}d, forward=${WINDOW_DAYS}d)`);

  const allowedTricodes = await fetchAllowedTricodes();
  console.log(`[backfill] allowed NBA tricodes in teams table: ${allowedTricodes.size}`);

  const eventsByDate = {};
  for (const dStr of dates) {
    eventsByDate[dStr] = await fetchEspnForDate(dStr);
  }

  // Dedupe events across the window (ESPN's date param has timezone spillover)
  const seen = new Set();
  const rows = [];
  let skippedNotPostseason = 0;
  let skippedUnparsed = 0;
  let skippedUnknownTricode = 0;
  for (const dStr of dates) {
    for (const event of eventsByDate[dStr]) {
      if (seen.has(event.id)) continue;
      seen.add(event.id);
      if (event.season?.type !== SEASON_TYPE) { skippedNotPostseason++; continue; }
      const row = mapEvent(event);
      if (!row) { skippedUnparsed++; continue; }
      if (!allowedTricodes.has(row.home_team) || !allowedTricodes.has(row.away_team)) {
        skippedUnknownTricode++;
        console.warn(`[backfill] skipping unknown tricode pair: ${row.away_team} @ ${row.home_team} (espn=${row._espn_id})`);
        continue;
      }
      rows.push(row);
    }
  }

  console.log(`[backfill] discovered ${rows.length} fixtures (seasonType ${SEASON_TYPE}) with known teams`);
  console.log(`           (skipped ${skippedNotPostseason} other-season-type, ${skippedUnparsed} TBD/unparsed, ${skippedUnknownTricode} unknown-tricode)`);

  // Pretty-print
  for (const r of rows) {
    const stamp = `${r.stage}/G${r._game_no ?? '?'} md${r.matchday}`;
    const matchup = `${r.away_team} @ ${r.home_team}`;
    const score = r.status === 'final' ? `  FINAL ${r.away_score}-${r.home_score} (${r.outcome})` : `  [${r.status}]`;
    console.log(`  ${stamp.padEnd(14)} ${matchup.padEnd(12)} ${r.kickoff_at.slice(0, 16)}  ${score}  espn=${r._espn_id}`);
  }

  if (DRY_RUN) {
    console.log(`[backfill] DRY-RUN — would upsert ${rows.length} rows. Re-run without --dry-run to apply.`);
    return;
  }

  if (rows.length === 0) {
    console.log('[backfill] nothing to write');
    return;
  }

  console.log(`[backfill] writing ${rows.length} rows to Supabase...`);
  const result = await upsertFixtures(rows);
  console.log(`[backfill] done — upserted ${result.inserted} rows`);

  // v0.79.11 — score every fixture that's now final. Idempotent, so we
  // re-score the whole lookback window each run (a handful of games);
  // cheap and self-healing if a prior run's scoring failed.
  const finalRows = rows.filter((r) => r.status === 'final' && r.outcome);
  if (finalRows.length > 0) {
    console.log(`[backfill] scoring ${finalRows.length} final fixture(s)...`);
    const s = await scoreFinalFixtures(finalRows);
    console.log(`[backfill] scoring done — ${s.scored} prediction(s) scored, ${s.awarded} pts awarded${s.errors ? `, ${s.errors} error(s)` : ''}`);
  } else {
    console.log('[backfill] no final fixtures to score this run');
  }

  // Playoff v3 topology sync (NBA-Playoffs-2027 Bo7 series -> bracket rescore)
  try {
    const syncRes = await syncTopologyFromFixtures({
      supabaseUrl: SUPABASE_URL,
      serviceRole: SERVICE_ROLE,
      competition: LEAGUE_KEY,
      season: SEASON,
      fixtures: finalRows,
      dryRun: DRY_RUN,
    });
    if (syncRes?.changed) {
      console.log(`[backfill] topology sync: ${syncRes.updates.length} series settled, ${syncRes.bracketsScored} bracket(s) rescored`);
    }
  } catch (err) {
    console.warn(`[backfill] topology sync warning: ${String(err?.message || err)}`);
  }
}

main().catch((err) => {
  console.error('[backfill] FAILED:', err);
  process.exit(1);
});
