# Changelog

Ship notes from v0.86.0 onward. Older notes (v0.1.0 – v0.85.0) live as comments in `src/lib/version.js`; that file is frozen as history and only `APP_VERSION` changes there now.

## v3.0.0 — 2026-12-06 — "Floodlight Arena" 18-Module Overhaul, 5-Tab LiveOps Console, 9:16 Story Cards & Bilingual ASO Package

- **Brand Lock & Floodlight Default Surface (`sync-v3-brand-icons.mjs`, `theme4a.js`, `tokens-4a.css`, `arena-v3.css`, `ClubShield4a.jsx`, `ArenaBadges4a.jsx`):** Synced the official Coral-on-Obsidian Gibol brand mark byte-for-byte across all 8 PWA/native PNG targets (`sha256=4d409e921a01`) and favicon SVG; flipped default 24/7 surface to **Floodlight Dark (`#07090E` / `#101520` / `#182032` / `#FF5238`)** with persistent **Daylight Pitch (`#F6F5F0`)** preference; defined `--g4-obsidian*` tokens; added IP-clean procedural 2-color kit shields + dual-club stadium radial washes and zero-OS-emoji vector badges.
- **Arena Rapid-Pick Deck & 2-Column Match Sheet (`RapidPickDeck4a.jsx`, `MainShell.jsx`, `PickSheet.jsx`, `primitives4a.jsx`):** Added `<15s` single-screen `Mode Cepat` matchday entry with tabular score drums, basket/footy margin bands, 1-tap `Jagoan ×2` star transfer, and batch save alongside `Kartu Klasik` and desktop 2-column `PickSheet`.
- **Orthogonal SVG Bracket Studio & `1080×1350` Story Tickets (`BracketStudioOverlay4a.jsx`, `TopologyTree4a.jsx`, `Bracket4a.jsx`, `Simulasi4a.jsx`, `StoryTicketModal4a.jsx`):** Added `ResizeObserver` orthogonal rounded-elbow `<svg>` connectors with `#10B981` champion glow, Quick-Fill presets (`Unggulan`, `2 Kejutan`, `Acak Chaos`), `Layar Penuh` Bird's-Eye Fit zoom, and client-rendered `1080×1350` vertical WA Status / IG Story PNG export across Bracket, Simulator, Standings, Grup, and Survivor screens.
- **3-Pane Grup Clubhouse & Post-Kickoff Match Matrix (`grup-matrix.js`, `GrupPickMatrix4a.jsx`, `GrupHome.jsx`, `GrupCreate4a.jsx`, `InviteLanding.jsx`, `GugurSheet.jsx`):** Added anti-peek `grup-matrix` inside `api/pickem.js` (`8/12` Vercel Node functions preserved), upgraded `GrupHome.jsx` to a 3-pane desktop clubhouse with `Matrix Laga` and Touchline Banter WhatsApp triggers, and upgraded `Tools4a`, `SkorTab`, `PapanNasional4a` (Top-3 podium), `Kabar4a`, and `UpgradeSheet4a`.
- **5-Tab LiveOps Command Center & Editorial Alignment (`Ops4a.jsx`, `ops-playoff.js`, `enter-result.js`, `data-sources.js`, `Editor.jsx`):** Upgraded `/ops` to a `1320px` 5-tab console (`Kesehatan & Cron`, `Skor Bagan`, `Jadwal & Skor Live` with `[LIVE]` interim push + `[FT]` settlement, `Grup, Pass & Nobar` with 1-tap `table_predictions` rescore, and `Redaksi & Studio`), added `squiggle-afl` + `User-Agent` health probes, widened NBA backfill lookback to 7–14 days, and unified `/editor` onto `<WebMasthead4a />` and Floodlight tokens.
- **Pung-Style Bilingual ASO Store Listing, Screenshots & `"What's New"` (`store-listing/*`, `storeListing.js`, `WhatsNewModal4a.jsx`, `manifest.webmanifest`, `kas-admin`):** Shipped validated ID & EN `store-listing/1` metadata (`28/30` ID & `29/30` EN titles, `98/100` & `99/100` zero-overlap Apple keyword banks, 4-part player-first `whatsNew`), 21 deterministic Satori + Resvg store screenshots & feature graphic PNGs, returning-player `WhatsNewModal4a` tour, Capacitor `3.0.0 (3)` iOS/Android sync, and `kas-admin` `wn-gibol-arena` spotlight sync.

## v2.1.0 — 2026-12-02 — Live KAS Admin Beacon Connection, Full SEO/GEO (`llms.txt` + `llms-full.txt` + Prerender), Satori v2 OG Cards & Full-App Screen Refinement

- **KAS Admin Live Telemetry & Brand Routing (`index.html`, `kas-admin`):** Registered `gibol.co` / `gibol.kasstudio.id` (`KAS-11`) in `kas-admin` `public/beacon.js` (`KAS_ECOSYSTEM_HOSTS`) and `lib/analytics.ts` (`HOST_TO_BRAND`, `BRAND_TO_CANONICAL_DOMAIN`, `PLAUSIBLE_ONBOARDED_DOMAINS`), deployed `admin.kasstudio.id`, mounted cookieless `<script defer src="https://admin.kasstudio.id/beacon.js" data-brand="gibol"></script>` in `gibol/index.html`, and wired interactive `window.KAS_BEACON.trackGameStart()` hooks in `Simulasi4a` and `Tools4a`.
- **SEO & Generative Engine Optimization (`SEO.jsx`, `llms.txt`, `llms-full.txt`, `robots.txt`, `prerender.mjs`):** Fixed the `SEO.jsx` canonical URL bug so SPA routes omitting `path` resolve `window.location.pathname` instead of collapsing to `/`; rewrote `public/llms.txt` and added `public/llms-full.txt` for AI answer engines (ChatGPT Search, Perplexity, Claude, Gemini, Google AI Overviews) under **KAS Studio** (`KAS-11`, South Jakarta); hardened `robots.txt` (`/ops`, `/editor`, `/auth/` disallowed; AI bots welcomed) and `.well-known/security.txt`; expanded `scripts/prerender.mjs` + `sitemap.xml` across `/`, `/simulasi`, all 14 `/simulasi/:comp` bracket competitions, `/bagan`, `/papan`, `/aturan`, `/skor`, and `/tools/*` with `WebApplication` + `FAQPage` + `BreadcrumbList` JSON-LD.
- **KAS Arena v2 Satori OG Cards & Screen-Wide Polish (`share4a.js`, `api/g/[code].js`, `GrupList.jsx`, `PapanNasional4a.jsx`, `Aturan4a.jsx`, `SkorTab.jsx`, `Profile4a.jsx`, `GrupCreate4a.jsx`, `InviteLanding.jsx`):** Upgraded `1200×630` and `1080×1080` Satori share cards to Obsidian (`#080A0F`) + KAS Coral (`#FF4429`/`#FF5238`) + geometric `gibol.` × `KAS STUDIO` branding (`g4-arena`, `g4-tools`, `g4-bracket`, `g4-invite`); updated Partner Pools (`/p/demo-nobar`) to credit `sponsor.brand_name`; refined all remaining Sistem 4a tabs to `1px` architectural hairlines, responsive desktop grids, zero raw emojis, and shared `<KasFooter4a />`.

## v2.0.0 — 2026-12-02 — Gibol × KAS Studio ("KAS Arena") Complete Brand, Desktop Web & Mobile Redesign

- **Bespoke Brand Identity & Architectural Tokens (`Logo4a.jsx`, `gibol-favicon.svg`, `icons4a.jsx`, `tokens-4a.css`):** Replaced the stacked CSS placeholder box and raw system emojis with a geometric pitch-bracket SVG crest (`GibolMark` + `gibol.` wordmark + `KAS STUDIO` co-brand badge), custom 2px vector sport glyphs across all 7 sports (`SportIcon`), and the **KAS Arena** Ivory (`#F7F6F2` / `#FFFFFF`) & Obsidian Stadium (`#080A0F` / `#11151F`) palette harmonized with `kasstudio.id` (`#FF4429` / `#FF5238` KAS Coral, `Space Grotesk` + `Instrument Sans` + `JetBrains Mono` tabular telemetry, `1px` architectural hairlines).
- **True Desktop Web Masthead + Mobile Frosted Bar (`TabBar4a.jsx`, `desktop-4a.css`):** Desktop (`>=900px`) now renders a sticky full-bleed frosted top web navigation bar (`WebMasthead4a`) over a `1320px` multi-column web workspace (`7fr/5fr` asymmetric split hero, 4-column broadcast standings bento grid, 4-column bracket arena grid, 2-column sticky standings table split) with zero cramped fixed side-rails or duplicate headers; mobile (`<900px`) renders a slim single-row header + frosted 4-tab thumb bar (`Arena · Klasemen · Grup · Skor`).
- **Full KAS Studio Ecosystem Integration (`KasFooter4a.jsx`, `kasAdminIntake.js`, `kas-admin`):** Added the shared **KAS Studio (`KAS-11` · `id.kasstudio.gibol`)** ecosystem footer (`kasstudio.id`, `deepbench.id`, UU PDP disclosure) with an in-app Partner Watch-Party (`partnership`), Mobile Closed Beta (`demo_access` for TestFlight / Google Play), and Support modal wired directly to `POST /api/public/inquiries` on `admin.kasstudio.id`; registered `gibol` (`KAS-11`) in `kas-admin` store & beta bootstrap registries; seeded live Verified Partner Watch-Party pool `/p/demo-nobar`.

## v1.0.1 — 2026-12-02 — Mobile & Desktop All-Ages Visual Polish & Instant Playability

- **Full-Viewport Responsive Sistem 4a Canvas (`desktop-4a.css` & `MobileBottomNav.jsx`):** Synchronized `html`/`body`/`#root` backgrounds to `--g4-bg` (eliminating dark/cool letterboxing on wide desktop screens), aligned 3-column desktop rail geometry (`900px` / `1200px` / `1400px+`), added 2-column playable grids (`.g4-cards-grid`, `.g4-invite-grid`, `.g4-predictor-split`), and suppressed legacy `MobileBottomNav` on `/tools`, `/simulasi`, `/bagan`, `/p/:slug`, and `/ops`.
- **All-Ages Home Arena (`MainShell.jsx`):** Added explicit `Masuk` / `Sign in` header pill, a 3-step guest welcome banner (`100% Gratis · Coba Tanpa Akun · Murni Adu Gengsi`), instant 2-column Regional Standings Predictor cards (`BRI Super League`, `Premier League`, `SPL`, `AFL` with live saved `#1` pick badges), multi-sport bracket spotlight cards, and a KAS Studio trust footer.
- **2-Column Invite & Partner Landing (`InviteLanding.jsx`):** Added top bar (`ID/EN` + `Edisi Malam`), paired the ≤3-tap join card with a live `LeaderboardRow` Grup Klasemen preview and 3-step guide on desktop/mobile.
- **Desktop Navigation & Predictor Split (`TabBar4a.jsx`, `SideRail4a.jsx`, `Tools4a.jsx`, `Simulasi4a.jsx`):** Promoted desktop left rail with brand lockup, direct links to `/tools`, `/simulasi`, `/bagan`, `/papan`, `/aturan`, and `+ Bikin Grup WA` CTA; added sticky 2-column desktop standings table + summary/lock split on `/tools/:leagueSlug`.

## v1.0.0 — 2026-12-02 — APAC Regional Platform v1.0 (Automated Feeds, Grup Table Contests, WA Digest & Capacitor 8 Shell)

- **Wave A0–A1 · Production Baseline & KAS Admin Onboarding (`KAS-11`):** Deployed `v0.93.0` to `https://www.gibol.co` (`13/13` routes verified HTTP 200), committed and live-applied `0019_onboard_gibol.sql` in `kas-admin` (`oxciczkwxwcvjliamxsh`) registering `id.kasstudio.gibol`, `halo@gibol.co`, `masuk@gibol.co`, and `press@gibol.co` under **KAS Studio**.
- **Wave A2 · Auth Callback & Multi-Currency Webhook Hardening:** Disabled Vercel automatic `bodyParser` on `api/billing.js` so Stripe `Stripe-Signature` HMAC-SHA256 verifies exact raw JSON payloads (with multi-`v1` key rotation and `±300s` replay protection) alongside Midtrans SHA-512 QRIS settlements across `IDR` / `SGD` / `AUD` / `USD`. Expanded `PICKEM_ROUTE` in `AuthCallback.jsx` to cover `/tools`, `/p/:slug`, and `/ops`; added `scripts/verify-auth-billing-config.mjs`.
- **Wave A3 · Automated APAC Data Feeds & `/ops` Preset Seed Loaders:**
  - Shipped `scripts/backfill-fixtures-afl.mjs` + `.github/workflows/afl-backfill.yml` consuming Squiggle (`https://api.squiggle.com.au/?q=games;year=2027`, `User-Agent: Gibol.co (masuk@gibol.co)`) to auto-seed AFL clubs, auto-upsert/score AFL Finals matches, and auto-sync `AFL-FINALS-2027` Top-8 `doubleChance` brackets (`espn-bracket-sync.js`).
  - Extended `scripts/backfill-fixtures-football.mjs` for `SPL-RUNIN-2027` (`HGU` tricode collision-safe, 5-week Run-In window clamp, club-name fallback) and added 1-tap `/ops` preset seed & fixture loaders (`sub_action: 'load-preset-seeds'`) for `PROLIGA-FF-2027` and `NRL-FINALS-2027`.
- **Wave A4 · Grup Season Table Contests (`/tools` Connected to Grup):**
  - Created and live-applied `supabase/migrations/0028_table_predictions.sql` (`public.table_predictions` with strict RLS; `28/28` checks passing in `scripts/rls-attack.mjs`).
  - Added `upsert-table-prediction` and `list-table-leaderboard` under `api/_lib/pickem/` dispatched via `api/pickem.js` (0 new Vercel Node functions; reusing `scoreTablePrediction` proximity + `total_distance` `TDM`), plus **Kunci ke Grup** on `Tools4a.jsx` and the **`Klasemen Tebakan`** tab on `GrupHome.jsx`.
- **Wave A5 · Regional Web Push & 1-Tap `Rekap Pekan WA` Digest:**
  - Localized `playoff-lock-reminders.js` 60-minute bracket & match lock push alerts with `WIB · SGT · AEST/AEDT` regional clocks and added automated post-matchday `Topi Pekan` (`🧢`) winner push dispatch in `api/cron/nba-close-game-scan.js` (`channel: 'topi_pekan'`).
  - Added `src/pickem/weeklyRecap.js`, enriched `league-detail.js` (`sharpest_tdm` + `< 25%` `⚡ ×1.5` `underdog_hits`), and added the 1-tap **Rekap Pekan WA** digest on `GrupHome.jsx`.
- **Wave A6 · Capacitor 8 Native iOS & Android App Shell (`id.kasstudio.gibol`):**
  - Wrapped the Sistem 4a SPA in Capacitor 8 (`capacitor.config.json`, `ios/`, `android/`, JDK 21 `scripts/release-android.sh`, `scripts/sync-capacitor-shell.mjs`, `MOBILE_BUILD.md`) with native WebView origin/CORS routing (`src/pickem/api.js`, `api/pickem.js`, `api/billing.js`), Apple `PrivacyInfo.xcprivacy` (`NSPrivacyTracking = false`), `AD_ID` stripped, and byte-identical `privacy.html` & `support.html` parity verified via `kas-admin` `verify:portfolio-privacy`.

## v0.93.0 — 2026-12-02 — APAC Regional Revamp Waves 0–3 (`/tools`, Forgiving Brackets, Superbru Caps & Consensus)

- Shipped dynamic APAC timezones (`WIB`/`WITA`/`WIT`/`SGT`/`AEST`/`AEDT`/`ACST`/`AWST`), multi-currency pricing (`IDR` QRIS + `SGD`/`AUD`/`USD` Stripe), `forgiving_round` bracket scoring + `reseedOf`, zero-login `/tools/:leagueSlug` table predictors (`super-league`, `premier-league`, `spl`, `afl`), `SPL-RUNIN-2027` / `PROLIGA-FF-2027` / `AFL-FINALS-2027` / `NRL-FINALS-2027` tentpoles, Superbru `Topi Pekan` (`🧢`) & `TDM` tiebreakers, Satori share cards, and post-lock `Suara Publik` matchday consensus.

## v0.92.0–v0.92.1 — 2026-12-01 — RLS Hardening (`0024`–`0027`), 60m Lock Reminders, `/p/:slug` Partner Pools & ESPN Sync

- Applied migrations `0024`–`0027` live on Supabase (`25/25` `rls-attack.mjs`), added 60-minute Playoff Lock Web Push reminders, `/p/:slug` branded partner pools + Komandan Rewards, and automated ESPN knockout bracket sync for UCL & NBA.

## v0.91.1 — 2026-11-29 — Sistem 4a visual polish (from live preview)

- Gated `SearchOnboardingTooltip` behind `FourAChromeGate` in `src/App.jsx` so the legacy `⌘K` tooltip no longer floats over the Playoff Tentpole ribbon on `/` where `V2TopBar` is hidden.
- Tightened `TopologyTree4a.jsx` `Pohon Bagan` columns (`192px → 162px`, `gap: 14px`) so 3-column Double-Elimination trees fit cleanly on tablet/mid-width viewports without right-edge clipping.
- Replaced literal `"lock "` prefix in `LockBadge` (`primitives4a.jsx`) with the inline `<IconLock size={10} />` glyph.

## v0.91.0 — 2026-11-29 — Playoff Command Center, Connected Bracket Tree, Peer X-Ray, Rollover & `/ops`

- **P1 · Unified Grup Klasemen & Smart Invite Routing:** `api/_lib/pickem/league-detail.js` and `src/pickem/GrupHome.jsx` now combine `Total = Poin Bagan + Poin Laga` with `[Total] · [Bagan] · [Laga]` filter pills and a pre-lock `"belum isi bagan"` WhatsApp colek banner. `InviteLanding.jsx` (`/g/:code`) routes invitees straight into `/bagan/:competition?grup=:code` during pre-tournament bracket windows.
- **P2 · Connected Visual Bracket Tree & Social X-Ray (`Intip Bagan Teman`):** `TopologyTree4a.jsx` adds a toggleable `[Kartu Babak] ↔ [Pohon Bagan]` Connected Visual Bracket Tree (multi-column lanes + connector arms + live green/red official result highlights, defaulting to Tree on desktop `≥900px`). `GrupHome.jsx` adds the post-lock **Grup Champion Consensus** strip, **`Maks Sisa`** (`computeMaxAlivePoints`, double-elimination aware), and tap-to-inspect **`Intip Bagan`** sheet (`api/_lib/pickem/peer-bracket.js`, strictly gated until `lockAt` so nobody copies picks pre-lock).
- **P3 · Sport-Native `PickSheet` Redesign:** `src/pickem/PickSheet.jsx` replaces hardcoded football scores with sport-native, winner-aligned Q2 chips — Bo5/Bo7 series scores (`3–0`, `3–1`, `3–2` / `4–2`) for MLBB, gim/tie scores (`2–0`, `2–1` / `3–1`) for Badminton, point-margin bands (`1–5`, `6–10`, `11–15`, `16+`) for Basketball, and winner-filtered scorelines for Football.
- **P4 · Playoff Command Center on `/` & 4a Controls:** `src/pickem/MainShell.jsx` is now scoped strictly to `PLAYOFF_COMPETITION_ORDER` (Playoff Tentpole calendar ribbon + smart Playoff Hero), with compact `ID/EN` and `☾/☀` Edisi Malam toggles added to both `MainShell.jsx` and `Profile4a.jsx`.
- **P5 · 1-Tap Grup Rollover, Sibling Roster Clone & `Lemari Trofi`:** `api/_lib/pickem/rollover-league.js` + `GrupHome.jsx` let commissioners archive a finished tournament's Juara & Runner-up into `Lemari Trofi` (`scoring_config.trophies` + `league_seasons` mirror) while moving the same grup and `invite_code` forward, or clone the active member roster into a sibling grup for overlapping Playoff windows.
- **P6 · Mobile `/ops` Console & Unified 5-Shape Bracket Rescorer:** `src/pickem/Ops4a.jsx` (`/ops`) + `api/_lib/pickem/ops-playoff.js` provide a phone-first `x-admin-token` console for 2-tap series/node scoring (auto-rescoring all Full & `Babak Baru` brackets), live seed/team-name updates (`ce_league_state`), match fixture entry, and 1-tap pass activation by `invite_code`.
- **P7 · Dual-Mode `UpgradeSheet4a` (`QRIS` + `Stripe USD` + `Manual Beta Fallback`):** `api/billing.js`, `src/pickem/pricing.js`, and `UpgradeSheet4a.jsx` support Midtrans Snap QRIS (`Rp79.000` / `Rp249.000`), Stripe Checkout (`\$19` / `\$49` USD), and an instant manual QRIS code receipt during Jan M8 Beta (0 net-new Vercel functions; Node count stays 8/12).

## v0.90.0 — 2026-11-28 — Playoff Pick'em v3 (5-Shape Bracket, /simulasi, Bahasa Default, Google OAuth)

- **Playoff Pick'em Portfolio (`D1`–`D3`):** Re-centered `src/pickem/competitions.js` around Indonesia's highest-urgency 2027–2028 Playoff & Knockout windows — `M8-KO-2027` (Jan 14–23 viral beta), `ID-Masters-2027` (Feb 9–14 Istora), `UCL-KO-2026-27` ("Edisi Sahur" Feb 16 – Jun 5 flagship paid launch), `NBA-Playoffs-2027`, `SUDIRMAN-2027`, `EPL-RUNIN-2027` & `LIGA1-RUNIN-2027` (5-week title run-ins), `ID-Open-2027`, `IBL-Playoffs-2027`, and `AFC-ASIAN-CUP-2027` (Timnas Garuda). Added `mlbb` (`#C81E3A`) and `badminton` (`#1F7A3D`) sport skins in `sportSkins.js` + `tokens-4a.css`. Legacy regular-season rows remain in background mode so prod fixtures/health checks stay green.
- **3-Layer Playoff Mechanics (`D4`):**
  - **Layer 1 — Zero-Login Skenario Simulator (`/simulasi`, `/simulasi/:competition`):** Client-side PlayoffLabs-style sandbox (`Simulasi4a.jsx`, Rp 0 DB cost) with 1-tap `⚡ Acak Skenario`, compact `?s=...` shareable state, dark 1080×1080 Satori PNG card (`g4-bracket` in `api/_lib/og/share4a.js`), and 1-tap `"Tantang Grup WA pakai Bagan Ini →"` conversion into `/grup/baru`.
  - **Layer 2 — Universal 5-Shape Playoff Bracket & `Babak Baru` (`/bagan`, `/bagan/:competition`):** Pure declarative DAG (`playoffTopology.js`) supporting `single-elim`, `two-leg-ko`, `playoff-series` (Bo5/Bo7 length bonus), `double-elim` (Upper + Lower `loserOf` drop-down), and `group-plus-ko` (`groupRankOf`), plus `Babak Baru` (0.75× Second Chance re-entry). Wired end-to-end via `get-bracket` + `upsert-bracket` in `api/pickem.js` (0 net-new Vercel functions; Node budget stays 8/12) + guest claim-on-login (`claimGuestBrackets`). Disabled `Gugur` on new playoff tentpoles.
  - **Trophy Case DDL (`0025_playoff_topologies.sql`):** Idempotent migration adding `public.league_seasons` so one WhatsApp `grup` and invite code roll over cleanly across tournaments.
- **Focused 3-Tab Shell & Content Cron Pause (`D5`):** Trimmed `TabBar4a.jsx` to `Main · Grup · Skor` (`/kabar` remains direct-link accessible); paused autonomous daily `content-cron.yml` runs until WPP > 10k.
- **Bahasa Indonesia Default & 1-Tap Google OAuth (`D6`, `D7`):** Versioned `gibol:lang:v2` to default to Bahasa Indonesia (`id`, `kamu/-mu` register) with automatic `en` fallback only outside Indonesian timezones/locales. Added `signInWithGoogle` inside the `src/pickem/api.js` seam and 1-tap Google button on `Login4a.jsx`.

## v0.89.18 — 2026-10-07 — profile stats + schema sweep

- `/profil` showed 0 points and no national rank for everyone: `list-profile` asked `leaderboard_competition` for `first_submitted_at`, which the 0021 views dropped, so the query failed. It reads `rank, points, exact_count, nyaris_count`. The streak tile reads the `correct` streak (one row per kind since 0021; the unfiltered read errored once both kinds existed). Accuracy counts exact/margin/result tiers as correct, the same rule as the SQL engine: a nyaris point is a wrong result, and void picks are left out.
- `scripts/check-api-columns.mjs` probes every literal API select against the prod schema (limit 0). It found both this and the v0.89.17 Gugur names bug. The Health watch workflow runs it daily at 01:17 UTC.

## v0.89.17 — 2026-10-07 — Gugur board names

- The Gugur board listed every member as an 8-character id prefix: `survivor-board` asked `profiles` for a `username` column that does not exist, so the whole name query failed. It reads `nickname` only and falls back to "Pemain xxxx" like the grup page. `verify-gugur.mjs` now checks the board shows the nickname.

## v0.89.16 — 2026-10-07 — funnel events back

- The 4a rebuild dropped the call sites of half the documented Pick'em funnel (`src/lib/pickemEvents.js`). Grup create and join now fire `pickem_grup_create` (template, competition) and `pickem_grup_join` (pending) from the api.js seam, replacing the parameterless `pickem_group_created` / `pickem_group_joined`. The upgrade sheet fires `pickem_upgrade_view` on open and `pickem_upgrade_start` on the order CTA. The WhatsApp "ingatkan" nudge counts as `pickem_share` (card `nudge`, via `wa`), next to the share cards. `pickem_upgrade_success` waits for billing (S4); `pickem_rollover_accept` has no screen yet.

## v0.89.15 — 2026-10-07 — two-grup Gugur

- A Gugur pick is one shared row per matchday, but each grup keeps its own used-team list. A pick made from grup B left grup A's list on the old team, so A wrongly refused switching back and would later have allowed a real reuse. `upsert-survivor-pick` now plans the pick with `survivor-core.js` and writes it to every alive life the user holds in that competition; a team used in any alive grup is refused.
- The Gugur sheet no longer strands a member whose matchday pick was made in another grup: it explains the shared pick and offers "Ikut Gugur di grup ini juga" to start this grup's life with it.
- `scripts/verify-gugur.mjs` is the doc 17 S1 two-grup exit check against prod (failed 5 of 13 before this release). `scripts/rls-attack.mjs` now also probes the three leaderboard views (closed by `0024_leaderboard_views_close.sql`, awaiting apply).

## v0.89.14 — 2026-10-02 — soccer scoreboards per day

- ESPN now answers HTTP 400 to date-range soccer scoreboards (`dates=YYYYMMDD-YYYYMMDD`), which emptied the EPL hub's fixture strip and the Liga 1 rows on `/beranda`. `src/lib/espnScoreboard.js` fetches each day in parallel through the edge proxy and merges events; one failed day no longer blanks the strip.

## v0.89.13 — 2026-10-02 — dead code removed

- 19 modules nothing reaches any more are deleted: the navy Pick'em kit (`primitives.jsx`, `FixtureCard`, `PickemHome`, bracket stages and state, recap cards, invite sheet, rollover banner, right rail, flags), the legacy bracket editor and share buttons, and a few orphaned components and hooks. Found by an import-graph walk from `src/main.jsx`, `api/`, `scripts/` and the tests; the `src/lib/sports` adapters stay because the prerender loads them dynamically. The audit's "two primitive kits / three bracket stacks" is down to one of each.

## v0.89.12 — 2026-10-02 — glossary guard

- The vocabulary guard enforces the doc 17 §2.4 glossary: Pick'em copy (`tx()` arguments and JSX text under `src/pickem/`) says "grup", never "league"/"liga"; competition names and template variables are exempt.

## v0.89.11 — 2026-10-02 — EPL SEO copy

- The hub's SEO block (EN + ID) describes 2026-27: season dates from the fixture list, the promoted clubs, and a broadcast answer that no longer asserts this season's rights holder.

## v0.89.10 — 2026-10-02 — EPL hub on 2026-27

- The Premier League hub showed last season: standings requested `season=2025` and the club list was 2025-26. Standings now read `season=2026` (ESPN serves the 2026-27 table), and the 20 clubs are this season's: Coventry, Hull and Ipswich in, with bios and share cards.
- Burnley, West Ham and Wolves move to `FORMER_CLUBS`: their indexed pages still resolve and prerender, labelled 2025-26. URLs stay on the canonical `/premier-league-2025-26` slug (doc 17).
- `generate-entity-og.mjs` reads the season from the club module and accepts `OG_ONLY=slug,slug`.

## v0.89.9 — 2026-10-02 — audit security + ops entry

- **Proxy:** GET/HEAD only; the paid API-Football key is relayed only for the read paths the app uses (fixtures, lineups, statistics, squads, top scorers/assists, teams, standings, status); the dead football-data provider is gone.
- **Derby:** the state response carries the caller's own votes, so it is `private, no-store` instead of edge-cached for everyone.
- **Voter hash:** no literal fallback secret; a per-instance random one if no env secret exists.
- **Guest merge:** one batch upsert instead of up to 100 sequential calls.
- **Invite landing:** between matchdays the CTA goes to the grup home (the code stays in the URL); a signed-in member sees "Kamu sudah gabung — buka grup".
- **Skor:** link to the sport hubs (`/beranda`).
- **`enter-result`** admin action (doc 17 §2.3): ops entry of fixtures for feedless competitions and of results through the same finalise-and-score path as `score-fixture`.

## v0.89.8 — 2026-10-02 — claim on any sign-in

- One shared claim routine (`src/pickem/claim.js`) used by `/auth/callback` and by a root-level `ClaimOnSignIn` that runs only when the device holds guest picks or an invite. A magic link that falls back to the site root (redirect not on the Supabase allowlist) now still claims the picks and joins the grup.
- `onSession()` in the API seam; tests for the claim routine (129 total).
- State doc: launch-readiness table (RLS apply, auth email cap of 2/hour with custom SMTP off, redirect allowlist, invoice).

## v0.89.7 — 2026-10-01 — install prompt

- Profile offers the PWA install prompt when the browser allows it (`promptInstall` was never called anywhere).

## v0.89.6 — 2026-10-01 — audit polish

- Desktop: the 232 px left-rail offset applies only to shells with a tab bar, so the pick sheet and sign-in are centred at ≥ 900 px.
- Edisi Malam: the five direct `--g4-ink` uses now use `--g4-text` / `--g4-ink-block`.
- One avatar palette (`src/pickem/avatar.js`) instead of five copies.
- Seam guard (`scripts/check-seam.mjs`) in the build: only `api.js` may import Supabase.
- Unused dependencies removed: tailwindcss, postcss, autoprefixer, @sentry/vite-plugin.
- Tests for the registry, share URLs and avatar palette (125 total); the adding-a-sport checklist lives in `docs/02-PLATFORM-CONTRACT.md`.

## v0.89.5 — 2026-10-01 — legacy screens deleted

- The 20 unmounted navy Pick'em and legacy NBA bracket screens are gone (their routes already redirected since v0.88.0).

## v0.89.4 — 2026-10-01 — register fix

- The Derby share card and page said "Prediksi gue" (audit stale-copy item); now "Prediksiku". v0.89.3 failed the register guard on Vercel once the guard covered `api/`.

## v0.89.3 — 2026-10-01 — doc 17 leftovers

- `api/billing.js` (9/12 Node): Midtrans Snap create-order, signature-checked webhook that upserts `entitlements` idempotently on `(provider, provider_ref)` and lifts the owner's grup tier, order status. Answers 503 `billing_not_configured` until `MIDTRANS_SERVER_KEY` is set (KYB).
- `score-fixture` accepts `advancer` for a knockout tie decided on penalties (score stays a draw for tiers; the bracket reads the advancer).
- `leagues.formats` retired from the API; migration `0023_drop_formats.sql` written (apply after this version is live).
- Vocabulary guard now scans `api/` as well.
- Seven dead feature flags deleted from `src/lib/flags.js`.
- `content-cron.yml` shellcheck findings fixed.

## v0.89.2 — 2026-10-01 — Kabar reads the real index

- The content index is `{ articles }` with an `approved` flag (60 of 175 approved); Kabar listed nothing because it expected an array and filtered on the review flag.

## v0.89.1 — 2026-10-01 — S3 hotfix

- v0.89.0 never deployed: the vocabulary guard rejected the rules page ("tanpa taruhan" / "no betting" are banned words even when negated). Reworded to "yang dipertaruhkan cuma gengsi".
- `pickem_share` analytics event (card, channel) for the share-card CTR read in PostHog.
- State doc: manual grant runbook and the post-S3 open items.

## v0.89.0 — 2026-10-01 — S3 Retention

- **Papan Nasional:** `leaderboard-national` action (points board from the Spec v1 view, streak board from `streaks(kind='correct')`, your own row pinned when signed in) and the `/papan` page, linked from Main.
- **Klasemen:** Nyaris column (from the 0021 view) on GrupHome and the national board.
- **Rules:** `/aturan` — the ladder, jagoan, underdog, templates, Gugur, tiebreaks, and "kenapa gratis"; linked from the pick sheet ⓘ, GrupHome and Papan.
- **Share:** "Bagikan klasemen" (g4-juara) on GrupHome and "Bagikan pick-ku" (g4-matchday) after a pick, through the Web Share API with the PNG as a file when the browser allows, else link, else clipboard.
- **PWA:** a tap-to-reload toast on service-worker `controllerchange`; SW cache version bumped and the precache list moved to the shell routes; manifest shortcuts (Pick, Grup, Skor), description and theme colours on the 4a paper (light and dark).
- **Kabar:** a static digest of the published content index at `/kabar`; the tab is live.
- **Hubs:** `/premier-league-2026-27` and `/super-league-2026-27` redirect to the canonical 2025-26 slugs; `/beranda` NBA calls go through `/api/proxy`.
- **Docs:** collapsed to `00-STATE`, `01-PRODUCT`, `02-PLATFORM-CONTRACT`, `03-DESIGN` (+ doc 17/18 and audits); everything else in `docs/archive/`; `CLAUDE.md` rewritten.

## v0.88.0 — 2026-10-01 — S2 Platform

One registry, two new competitions, the shell owns create/login/profile, and the entry bundle is under 100 KB.

- **Registry:** `src/pickem/competitions.js` is the single source (doc 17 §2.1); `competitions.json` is generated (`npm run registry`) and `npm run build` fails on drift. Skins, the invite OG card, create-league validation, server defaults, both backfill scripts and the football workflow matrix read it.
- **Rows:** `LIGA1-2026-27` (ESPN `idn.1`, league shape, matchweeks created from the feed, 18 teams seeded with three-letter codes) — ESPN has no 2026/27 Liga 1 data yet, so the feed is marked pending; `NBA-2026-27` (regular season, weeks from the Oct 19 opening week, 81 fixtures seeded). NBA scanner re-enabled without the custom user agent and limited to NBA months; one green run each for scanner, NBA backfill and the registry-driven football matrix.
- **4a screens:** `/grup/baru` wizard (name, competition, Santai/Standar/Sultan template → `scoring_config.template`), `/masuk` (+ `/login` alias) and `/profil` with logout inside the chrome gate; commissioner approvals with the upgrade sheet (`src/pickem/pricing.js`, order link from `VITE_ORDER_URL`). The navy `/pickem/*` screens and the legacy NBA bracket routes now redirect.
- **PickSheet:** single-row reads, lock via one timeout, "x dari y pick MW" progress and next-pick chaining.
- **Hygiene:** `api.js` 15 s read cache with in-flight dedupe and write invalidation; Skor polling pauses while hidden; the 1 Hz tick lives in `Countdown4a`.
- **Bundle:** Sentry and PostHog load after consent, `Home.jsx` lazy, Supabase client deferred (proxy, imported on first use): entry 232 → 98 KB gzip.

## v0.87.0 — 2026-10-01 — S1 Truth

The loop is true end to end: a pick made from an invite joins the grup, a guest's picks and invite are claimed on first login, and every screen writes through the API seam.

- **Scoring:** `scoring-core.js` mirrors the Spec v1 SQL; 56 shared vectors run in JS (`npm test`) and against the SQL pure functions in prod (`node scripts/test-scoring-parity.mjs`). `src/lib/pickemScoring.js` retired.
- **Dispatcher:** new `get-fixture`, `get-prediction`, `update-profile`; `upsert-prediction` writes `matchday` and stamps `league_members.last_predicted_at` (tiebreak 4); `league-detail?id=` returns `invite_code` only to the owner or an active member (by code it is still public, as the code is the proof); admin actions compare `x-admin-token` only, with `crypto.timingSafeEqual`; `/api/auth/callback` rejects `next` values that start with `//` and defaults to `/`; `list-fixtures` accepts `status=postponed`.
- **Join and claim:** PickSheet confirm joins the invite's grup when signed in and stores the invite code for guests; AuthCallback claims guest picks, joins the stored grup, defaults `next` to `/`, and skips the favourites onboarding for Pick'em routes; GrupHome shows "Klaim pick & gabung" to guests and "Gabung grup" to signed-in non-members. The four direct Supabase writes (NicknameNudge4a, Profile, GrupJoin, PredictingHub) go through `update-profile` / `league-detail`.
- **Gugur:** survivor lives are per grup — `upsert-survivor-pick` takes `league_id`, checks membership and the grup's toggle, and releases the old team when the matchday's pick changes; `list-survivor` and `survivor-board` read by grup. Copy: "Seri = gugur".
- **Copy and provisional points:** PickSheet shows "Skor tepat 5 · hasil + selisih 3 · hasil 2 · nyaris 1 · ★ ×2"; Skor live tiles and the GrupHome points tile show "+N sementara" from `useProvisionalPoints`.
- **Not done:** the "share4a.js streak card" copy change — no such card exists in the repo (share cards are `api/og-recap.js?type=g4-*`, none of them a streak card). The S3 Streak board will carry "pick tepat beruntun".

## Unreleased — S1 step 2: migration 0022 RLS close (written, not yet applied)

- **Migration:** `supabase/migrations/0022_rls_close.sql` — no client inserts or updates on `league_members` (join/approve/grant stay server-side), prediction writes limited to pick columns on the user's own row before lock (`awarded_points`, `base_points`, `tier` and the other audit columns are server-only), `leagues` writes server-only, scoring/badge/streak functions executable by `service_role` only, anon loses the roster and prediction grants. Tested on a local PG16 with `supabase/tests/0022_rls_close.test.sql`.
- **Tooling:** `scripts/rls-attack.mjs` signs in as a throwaway user and tries every hole with a real JWT; exit 1 while any succeeds. Against prod before 0022 it found 15 holes, including creating a league directly and anon executing `pickem_score_fixture`.

## v0.86.1 — 2026-10-01 — S1 step 1: migration 0021 (applied 2026-10-01, EPL re-scored)

- **Migration:** `supabase/migrations/0021_scoring_v1.sql` — Scoring Spec v1 (doc 17 §1): ladder 5/3/2/1 with `predictions.tier`, jagoan ×2 flat with penalty off by default, consensus underdog ×1.5 under 30 %, stack cap 4×, `streaks.kind`, survivor per grup (draw = out, no pick = out, revived on correction), `league_members.base_points`, `fixtures.status = 'postponed'`, lock follows kickoff, M8 badges, bracket group_rank scoring with Spec v1 points, per-grup template config (Santai/Standar/Sultan) honoured in grup caches. Tested on a local PG16 with `supabase/tests/0021_scoring_v1.test.sql`.
- **Phase A (this deploy):** `predict.js`, `list-profile.js`, `fixtures.js` no longer select `grup_bonus_points` / `p_*`, so 0021 can be applied without breaking picks or fixture lists. Apply 0021 only after this version is live.

## v0.86.0 — 2026-10-01 — S0 Rescue

EPL had never scored. ESPN renamed the eng.1 `season.slug` and the football backfill skipped every event for 40 days while the cron exited green and the health alarm sat red with no reader.

- **Fix:** `scripts/backfill-fixtures-football.mjs` accepts any `season.slug` for league-shape competitions; draws on league fixtures are a result, not a "KO draw without shootout" skip.
- **Fix:** matched fixtures take ESPN's kickoff time and move `lock_at` with it (MD6 was seeded at 14:00Z for all ten games; ESPN has 11:30Z, 14:00Z and 16:30Z).
- **Fix:** rolling ESPN window reaches back to the earliest past non-final fixture (cap 120 days), so a run after an outage catches up by itself.
- **Hardening:** ESPN non-200 is a job failure (one retry), fixture reads paginate past 1000 rows, every run writes a JSON summary.
- **CI:** `football-backfill.yml` gains a verify step that fails when past non-final fixtures exist but zero source events matched. New `health-watch.yml` every 30 min fails on `scoring.ok == false` or any red competition.
- **Chrome:** bare `/grup` is a 4a route (no legacy masthead or bottom nav); `SportFooter` gated off 4a routes; TabBar Main goes to `/`; EN lock countdown reads `1d 2h` (ID keeps `1h 2j`).
- **Housekeeping:** README describes the Pick'em platform; `package.json` version matches `APP_VERSION`; CLAUDE.md function budget is 8/12 Node, edge exempt; docs 17/18 and the 2026-10-01 audit added; `docs/00-STATE.md` created from HANDOVER; this file created.
- **Not changed:** `vercel.json` Cache-Control. Verified in prod that function-set `Cache-Control` headers are honoured (health returns its own `s-maxage`, list-fixtures is an edge HIT). The audit measured with `curl -I`; the dispatcher answers HEAD with 405.
