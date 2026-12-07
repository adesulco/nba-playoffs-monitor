# Gibol Tech Stack, Live-Score Engine & Competition Automation Runbook (`v3.1`)

## 1. Production Tech Stack Overview

| Layer | Technology & Role |
| --- | --- |
| **Web & Mobile App** | React 18 + Vite 5 + React Router 6 + Capacitor 8 (`id.kasstudio.gibol` iOS & Android), self-hosted Space Grotesk / Instrument Sans / JetBrains Mono (`tokens-4a.css`). |
| **Edge & Serverless (`Vercel`)** | `api/pickem.js` (single consolidated dispatcher serving 31 Pick'em actions), `api/proxy.js` (edge-cached multi-provider sports proxy `s-maxage=15..60`), `api/health/data-sources.js` (R0-7 scoring liveness monitor), `api/og-recap.js` (Satori + Resvg `1080×1080` & `9:16` share card renderer). |
| **Database (`Supabase`)** | Project `egzacjfbmgbcwhtvqixc` (`teams`, `fixtures`, `pickem_rules`, `predictions`, `leagues` / `grups`, `league_members`, `brackets`, `table_predictions`, `survivor_picks`, `ce_league_state` + `pickem_score_fixture` / `pickem_score_bracket` RPCs, `28/28` RLS policies). |
| **Upstream Sports Feeds** | **ESPN Site API** (`soccer/eng.1`, `soccer/uefa.champions`, `soccer/idn.1`, `soccer/sgp.1`, `soccer/afc.cup`, `basketball/nba`), **Squiggle API** (`AFL`), **Jolpica-F1 & OpenF1** (`Formula 1`). |

---

## 2. Three-Tier Real-Time Live Score & Auto-Settlement Architecture

Gibol keeps scores live and points settled automatically across three complementary layers:

1. **Tier 1 — Real-Time 25-Second Edge Live Scoreboard (`src/pickem/useLiveScoreboard.js` + `api/proxy.js`):**
   - Both `/` (Home Live Scoreboard Strip) and `/skor` (`SkorTab.jsx`) poll `/api/proxy/espn/.../scoreboard` every `25s` while the browser tab is visible.
   - Responses are cached at the Vercel Edge (`s-maxage=20, stale-while-revalidate=80`), so thousands of concurrent fans share 1 upstream request per 20 seconds while seeing live clocks (`67'`, `HT`, `Q4 2:14`) and real-time score changes.
2. **Tier 2 — Lazy Server-Side Self-Healing Settlement (`api/_lib/pickem/live-autosync.js`):**
   - Integrated directly into `GET /api/pickem?_action=list-fixtures` (with a 3-minute per-competition cooldown) plus `POST /api/pickem?_action=sync-live`.
   - Whenever any fixture in `public.fixtures` is past kickoff (`> 10m`) and not yet `final`, the server automatically queries ESPN, updates `live` / `final` scores in Supabase, and triggers `pickem_score_fixture` so leaderboards settle within minutes of the final whistle.
3. **Tier 3 — Scheduled Background Crons (`.github/workflows/`):**
   - `football-backfill.yml` (`*/30 * * * *` — every 30m, `--skip-if-idle` exits in `< 1s` between matchdays).
   - `nba-fixtures-backfill.yml` (`10,40 * * * *` — every 30m, 7-day lookback + 14-day forward discovery).
   - `afl-backfill.yml` (Squiggle AFL fixture & bracket sync).
   - `competition-autopilot.yml` (`20 1,13 * * *` — twice daily lifecycle & pre-opening tournament activator).

---

## 3. How to Automate & Add New Events or Competitions

### A. Automatic Activation of Scheduled Tentpoles (Zero Code Changes)
Every competition registered in `src/pickem/competitions.js` (`UCL-KO-2026-27`, `NBA-Playoffs-2027`, `SPL-RUNIN-2027`, `EPL-RUNIN-2027`, `LIGA1-RUNIN-2027`, `AFL-FINALS-2027`, `AFC-ASIAN-CUP-2027`, etc.) activates automatically:
- **14 days before `window.opensAt`:** `competition-autopilot.yml` (`scripts/competition-autopilot.mjs`) verifies its `pickem_rules` row, auto-discovers & seeds its 3-letter `public.teams` tricodes, and starts syncing fixtures + knockout bracket progressions (`espn-bracket-sync.js`).
- **On `window.opensAt`:** `getHomeCompetitions()` in `src/pickem/competitions.js` automatically moves the competition into the **`LIVE`** front group on the Gibol Home Page (`/`).

### B. Adding a Brand-New ESPN or Squiggle League / Tournament in 60 Seconds
1. **Probe the live feed & generate the registry entry:**
   ```bash
   # Examples: La Liga (esp.1), Serie A (ita.1), Bundesliga (ger.1), Europa League (uefa.europa)
   npm run event:probe -- espn:soccer/esp.1
   ```
2. **Paste the generated JSON object into `ROWS` in `src/pickem/competitions.js`** (and add its `key` to `COMPETITION_ORDER`), then rebuild the registry mirror:
   ```bash
   npm run registry
   ```
3. **Run the autopilot once (or push to `main` and let GitHub Actions run it):**
   ```bash
   npm run event:autopilot
   ```
   `event:autopilot` automatically creates the `public.pickem_rules` row, discovers all clubs & 3-letter tricodes into `public.teams`, and populates `public.fixtures`.

### C. Running Custom / Non-ESPN Tournaments (`M8 MLBB`, `BWF Istora`, `Proliga`, `IBL`) from `/ops`
For esports, badminton, or local tournaments without an ESPN feed (`feed.provider: 'manual'`):
1. Open **`https://www.gibol.co/ops`** on mobile or desktop and unlock with `ADMIN_TOKEN`.
2. **Tab `Skor Bagan`:** Load preset seeds or override team names/seeds in 1 tap, then tap bracket winners as rounds finish (automatically re-scores all `full` and `Babak Baru` user brackets).
3. **Tab `Jadwal & Skor Live`:** Create individual big-match fixtures or push `[LIVE]` interim scores and `[FT]` final settlements in 1 tap.
4. **Tab `Kesehatan & Cron`:** Tap **`Sync Live Scores & Settle`** anytime to force an immediate ESPN sweep across all live feeds.
