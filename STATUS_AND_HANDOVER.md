# Gibol — Playoff Pick'em v3 & APAC Regional Platform Status (`v2.1.0`)

**Finalized Date:** 2026-12-02 *(KAS Arena v2.1 Redesign, KAS Admin Live Connection & Full SEO/GEO Shipped)*  
**Live Production:** `https://www.gibol.co`  
**Publisher & Studio Unit:** **KAS Studio** (`KAS-11` · `id.kasstudio.gibol` · South Jakarta, Indonesia · `admin.kasstudio.id`)  
**Live Version:** `v2.1.0` (branch `main`, repo `https://github.com/adesulco/nba-playoffs-monitor.git`)  
**Local Canonical Repo:** `/Users/user/Developer/2. KAS/KAS Studio/gibol`  
**Local Docs Mirror:** `/Users/user/Documents/4. Ventures/Gibol/GIBOL_PLAYOFF_PICKEM_STATUS_2026-12-01.md` *(Note: iCloud Documents move paused per 26 Nov 2026 FILING_RULES §9 freeze)*  
**Supabase Project:** `egzacjfbmgbcwhtvqixc` (Postgres 17 · migrations `0024`–`0028` **applied & verified**, `28/28` RLS checks PASS)  
**Vercel Project:** `nba-playoffs-monitor` (Hobby plan · **8/12 Node functions**, edge functions exempt)

---

## 1. Quick Start for Next Developer

```bash
cd "/Users/user/Developer/2. KAS/KAS Studio/gibol"
npm install
npm test                            # 13 suites, Vitest unit tests (scoring, topology, regional TZ & currency)
npm run registry                    # Syncs src/pickem/competitions.json after editing competitions.js
npm run build                       # test + check-registry + check-seam + check-vocab + vite build + prerender
node scripts/check-api-columns.mjs  # Probes all 87 API/script Supabase selects against live prod
node scripts/rls-attack.mjs         # Live RLS penetration verification (25/25 controls)
DEV_API_PROXY=https://www.gibol.co npm run dev
```

### Non-Negotiable Repo Guards (Enforced by `npm run build` & `health-watch.yml`)
1. **Seam Rule (`scripts/check-seam.mjs`):** Under `src/pickem/`, **ONLY** `src/pickem/api.js` may import `../lib/supabase.js`. All screen auth, DB, billing, and ops calls go through `src/pickem/api.js`.
2. **Registry Sync (`scripts/check-registry.mjs`):** `src/pickem/competitions.js` is the single source of truth. Run `npm run registry` after every edit to regenerate `src/pickem/competitions.json`.
3. **Vocabulary, Register & Glossary (`scripts/check-vocab.mjs`):**
   - Zero gambling/betting/cash-prize words (`judi`, `taruhan`, `bet`, `odds`, etc.). Prestige-only (`gengsi`) + physical merch/voucher partner slots.
   - Strict `kamu/-mu` Bahasa Indonesia register (never `lo`, `gue`, `lu`).
   - Social unit in `src/pickem/` copy is always **`grup`** (never `league` / `liga` except official competition titles).
4. **Function Budget & API Column Sweep:** Stay ≤ 12 Node functions on Vercel Hobby (currently **8/12**; add new Pick'em actions inside `api/_lib/pickem/*.js` dispatched via `api/pickem.js`). Every literal `.from('t').select('cols')` in `api/` and `scripts/` (`87/87` passing) is probed nightly by `health-watch.yml` (`scripts/check-api-columns.mjs`).
5. **Satori Static Fonts:** Never pass variable `.woff2` fonts to `@vercel/og` (`api/og-recap.js` uses pre-tested static `.ttf` weights).
6. **Outbound Brand Guardrails:** Never place personal founder names or personal Gmail addresses in any outbound email (`masuk@gibol.co`, sender display name `Gibol`).

---

## 2. Everything Shipped & Verified (`v0.90.0` → `v0.92.0`)

### Wave 1 — Playoff Pick'em v3 Core (`v0.90.0`, `bd3c413`)
- **D1 (Playoff Windows + 5-Week Run-Ins):** 10 Playoff/Run-In tentpoles (`M8-KO-2027`, `ID-Masters-2027`, `UCL-KO-2026-27`, `NBA-Playoffs-2027`, `SUDIRMAN-2027`, `EPL-RUNIN-2027`, `LIGA1-RUNIN-2027`, `ID-Open-2027`, `IBL-Playoffs-2027`, `AFC-ASIAN-CUP-2027`) + 6 legacy/archive rows retained for DB/health continuity.
- **D2 (Esports Tier 1):** `M8-KO-2027` (`double-elim` + Bo5/Bo7 series score) and `badminton` skins (`#C81E3A`, `#1F7A3D`).
- **D4 (3-Layer Playoff Loop):**
  1. Zero-login client-side **Skenario Simulator** (`/simulasi/:comp`, Rp 0 DB cost → `1080×1080` dark Satori PNG `g4-bracket` → 1-tap WA grup creation).
  2. Universal **5-Shape Playoff Bracket** (`/bagan/:comp`: `double-elim`, `single-elim`, `two-leg-ko`, `playoff-series`, `group-plus-ko`) + **`Babak Baru` (0.75× Second Chance)**.
  3. **Match/Series Pick Sheet** (`5/3/2/+1 Nyaris`, `★ Jagoan` ×2, `Underdog` ×1.5). `Gugur` survivor is disabled on new playoff competitions.
- **D5–D7:** Unified `www.gibol.co`, 3-tab nav (`Main · Grup · Skor`), paused daily `content-cron.yml`, Bahasa default (`gibol:lang:v2`), 1-tap Google OAuth (`signInWithGoogle`) alongside Magic Link.

### Wave 2 — Redesign, Social X-Ray, Rollover, Ops & Billing (`v0.91.0`–`v0.91.1`, `7763380` / `3de8986`)
- **P1:** Unified `Total = Poin Bagan + Poin Laga` Klasemen (`Total · Bagan · Laga` pills + pre-lock `"belum isi bagan"` WA colek); `/g/:code` routes straight to `/bagan/:comp?grup=:code` pre-lock.
- **P2:** Hybrid Connected Visual Bracket Tree `[Kartu Babak] ↔ [Pohon Bagan]` (`TopologyTree4a.jsx`), post-lock `Intip Bagan Teman` X-Ray (`peer-bracket.js`), Grup Champion Consensus, and double-elim-aware `Maks Sisa` (`computeMaxAlivePoints`).
- **P3:** Winner-smart sport-native `PickSheet` (MLBB Bo5/Bo7, Badminton gim/tie, Basketball margin bands `1–5`/`6–10`/`11–15`/`16+`, winner-filtered Football scorelines).
- **P4:** Pure Playoff Command Center on `/` (`MainShell.jsx`) with Playoff Tentpole calendar ribbon, `ID/EN` + `☾/☀` toggles, and legacy `⌘K` tooltip gated off Sistem 4a.
- **P5:** 1-Tap Commissioner Rollover + `Lemari Trofi` (`scoring_config.trophies` + `public.league_seasons` mirror) + 1-Tap Sibling Roster Clone.
- **P6:** Mobile `/ops` 4a Live Admin Console (`Ops4a.jsx`, `ops-playoff.js`) for 2-tap bracket/match scoring, live seed overrides, and 1-tap manual pass activation.
- **P7:** Dual-Mode Checkout (`api/billing.js`, `UpgradeSheet4a.jsx`) supporting Midtrans Snap QRIS (`Rp79.000`/`Rp249.000`), Stripe Checkout (`\$19`/`\$49` USD), and instant manual QRIS code receipt during Jan M8 Beta.

### Wave 3 — Production Hardening, Push Reminders, Partner Pools & Auto-Sync (`v0.92.0`)
- **Live DB Migrations Applied & Verified (`0024`, `0025`, `0026`):**
  - `0024_leaderboard_views_close`: Closed anon/authenticated access to `leaderboard_competition`, `leaderboard_league`, and `leaderboard_matchday` (`security_invoker = on`). Verified **25/25** via `scripts/rls-attack.mjs`.
  - `0025_playoff_topologies`: Created `public.league_seasons` (with member-read RLS) and `brackets.entry_phase` / `brackets.phase_multiplier`.
  - `0026_playoff_topology_state`: Created normalized service-role table `public.playoff_topology_state` (`competition`, `season`, `state jsonb`, `updated_at`) replacing the legacy `ce_league_state` reference. Verified **87/87** via `scripts/check-api-columns.mjs`.
  - `0027_security_advisor_hardening` (`v0.92.1`): Revoked `anon`/`public` execute on `public.is_league_member(uuid, uuid)` (`lint 0028` cleared) and pinned `search_path = public` on 4 helper functions (`lint 0011` cleared). Verified **25/25** via `scripts/rls-attack.mjs` and live browser QA **5/5** across `/`, `/simulasi/M8-KO-2027`, `/bagan/M8-KO-2027`, `/ops`, and `/p/demo-nobar`.
- **60-Minute Playoff Lock Web Push Reminders:**
  - `api/_lib/pickem/playoff-lock-reminders.js` (+ unit tests) integrated into `/api/cron/nba-close-game-scan` (0 extra Vercel functions).
  - `.github/workflows/push-scanner.yml` upgraded to run year-round every 10 minutes across all 12 months.
  - Zero-SDK-on-mount opt-in toggle (`playoff_lock = 'on'`) added to `Profile4a.jsx` (F-015 privacy compliant).
- **Creator / Watch-Party Branded Partner Pools (`gibol.co/p/:slug`) & Komandan Rewards:**
  - Vanity route `/p/:slug` (SPA + WhatsApp/OG crawler unfurl in `api/g/[code].js` + `vercel.json`) backed by `leagues.tier = 'sponsor'` + `scoring_config.sponsor` + `sponsor_pool` entitlement.
  - Partner Banner + Komdigi-safe Merch/Voucher slot on `InviteLanding.jsx` and `GrupHome.jsx`, `"PARTNER RESMI"` frame on `1080×1080` & `1200×630` Satori share cards (`share4a.js`), and 1-tap Partner Publisher form in `/ops` (`ops-playoff.js` `sub_action: 'set-sponsor'`).
  - **Komandan Rewards (`rollover-league.js`):** Grups completing a Playoff with `≥ 8` active members automatically unlock a complimentary Playoff Pass on rollover (`komandan_reward_granted: true`).
- **Automated ESPN Knockout Bracket Sync:**
  - `api/_lib/pickem/espn-bracket-sync.js` (+ unit tests) wired into `scripts/backfill-fixtures-football.mjs` (UCL two-leg aggregate + Final) and `scripts/backfill-fixtures-nba.mjs` (NBA Bo7 series wins `4-0..4-3`) to auto-update `playoff_topology_state` and auto-rescore all brackets hands-free.

### APAC Regional Revamp Waves 0–3 (`v0.93.0`, `2026-12-02`)
- **KAS Studio Onboarding (`KAS-11`):** Relocated repo to `/Users/user/Developer/2. KAS/KAS Studio/gibol`, registered `id.kasstudio.gibol` in `kas-admin` (`0019_onboard_gibol.sql`), added UU PDP `/privacy.html` & `/support.html` + `src/lib/kasAdminIntake.js` (`verify:portfolio-privacy` **18/18** repos PASS), and archived 42 legacy root ship-notes/design-handoffs into `docs/archive/`.
- **Wave 0 — Dynamic APAC Timezone & Multi-Currency Billing:** `src/lib/timezone.js` (`WIB` / `WITA` / `WIT` / `SGT` + kickoff-instant DST-accurate `AEST`/`AEDT`, `ACST`/`ACDT`, `AWST` with 1-tap header cycling) and `src/pickem/pricing.js` + `api/billing.js` (`IDR` Midtrans QRIS + `SGD` / `AUD` / `USD` Stripe Checkout).
- **Wave 1 — Playoff Pick'Ems Forgiving Brackets, Dynamic Reseeding & `/tools` Predictors:** `forgiving_round` default knockout scoring + `reseedOf` highest-vs-lowest seed pairing (`playoffTopology.js`, `GrupCreate4a.jsx`, `ops-playoff.js`, `league-detail.js`), plus zero-login `/tools` & `/tools/:leagueSlug` regional standings/ladder predictors (`tablePredictor.js`, `Tools4a.jsx`) across Super League ID, Premier League, Singapore SPL, and Australia AFL (`?t=` base36 sharing + proximity scoring).
- **Wave 2 — Regional APAC Tentpoles, Squiggle AFL Mapper & Superbru Awards:**
  - Added `SPL-RUNIN-2027`, `PROLIGA-FF-2027`, `AFL-FINALS-2027`, and `NRL-FINALS-2027` (`competitions.js` + `competitions.json`), enabled Voli Bo5 set scores (`3–0`/`3–1`/`3–2`), and added the `footy` skin (`--g4-sport-footy: #0F4C81`) with AFL & NRL margin bands (`sportSkins.js`, `PickSheet.jsx`).
  - Added Australian Top-8 Qualifying/Elimination `doubleChance` Finals topologies (`AFL-FINALS-2027`, `NRL-FINALS-2027`) + Proliga Final Four (`PROLIGA-FF-2027`) in `playoffTopology.js`, plus the 18-club Squiggle public API mapper (`api/_lib/pickem/squiggle-afl.js`).
  - Added Superbru-style Weekly Round Winner Cap (`Topi Pekan` `🧢` / `latest_round_cap` + `round_caps`) and Total Distance from Margin (`TDM` `margin_distance_avg`) leaderboard tiebreakers (`api/_lib/pickem/superbru-awards.js`, `league-detail.js`, `GrupHome.jsx`, `Aturan4a.jsx`).
- **Wave 3 — Satori Share Cards (`/tools` & `Topi Pekan`) + Post-Lock Matchday Crowd Consensus (`18/18` suites):**
  - Wired dynamic `1200×630` `<SEO image={...} />` unfurl cards and `1080×1080` WhatsApp/IG Satori share cards for `/tools/:leagueSlug` standings predictions (`Tools4a.jsx`) and 1-tap `Topi Pekan` weekly winner shares (`GrupHome.jsx`, `share.test.js`).
  - Built anti-peek post-lock matchday crowd consensus (`api/_lib/pickem/fixture-consensus.js`, `api/pickem.js`, `src/pickem/api.js`, `PickSheet.jsx`) surfacing `Suara Publik` outcome splits, top picked scorelines/margins, and `< 25%` `⚡ ×1.5` Underdog badges once a fixture locks — keeping **8/12** Vercel Hobby Node functions.

### Unified Master Waves A0–A6 (`v1.0.0`, `2026-12-02`)
- **Wave A0 & A1 — Live `v0.93.0` QA, `KAS-11` Onboarding & RLS/Column Audit:** Committed the 4 `KAS-11` onboarding files in `kas-admin` (`2f53430`), applied `onboard_gibol_kas11` live on `kas-admin` Supabase (`oxciczkwxwcvjliamxsh`), verified HTTP 200 & clean UI across all `13/13` production routes on `https://www.gibol.co`, and passed `check-api-columns.mjs` + `rls-attack.mjs`.
- **Wave A2 — Auth Callback & Multi-Currency Webhook Hardening:** Disabled Vercel auto-`bodyParser` on `api/billing.js` so Stripe `Stripe-Signature` HMAC-SHA256 verifies exact raw JSON payloads (supporting multi-`v1` key rotation and `±300s` replay protection) alongside Midtrans SHA-512 QRIS (`IDR` / `SGD` / `AUD` / `USD`). Expanded `PICKEM_ROUTE` in `AuthCallback.jsx` (`/tools`, `/p/:slug`, `/ops`) and added `scripts/verify-auth-billing-config.mjs`.
- **Wave A3 — Automated APAC Data Feeds & `/ops` Preset Seed Loaders:** Shipped `scripts/backfill-fixtures-afl.mjs` + `.github/workflows/afl-backfill.yml` consuming Squiggle (`https://api.squiggle.com.au/?q=games;year=2027`, `User-Agent: Gibol.co (masuk@gibol.co)`) with automated `AFL-FINALS-2027` Top-8 `doubleChance` bracket sync (`espn-bracket-sync.js`); extended `scripts/backfill-fixtures-football.mjs` for `SPL-RUNIN-2027` (`HGU` tricode collision-safe); added 1-tap `/ops` preset seed & fixture loaders (`load-preset-seeds`) for `PROLIGA-FF-2027` and `NRL-FINALS-2027`.
- **Wave A4 — Grup Season Table Contests (`/tools` Connected to Grup):** Created and live-applied `0028_table_predictions.sql` (`public.table_predictions`, `28/28` `rls-attack.mjs` PASS), added `upsert-table-prediction` & `list-table-leaderboard` under `api/_lib/pickem/` dispatched via `api/pickem.js` (0 new Vercel Node functions), and wired **Kunci ke Grup** on `Tools4a.jsx` + **`Klasemen Tebakan`** on `GrupHome.jsx`.
- **Wave A5 — Regional Push & 1-Tap `Rekap Pekan WA` Digest:** Localized `playoff-lock-reminders.js` push copy in `WIB · SGT · AEST/AEDT`, wired automated post-matchday `Topi Pekan` (`🧢`) winner push notifications into `api/cron/nba-close-game-scan.js`, and added the 1-tap **Rekap Pekan WA** digest (`Topi Pekan` + sharpest `TDM` margin predictor + `< 25%` `⚡ ×1.5` Underdog hits) on `GrupHome.jsx`.
- **Wave A6 — Capacitor 8 Native App Shell (`id.kasstudio.gibol` `v1.0.0`):** Wrapped Sistem 4a in Capacitor 8 (`capacitor.config.json`, `ios/`, `android/`, JDK 21 `scripts/release-android.sh`, `scripts/sync-capacitor-shell.mjs`, `MOBILE_BUILD.md`) with native WebView origin/CORS routing, `PrivacyInfo.xcprivacy` (`NSPrivacyTracking = false`), `AD_ID` stripped, and byte-identical `privacy.html` & `support.html` parity verified via `kas-admin` `verify:portfolio-privacy`.

---

## 3. Architecture & Key File Map

| Layer | Files |
|---|---|
| **Registry & Sport Skins** | `src/pickem/competitions.js`, `src/pickem/competitions.json`, `src/pickem/sportSkins.js`, `src/styles/tokens-4a.css`, `src/pickem/registry.test.js` |
| **5-Shape Bracket Engine** | `src/pickem/playoffTopology.js`, `src/pickem/playoffTopology.test.js` |
| **Sistem 4a Screens** | `src/pickem/MainShell.jsx` (`/`), `src/pickem/Simulasi4a.jsx` (`/simulasi/:comp`), `src/pickem/Bracket4a.jsx` (`/bagan/:comp`), `src/pickem/GrupHome.jsx` (`/grup/:code`), `src/pickem/InviteLanding.jsx` (`/g/:code` & `/p/:slug`), `src/pickem/PickSheet.jsx` (`/pick/:id`), `src/pickem/Login4a.jsx` (`/masuk`), `src/pickem/Profile4a.jsx` (`/profil`), `src/pickem/Ops4a.jsx` (`/ops`) |
| **4a Shared Components** | `src/pickem/components/TopologyTree4a.jsx`, `src/pickem/components/TabBar4a.jsx`, `src/pickem/components/SideRail4a.jsx`, `src/pickem/components/UpgradeSheet4a.jsx`, `src/pickem/components/primitives4a.jsx` |
| **Client Seam & Guest Claim** | `src/pickem/api.js`, `src/pickem/guestStore.js`, `src/pickem/claim.js`, `src/pickem/pricing.js`, `src/lib/AppContext.jsx`, `src/pages/AuthCallback.jsx` |
| **Server API (`8/12` Node)** | `api/pickem.js` → `api/_lib/pickem/{league-detail,get-bracket,upsert-bracket,peer-bracket,rollover-league,ops-playoff,topology-state,league-config,playoff-lock-reminders,espn-bracket-sync}.js`; `api/billing.js`; `api/cron/nba-close-game-scan.js`; `api/g/[code].js`; `api/_lib/og/share4a.js` |
| **Database Migrations** | `0024_leaderboard_views_close.sql`, `0025_playoff_topologies.sql`, `0026_playoff_topology_state.sql`, `0027_security_advisor_hardening.sql` *(all applied & verified live)* |

---

## 4. Remaining External Dashboard Credentials (Owner-Only, Zero Code Left)

All engineering, database schema, RLS hardening, live browser QA, and automation items are **100% complete and feature-frozen for Dec 2026 internal dogfooding**. Only external dashboard settings remain for the owner before Dec dogfooding / Feb paid rollout:

1. **Google OAuth (Supabase → Auth → Providers → Google):**
   - Create OAuth 2.0 Web Client in Google Cloud Console with Authorized Redirect URI `https://egzacjfbmgbcwhtvqixc.supabase.co/auth/v1/callback`.
   - Paste Client ID & Secret into Supabase → Auth → Providers → Google; confirm `https://www.gibol.co/masuk` and `https://www.gibol.co/auth/callback` are in Redirect URLs.
2. **Resend Custom SMTP (`Gibol <masuk@gibol.co>`):**
   - Verify `gibol.co` DNS in Resend (`resend._domainkey` TXT + `send` MX/TXT in GoDaddy).
   - In Supabase → Auth → SMTP Settings: enable Custom SMTP (`smtp.resend.com`, port `465`, user `resend`, password = Resend API key, sender email `masuk@gibol.co`, sender name `Gibol`).
   - In Supabase → Auth → Rate Limits: raise email send cap from `2/hr` to `100/hr`.
3. **Supabase Auth Attack Protection (1-Click):**
   - Enable **Leaked Password Protection** (`HaveIBeenPwned` check) in Supabase → Auth → Attack Protection to clear the final Auth advisor warning.
4. **Jan M8 Beta Upgrades (Locked Decision Q3):**
   - Using built-in **Manual QRIS Code Copy** + `/ops` 1-tap pass grant for Jan 14 M8 Beta (optionally set `VITE_ORDER_URL` to a `https://wa.me/62...` business link in Vercel env if desired).
5. **Before Feb 16, 2027 (`UCL-KO-2026-27` Paid Launch):**
   - Add `MIDTRANS_SERVER_KEY` (+ `MIDTRANS_ENV=production`) and `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` in Vercel env vars; point webhooks to `https://www.gibol.co/api/billing/webhook`.

---

## 5. Launch Ops Runbook (Jan 10–14 M8 Beta → Feb 16 UCL)

1. **Jan 10, 2027 (Post-M8 Swiss Stage):** Open `https://www.gibol.co/ops` → **Unggulan & Laga** tab → update the 8 qualified M8 teams (writes to `playoff_topology_state`, zero redeploy).
2. **Jan 14–23, 2027 (M8 Knockout Matches):** After each Bo5/Bo7 series finishes, open `/ops` → **Skor Bagan** → tap winner + series score (`3-1`, `4-2`). All Full & `Babak Baru` brackets rescore immediately across all grups.
3. **Partner / Watch-Party Pools & Manual Passes:** Open `/ops` → **Aktifkan Pass** tab → activate Playoff/Lifetime Pass in 1 tap OR publish a verified partner/nobar pool at `gibol.co/p/:slug`.
4. **Jan 24, 2027 (Post-M8 Rollover):** Commissioners tap **Lanjut Turnamen Baru** on `/grup/:code` to archive M8 winners into `Lemari Trofi` (triggering Komandan Rewards automatically for grups with `≥ 8` active members).
5. **Feb 12, 2027 (`UCL-KO-2026-27`):** Flip `UCL-KO-2026-27.feed.status` from `'upcoming'` to `'live'` in `src/pickem/competitions.js`, run `npm run registry`, and push — `football-backfill.yml` auto-scores UCL fixtures AND auto-syncs the UCL knockout bracket every 2 hours.
