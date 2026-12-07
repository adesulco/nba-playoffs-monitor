#!/usr/bin/env node
/**
 * scripts/competition-autopilot.mjs — Gibol Event & Competition Lifecycle Autopilot.
 *
 * Modes:
 *   1. Probe & Scaffold a New Competition (`npm run event:probe -- espn:soccer/esp.1`):
 *        Hits the live upstream feed, discovers teams + collision-free 3-letter tricodes,
 *        previews upcoming fixtures, and outputs a ready-to-paste `competitions.js` row.
 *
 *   2. Lifecycle Autopilot (`npm run event:autopilot` / `--dry-run`):
 *        - Ensures every competition in `src/pickem/competitions.json` has a `public.pickem_rules`
 *          row in Supabase (`5/3/2/+1 Nyaris`, `Jagoan x2`, `Underdog x1.5`).
 *        - Finds every competition whose window is active OR opens within 14 days
 *          (`opensAt - 14d <= now <= closesAt + 2d`) and runs its sport backfill + bracket sync
 *          automatically — even if `feed.status` in git is still `'upcoming'`.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const require = createRequire(import.meta.url);
const REGISTRY = require('../src/pickem/competitions.json');

function loadEnv() {
  for (const name of ['.env.production.fresh', '.env.production.local', '.env.local']) {
    const p = join(ROOT, name);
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
    break;
  }
}
loadEnv();

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const probeIdx = args.indexOf('--probe');
const PROBE_SPEC = probeIdx !== -1 ? args[probeIdx + 1] : args.find((a) => a.includes(':'));

function clean3(rawAbbr, name) {
  const a = String(rawAbbr || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (a.length >= 3) return a.slice(0, 3);
  const b = String(name || '').toUpperCase().replace(/[^A-Z]/g, '');
  const m = (a + b).slice(0, 3);
  return m.length === 3 ? m : 'TBD';
}

async function runProbe(spec) {
  // Format: espn:soccer/esp.1 | espn:basketball/nba | squiggle:afl/2027
  const [provider, rest] = spec.split(':');
  if (provider === 'espn' && rest) {
    const [sportPath, leagueCode] = rest.split('/');
    const url = `https://site.api.espn.com/apis/site/v2/sports/${sportPath}/${leagueCode}/scoreboard?limit=100`;
    console.log(`[probe] Fetching ${url} ...`);
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`ESPN HTTP ${res.status}`);
    const data = await res.json();
    const lg = data.leagues?.[0];
    const events = data.events || [];
    console.log(`[probe] League: ${lg?.name || leagueCode} | Season: ${lg?.season?.displayName || lg?.season?.year}`);
    console.log(`[probe] Events in current window: ${events.length}`);

    const clubs = {};
    const overrides = {};
    const used = new Set();
    for (const ev of events) {
      for (const c of ev?.competitions?.[0]?.competitors || []) {
        const name = c.team?.shortDisplayName || c.team?.displayName;
        const raw = String(c.team?.abbreviation || '').toUpperCase();
        if (!name || clubs[name]) continue;
        let tri = clean3(raw, name);
        if (used.has(tri)) {
          tri = (tri.slice(0, 2) + String(name).toUpperCase().replace(/[^A-Z]/g, '').slice(-1)).slice(0, 3);
        }
        used.add(tri);
        clubs[name] = tri;
        if (raw && raw !== tri) overrides[raw] = tri;
      }
    }

    for (const ev of events.slice(0, 5)) {
      console.log(`  • ${ev.date}  ${ev.name}  [${ev.status?.type?.name}]`);
    }

    const suggestedKey = `${leagueCode.toUpperCase().replace(/[^A-Z0-9]/g, '-')}-${lg?.season?.year || '2027'}`;
    const sportKey = sportPath === 'basketball' ? 'basket' : 'bola';
    const template = {
      key: suggestedKey,
      sport: sportKey,
      season: String(lg?.season?.year || '2026-27'),
      tier: 'active-season',
      label: { en: lg?.abbreviation || lg?.name || suggestedKey, id: lg?.name || suggestedKey },
      labelShort: { en: (lg?.abbreviation || suggestedKey).slice(0, 6), id: (lg?.abbreviation || suggestedKey).slice(0, 6) },
      labelLong: { en: `${lg?.name || suggestedKey} ${lg?.season?.displayName || ''}`.trim(), id: `${lg?.name || suggestedKey} ${lg?.season?.displayName || ''}`.trim() },
      structure: 'league',
      rounds: { unit: 'MW', count: 38 },
      features: { match: true, score: true, jagoan: true, bracket: false, survivor: false },
      window: {
        opensAt: lg?.season?.startDate || new Date().toISOString(),
        closesAt: lg?.season?.endDate || new Date(Date.now() + 180 * 86400000).toISOString(),
      },
      lock: { policy: 'kickoff', offsetMin: 0 },
      feed: {
        provider: 'espn',
        code: leagueCode,
        mode: 'rolling',
        status: 'live',
        seedMode: 'create',
        tricodeOverrides: overrides,
      },
      teamsLeagueKey: suggestedKey,
      scoringTemplate: 'standar',
      sportAccent: '#FF5238',
    };

    console.log('\n[probe] Ready-to-paste `src/pickem/competitions.js` entry:\n');
    console.log(JSON.stringify(template, null, 2));
    return;
  }

  if (provider === 'squiggle') {
    const year = (rest || '').split('/')[1] || new Date().getUTCFullYear();
    const url = `https://api.squiggle.com.au/?q=games;year=${year}`;
    console.log(`[probe] Fetching ${url} ...`);
    const res = await fetch(url, { headers: { 'User-Agent': 'Gibol.co/3.0 (halo@gibol.co)' } });
    if (!res.ok) throw new Error(`Squiggle HTTP ${res.status}`);
    const data = await res.json();
    console.log(`[probe] Squiggle AFL ${year}: ${(data.games || []).length} games available.`);
    return;
  }

  throw new Error(`Unsupported probe spec '${spec}'. Examples: espn:soccer/esp.1 | espn:basketball/nba | squiggle:afl/2027`);
}

async function ensurePickemRules(supabaseUrl, serviceRole) {
  const keys = Object.keys(REGISTRY.competitions);
  const rows = keys.map((league) => ({
    id: 1,
    league,
    points_r1_winner: 1,
    points_r2_winner: 2,
    points_cf_winner: 4,
    points_f_winner: 8,
    points_exact_games_bonus: 1,
    finals_mvp_bonus: 5,
    pts_exact: 5,
    pts_goaldiff: 3,
    pts_outcome: 2,
    pts_nyaris: 1,
    jagoan_mult: 2.0,
    jagoan_penalty: 0.0,
    underdog_threshold: 0.3,
    underdog_mult: 1.5,
    stack_cap: 4.0,
    streak_len: 3,
    streak_bonus: 0,
    scoring_template: REGISTRY.competitions[league]?.scoringTemplate || 'standar',
    ko_stages: ['R32', 'R16', 'QF', 'SF', 'final'],
    bracket_pts_group_slot: 4,
    bracket_pts_r32: 10,
    bracket_pts_r16: 12,
    bracket_pts_qf: 15,
    bracket_pts_sf: 20,
    bracket_pts_final: 30,
    bracket_pts_champion: 0,
    bracket_pts_perfect_group: 8,
  }));

  if (DRY_RUN) {
    console.log(`[autopilot] [dry-run] Would ensure pickem_rules for ${rows.length} competitions.`);
    return;
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/pickem_rules?on_conflict=league`, {
    method: 'POST',
    headers: {
      apikey: serviceRole,
      Authorization: `Bearer ${serviceRole}`,
      'content-type': 'application/json',
      Prefer: 'resolution=ignore-duplicates',
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    console.warn(`[autopilot] pickem_rules upsert warning: HTTP ${res.status}`);
  } else {
    console.log(`[autopilot] ✓ Verified pickem_rules for all ${rows.length} registered competitions.`);
  }
}

async function runAutopilot() {
  const supabaseUrl = process.env.SUPABASE_URL || 'https://egzacjfbmgbcwhtvqixc.supabase.co';
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRole && !DRY_RUN) {
    console.error('FATAL: SUPABASE_SERVICE_ROLE_KEY not set.');
    process.exit(1);
  }

  await ensurePickemRules(supabaseUrl, serviceRole);

  const nowMs = Date.now();
  const PRE_OPEN_LEAD_MS = 14 * 86_400_000; // Start syncing 14 days before window opens
  const POST_CLOSE_GRACE_MS = 2 * 86_400_000; // Keep sweeping 48h after window closes

  const eligible = Object.values(REGISTRY.competitions).filter((c) => {
    if (c.feed?.status === 'done' || c.feed?.provider === 'manual') return false;
    const opensMs = c.window?.opensAt ? new Date(c.window.opensAt).getTime() : -Infinity;
    const closesMs = c.window?.closesAt ? new Date(c.window.closesAt).getTime() : Infinity;
    return nowMs >= opensMs - PRE_OPEN_LEAD_MS && nowMs <= closesMs + POST_CLOSE_GRACE_MS;
  });

  console.log(`[autopilot] Active or pre-opening (<14d) automated feeds: ${eligible.map((c) => c.key).join(', ') || '(none)'}`);

  for (const c of eligible) {
    const extraFlags = DRY_RUN ? ['--dry-run'] : [];
    try {
      if (c.feed.provider === 'espn' && c.sport === 'bola') {
        console.log(`\n[autopilot] → Syncing football competition ${c.key} (${c.feed.code})...`);
        execFileSync('node', [join(ROOT, 'scripts/backfill-fixtures-football.mjs'), '--competition', c.key, ...extraFlags], {
          cwd: ROOT,
          stdio: 'inherit',
        });
      } else if (c.feed.provider === 'espn' && c.sport === 'basket') {
        console.log(`\n[autopilot] → Syncing basketball competition ${c.key} (${c.feed.code})...`);
        execFileSync('node', [join(ROOT, 'scripts/backfill-fixtures-nba.mjs'), '--competition', c.key, ...extraFlags], {
          cwd: ROOT,
          stdio: 'inherit',
        });
      } else if (c.feed.provider === 'squiggle') {
        console.log(`\n[autopilot] → Syncing Squiggle AFL competition ${c.key}...`);
        execFileSync('node', [join(ROOT, 'scripts/backfill-fixtures-afl.mjs'), '--competition', c.key, ...extraFlags], {
          cwd: ROOT,
          stdio: 'inherit',
        });
      }
    } catch (err) {
      console.error(`[autopilot] ✗ Sync error on ${c.key}:`, err?.message || err);
    }
  }

  console.log('\n[autopilot] ✓ Lifecycle sweep complete.');
}

if (PROBE_SPEC) {
  await runProbe(PROBE_SPEC);
} else {
  await runAutopilot();
}
