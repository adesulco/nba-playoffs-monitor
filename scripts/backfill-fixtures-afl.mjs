#!/usr/bin/env node
/**
 * Automated Australia AFL Fixtures Backfill, Match Scorer & Top-8 Double-Chance
 * Bracket Sync — Wave A3 (`AFL-FINALS-2027`).
 *
 * Consumes Squiggle's public AFL API (`https://api.squiggle.com.au/?q=games;year=2027`
 * + `?q=standings;year=2027`) with etiquette header `User-Agent: Gibol.co (masuk@gibol.co)`:
 *   1. Seeds any missing 18-club AFL tricodes into `public.teams` (`AFL-2027`)
 *      without overwriting existing global tricodes.
 *   2. Maps & upserts AFL Finals fixtures into `public.fixtures` (preserving
 *      existing UUIDs on reschedule and updating `kickoff_at` / `lock_at`).
 *   3. Invokes `pickem_score_fixture` RPC for all finalized matches.
 *   4. Auto-syncs `AFL-FINALS-2027` Top-8 ladder seeds (`#1..#8` Qualifying &
 *      Elimination pairings) AND `doubleChance` node winners/margin bands in
 *      `public.playoff_topology_state`, re-scoring all Full & `Babak Baru` brackets.
 *
 * Usage:
 *   node scripts/backfill-fixtures-afl.mjs --dry-run
 *   node scripts/backfill-fixtures-afl.mjs --year 2027 --competition AFL-FINALS-2027
 *   node scripts/backfill-fixtures-afl.mjs --year 2027 --skip-if-idle
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import {
  SQUIGGLE_USER_AGENT,
  AFL_TRICODE_NAMES,
  buildSquiggleUrl,
  mapSquiggleGame,
  deriveAflTop8FromStandings,
  buildAflTop8Overrides,
} from '../api/_lib/pickem/squiggle-afl.js';
import { syncTopologyFromFixtures } from '../api/_lib/pickem/espn-bracket-sync.js';
import {
  readOfficialTopologyState,
  writeOfficialTopologyState,
} from '../api/_lib/pickem/topology-state.js';
import { rescoreCompetitionBrackets } from '../api/_lib/pickem/ops-playoff.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');

function loadEnv() {
  for (const name of ['.env.production.fresh', '.env.production.local', '.env.local']) {
    const p = join(REPO_ROOT, name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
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
  console.error('FATAL: SUPABASE_SERVICE_ROLE_KEY not set.');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const REGISTRY = require('../src/pickem/competitions.json');

const args = process.argv.slice(2);
function argValue(flag) {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
}

const DRY_RUN = args.includes('--dry-run');
const SKIP_IF_IDLE = args.includes('--skip-if-idle');
const ALL_ROUNDS = args.includes('--all-rounds');
const COMP_KEY = argValue('--competition') || 'AFL-FINALS-2027';
const COMP = REGISTRY.competitions[COMP_KEY];
if (!COMP || COMP.feed?.provider !== 'squiggle') {
  console.error(`FATAL: --competition must be a Squiggle AFL competition (got '${COMP_KEY}')`);
  process.exit(1);
}
const YEAR = parseInt(argValue('--year') || COMP.season || '2027', 10);
const TEAMS_LEAGUE = COMP.teamsLeagueKey || 'AFL-2027';

const sbHeaders = {
  apikey: SERVICE_ROLE,
  Authorization: `Bearer ${SERVICE_ROLE}`,
  'content-type': 'application/json',
};

async function sbSelect(pathAndQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, { headers: sbHeaders });
  if (!res.ok) throw new Error(`select ${pathAndQuery}: HTTP ${res.status}\n${await res.text()}`);
  return res.json();
}

async function sbUpsert(table, rows, onConflict, ignoreDuplicates = false) {
  if (!rows.length) return 0;
  const prefer = ignoreDuplicates
    ? 'resolution=ignore-duplicates,return=representation'
    : 'resolution=merge-duplicates,return=representation';
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: { ...sbHeaders, Prefer: prefer },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table} upsert HTTP ${res.status}\n${await res.text()}`);
  return (await res.json()).length;
}

async function sbRpc(fn, params) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: sbHeaders,
    body: JSON.stringify(params),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`rpc ${fn}: HTTP ${res.status} ${text.slice(0, 160)}`);
  try { return JSON.parse(text); } catch { return null; }
}

async function fetchSquiggleJson(query, year) {
  const url = buildSquiggleUrl({ query, year });
  const headers = {
    'User-Agent': SQUIGGLE_USER_AGENT,
    Accept: 'application/json',
  };
  let res = await fetch(url, { headers });
  if (!res.ok) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await fetch(url, { headers });
  }
  if (!res.ok) throw new Error(`Squiggle ${query};year=${year}: HTTP ${res.status}`);
  return res.json();
}

async function main() {
  console.log(`[afl] mode=${DRY_RUN ? 'DRY-RUN' : 'WRITE'} competition=${COMP_KEY} year=${YEAR} ua="${SQUIGGLE_USER_AGENT}"`);

  const dbFixtures = await sbSelect(`fixtures?league=eq.${COMP_KEY}&select=*&order=kickoff_at.asc&limit=500`);
  const nowMs = Date.now();
  const dbPastNonFinal = dbFixtures.filter(
    (f) => f.status !== 'final' && Date.parse(f.kickoff_at) < nowMs
  ).length;

  const summary = {
    competition: COMP_KEY,
    year: YEAR,
    dryRun: DRY_RUN,
    idle: false,
    dbFixtures: dbFixtures.length,
    dbPastNonFinal,
    sourceGames: 0,
    mapped: 0,
    matched: 0,
    created: 0,
    finals: 0,
    scoredPredictions: 0,
    awardedPoints: 0,
    top8Synced: false,
    topologyNodesUpdated: 0,
  };

  const writeSummary = () => {
    console.log(`[afl] summary ${JSON.stringify(summary)}`);
    if (process.env.BACKFILL_SUMMARY) {
      writeFileSync(process.env.BACKFILL_SUMMARY, JSON.stringify(summary, null, 2));
    }
  };

  if (SKIP_IF_IDLE && dbFixtures.length > 0) {
    const SIX_H = 6 * 3600 * 1000;
    const active = dbFixtures.some(
      (f) => f.status !== 'final' && Math.abs(Date.parse(f.kickoff_at) - nowMs) <= SIX_H
    );
    if (!active && dbPastNonFinal === 0) {
      console.log('[afl] idle (no non-final fixture within ±6h) — exiting.');
      summary.idle = true;
      writeSummary();
      return;
    }
  }

  // 1. Seed any missing AFL clubs into public.teams (global PK tricode safe).
  const existingTricodes = new Set(
    (await sbSelect('teams?select=tricode&limit=2000')).map((r) => r.tricode)
  );
  const missingTeams = Object.entries(AFL_TRICODE_NAMES)
    .filter(([tri]) => !existingTricodes.has(tri))
    .map(([tricode, name]) => ({
      tricode,
      name,
      city: name,
      league: TEAMS_LEAGUE,
    }));
  if (missingTeams.length && !DRY_RUN) {
    const seeded = await sbUpsert('teams', missingTeams, 'tricode', true);
    console.log(`[afl] seeded ${seeded} missing AFL club(s) into public.teams`);
  } else if (missingTeams.length) {
    console.log(`[afl] dry-run: ${missingTeams.length} AFL club(s) would be seeded into public.teams`);
  }

  // 2. Fetch Squiggle games + standings.
  const [gamesPayload, standingsPayload] = await Promise.all([
    fetchSquiggleJson('games', YEAR),
    fetchSquiggleJson('standings', YEAR).catch(() => ({ standings: [] })),
  ]);
  const rawGames = Array.isArray(gamesPayload?.games) ? gamesPayload.games : [];
  const rawStandings = Array.isArray(standingsPayload?.standings) ? standingsPayload.standings : [];
  summary.sourceGames = rawGames.length;
  console.log(`[afl] squiggle returned ${rawGames.length} game(s), ${rawStandings.length} ladder row(s)`);

  // 3. Map Finals games onto public.fixtures rows.
  const finalsOnly = !ALL_ROUNDS;
  const mapped = rawGames
    .map((g) => mapSquiggleGame(g, { league: COMP_KEY, season: COMP.season, finalsOnly }))
    .filter(Boolean);
  summary.mapped = mapped.length;

  const byId = new Map(dbFixtures.map((f) => [f.id, f]));
  const byStagePair = new Map(
    dbFixtures.map((f) => [`${f.stage}:${f.home_team}:${f.away_team}`, f])
  );

  const rows = [];
  let matchedN = 0;
  let createdN = 0;
  for (const m of mapped) {
    const existing = byId.get(m.id) || byStagePair.get(`${m.stage}:${m.home_team}:${m.away_team}`);
    if (existing) {
      matchedN++;
      const lockOffsetMs = Date.parse(existing.lock_at) - Date.parse(existing.kickoff_at);
      const kickoffChanged = Date.parse(existing.kickoff_at) !== Date.parse(m.kickoff_at);
      rows.push({
        ...m,
        id: existing.id,
        lock_at: kickoffChanged
          ? new Date(Date.parse(m.kickoff_at) + lockOffsetMs).toISOString()
          : existing.lock_at,
        finalized_at: m.status === 'final' ? (existing.finalized_at || m.finalized_at) : null,
      });
    } else {
      createdN++;
      rows.push(m);
    }
  }

  const finals = rows.filter((r) => r.status === 'final' && r.outcome);
  summary.matched = matchedN;
  summary.created = createdN;
  summary.finals = finals.length;

  for (const r of rows) {
    console.log(`   ${String(r.stage).padEnd(6)} W${r.matchday} ${r.away_team} @ ${r.home_team}  ${r.status}${r.status === 'final' ? ` ${r.home_score}-${r.away_score} (${r.outcome})` : ''}`);
  }

  // 4. Sync Top-8 ladder seeds when no Finals bracket node has locked/settled yet.
  const top8Codes = deriveAflTop8FromStandings(rawStandings);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const curOfficial = await readOfficialTopologyState(admin, COMP_KEY);
  const settledNodeCount = Object.keys(curOfficial?.nodes || {}).length;
  if (top8Codes && settledNodeCount === 0) {
    const prevOrder = curOfficial?.teamOverrides?.__seedOrder || [];
    const orderChanged = JSON.stringify(prevOrder) !== JSON.stringify(top8Codes);
    if (orderChanged) {
      summary.top8Synced = true;
      console.log(`[afl] Top-8 ladder seeds: ${top8Codes.map((c, i) => `#${i + 1} ${c}`).join(' · ')}`);
      if (!DRY_RUN) {
        const nextOfficial = {
          nodes: curOfficial?.nodes || {},
          groups: curOfficial?.groups || {},
          teamOverrides: {
            ...(curOfficial?.teamOverrides || {}),
            ...buildAflTop8Overrides(top8Codes),
          },
        };
        await writeOfficialTopologyState(admin, COMP_KEY, COMP.season, nextOfficial);
        await rescoreCompetitionBrackets(admin, COMP_KEY, nextOfficial);
      }
    }
  }

  if (DRY_RUN) {
    const drySync = await syncTopologyFromFixtures({
      supabaseUrl: SUPABASE_URL,
      serviceRole: SERVICE_ROLE,
      competition: COMP_KEY,
      season: COMP.season,
      fixtures: finals,
      dryRun: true,
    });
    summary.topologyNodesUpdated = drySync?.updates?.length || 0;
    console.log(`[afl] DRY-RUN — would upsert ${rows.length} fixture(s) (${finals.length} final, ${summary.topologyNodesUpdated} bracket node(s)).`);
    writeSummary();
    return;
  }

  if (rows.length > 0) {
    const wrote = await sbUpsert('fixtures', rows, 'id');
    console.log(`[afl] upserted ${wrote} fixture(s)`);
  }

  // 5. Score finalized fixtures via Spec v1 RPC.
  let scored = 0;
  let awarded = 0;
  for (const r of finals) {
    try {
      const res = await sbRpc('pickem_score_fixture', { p_fixture_id: r.id });
      if (res?.ok === false) continue;
      scored += res?.scored_count ?? 0;
      awarded += res?.total_awarded ?? 0;
    } catch (err) {
      console.warn(`[afl] score ${r.away_team}@${r.home_team}: ${String(err?.message || err)}`);
    }
  }
  summary.scoredPredictions = scored;
  summary.awardedPoints = awarded;

  // 6. Auto-sync AFL-FINALS-2027 Top-8 Double-Chance bracket nodes & rescore brackets.
  const syncRes = await syncTopologyFromFixtures({
    supabaseUrl: SUPABASE_URL,
    serviceRole: SERVICE_ROLE,
    competition: COMP_KEY,
    season: COMP.season,
    fixtures: finals,
    dryRun: false,
  });
  summary.topologyNodesUpdated = syncRes?.updates?.length || 0;
  if (syncRes?.changed) {
    console.log(`[afl] topology sync: ${syncRes.updates.length} node(s) updated, ${syncRes.bracketsScored} bracket(s) rescored`);
  }

  writeSummary();
  console.log('[afl] done.');
}

main().catch((e) => {
  console.error('[afl] FAILED:', e);
  process.exit(1);
});
