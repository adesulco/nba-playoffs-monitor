# Gibol — Playoff Pick'em v3 Status & Developer Handover

**Clean Stop Date:** 2026-11-29  
**Live Production:** `https://www.gibol.co`  
**Live Version:** `v0.91.1` (branch `main`, repo `https://github.com/adesulco/nba-playoffs-monitor.git`)  
**Local Canonical Repo:** `/Users/user/Developer/4. Ventures/gibol`  
**Local Docs Mirror:** `/Users/user/Documents/4. Ventures/Gibol/GIBOL_PLAYOFF_PICKEM_STATUS_2026-11-29.md`  
**Supabase Project:** `egzacjfbmgbcwhtvqixc` (Postgres 17)  
**Vercel Project:** `nba-playoffs-monitor` (Hobby plan · **8/12 Node functions**, edge functions exempt)

---

## 1. Quick Start for Next Developer

```bash
cd "/Users/user/Developer/4. Ventures/gibol"
npm install
npm test                # 9 suites, 142/142 Vitest tests (~300ms)
npm run registry        # Syncs src/pickem/competitions.json after editing competitions.js
npm run build           # test + check-registry + check-seam + check-vocab + vite build + prerender
DEV_API_PROXY=https://www.gibol.co npm run dev
```

### Non-Negotiable Repo Guards (Enforced by `npm run build`)
1. **Seam Rule (`scripts/check-seam.mjs`):** Under `src/pickem/`, **ONLY** `src/pickem/api.js` may import `../lib/supabase.js`. All screen auth, DB, billing, and ops calls go through `src/pickem/api.js`.
2. **Registry Sync (`scripts/check-registry.mjs`):** `src/pickem/competitions.js` is the single source of truth. Run `npm run registry` after every edit to regenerate `src/pickem/competitions.json`.
3. **Vocabulary, Register & Glossary (`scripts/check-vocab.mjs`):**
   - Zero gambling/betting/cash-prize words (`judi`, `taruhan`, `bet`, `odds`, etc.). Prestige-only (`gengsi`).
   - Strict `kamu/-mu` Bahasa Indonesia register (never `lo`, `gue`, `lu`).
   - Social unit in `src/pickem/` copy is always **`grup`** (never `league` / `liga` except official competition titles).
4. **Function Budget & API Column Sweep:** Stay ≤ 12 Node functions on Vercel Hobby (currently **8/12**; add new Pick'em actions inside `api/_lib/pickem/*.js` dispatched via `api/pickem.js`). Every literal `.from('t').select('cols')` in `api/` is probed nightly by `health-watch.yml` (`scripts/check-api-columns.mjs`) against live prod.
5. **Satori Static Fonts:** Never pass variable `.woff2` fonts to `@vercel/og` (`api/og-recap.js` uses pre-tested static `.ttf` weights).
6. **Outbound Brand Guardrails:** Never place personal founder names (`"Ade"`) or personal Gmail addresses in any outbound email (`masuk@gibol.co`, sender display name `Gibol`).

---

## 2. Locked Strategic & UX Decisions (`D1`–`D7` & `P1`–`P7`)

### Wave 1 — Playoff Pick'em v3 Core (`v0.90.0`)
- **D1 (Playoff Windows + 5-Week Run-Ins):** Focus exclusively on high-urgency Playoff/Knockout windows (`UCL Knockouts`, `Timnas Cups`, `M8`, `BWF Istora`, `NBA/IBL Playoffs`) plus **5-Week Title Run-Ins** (`EPL-RUNIN-2027`, `LIGA1-RUNIN-2027`). Legacy 38-week regular-season rows remain in background scoring mode only so existing prod fixtures & `health-watch.yml` stay green.
- **D2 (Esports Tier 1):** Include **Mobile Legends Playoffs** (`M8-KO-2027` Jan 14–23, 2027 & `MPL ID` Playoffs) under strict prestige-only anti-judol guardrails (`double-elim` + series score).
- **D3 (2027–2028 Tentpole Sequence):** Dec 2026 internal dogfooding → **Jan 14–23 `M8-KO-2027` Viral Beta** → **Feb 9–14 `ID-Masters-2027` (Istora)** → **Feb 16 – Jun 5 `UCL-KO-2026-27` ("Edisi Sahur" Flagship Paid Launch)** → Apr–Jul (`SUDIRMAN-2027`, `NBA-Playoffs-2027`, `EPL/LIGA1 Run-Ins`, `ID-Open-2027`, `IBL-Playoffs-2027`) → Sep–Dec (`SEA Games`, `MotoGP Mandalika`, `Proliga Final Four`) → **Dec 23, 2027 – Jan 21, 2028 `AFC-ASIAN-CUP-2027` (Timnas Garuda)**.
- **D4 (3-Layer Playoff Loop):**
  1. Zero-login client-side **Skenario Simulator** (`/simulasi/:comp`, Rp 0 DB cost → 1080×1080 dark Satori PNG `g4-bracket` → 1-tap WA grup creation).
  2. Universal **5-Shape Playoff Bracket** (`/bagan/:comp`: `double-elim`, `single-elim`, `two-leg-ko`, `playoff-series`, `group-plus-ko`) + **`Babak Baru` (0.75× Second Chance)**.
  3. **Match/Series Pick Sheet** (`5/3/2/+1 Nyaris`, `★ Jagoan` ×2, `Underdog` ×1.5). `Gugur` survivor is disabled on all new playoff competitions.
- **D5 (Domain, Shell & CMS):** Stay unified on `www.gibol.co`; trimmed Pick'em nav to **3 tabs (`Main · Grup · Skor`)**; kept SEO sport hubs; paused daily `content-cron.yml` schedule until WPP > 10,000.
- **D6 (Bahasa Default):** Flipped default locale to **Bahasa Indonesia (`id`)** via `gibol:lang:v2` in `src/lib/AppContext.jsx` (auto-`en` only outside Indonesian timezones/locales).
- **D7 (Infra, Auth & Billing):** Vercel Hobby (`8/12`), **1-tap Google OAuth (`signInWithGoogle`)** alongside Magic Link, 10-member free cap (`Rp 79.000` / `\$19` Playoff Pass · `Rp 249.000` / `\$49` Lifetime).

### Wave 2 — Redesign, Social X-Ray, Rollover, Ops & Billing (`v0.91.0` – `v0.91.1`)
- **P1 (Unified Klasemen & Smart Invite):** `league-detail.js` + `GrupHome.jsx` combine `Total = Poin Bagan + Poin Laga` with `[Total] · [Bagan] · [Laga]` tabs and pre-lock `"belum isi bagan"` WA colek; `InviteLanding.jsx` routes `/g/:code` straight to `/bagan/:comp?grup=:code` pre-lock.
- **P2 (Connected Bracket Tree & Peer X-Ray):** `TopologyTree4a.jsx` provides toggleable `[Kartu Babak] ↔ [Pohon Bagan]` Connected Visual Bracket Tree (auto-tree on desktop, 162px 3-col fit). `peer-bracket.js` + `GrupHome.jsx` unlock **Grup Champion Consensus**, double-elim-aware **`Maks Sisa` (`computeMaxAlivePoints`)**, and tap-to-inspect **`Intip Bagan Teman`** strictly after `lockAt`.
- **P3 (Sport-Native `PickSheet`):** `PickSheet.jsx` renders winner-filtered Football scorelines, Bo5/Bo7 series scores for MLBB, `2–0`/`2–1` (or `3–0..3–2`) for Badminton, and winning margin bands (`1–5`, `6–10`, `11–15`, `16+`) for Basketball.
- **P4 (Playoff Command Center & Controls):** `MainShell.jsx` (`/`) is scoped strictly to `PLAYOFF_COMPETITION_ORDER` with a Playoff Tentpole calendar ribbon + compact `ID/EN` and `☾/☀` toggles in `MainShell` and `Profile4a`. Legacy `SearchOnboardingTooltip` is gated off Sistem 4a (`v0.91.1`).
- **P5 (1-Tap Rollover, Clone & `Lemari Trofi`):** `rollover-league.js` + `GrupHome.jsx` archive tournament winners into `Lemari Trofi` (`scoring_config.trophies` + optional `league_seasons` mirror) while rolling the same `grup` + `invite_code` to the next tentpole, or cloning the active roster into a sibling `grup` for overlapping tournaments.
- **P6 (Mobile `/ops` Console & Auto-Rescorer):** `Ops4a.jsx` (`/ops`) + `ops-playoff.js` + `topology-state.js` (`ce_league_state`) let ops update seeds, tap series/match results to auto-rescore all Full & `Babak Baru` brackets, add/score fixtures, and activate passes by `invite_code` in 1 tap.
- **P7 (Dual-Mode Checkout):** `api/billing.js` + `pricing.js` + `UpgradeSheet4a.jsx` support Midtrans Snap QRIS (IDR), Stripe Checkout (`\$19`/`\$49` USD), and an instant Manual QRIS code receipt during Jan M8 Beta.

---

## 3. Architecture & Key File Map

| Layer | Files |
|---|---|
| **Registry & Sport Skins** | `src/pickem/competitions.js`, `src/pickem/competitions.json`, `src/pickem/sportSkins.js`, `src/styles/tokens-4a.css`, `src/pickem/registry.test.js` |
| **5-Shape Bracket Engine** | `src/pickem/playoffTopology.js`, `src/pickem/playoffTopology.test.js` |
| **Sistem 4a Screens** | `src/pickem/MainShell.jsx` (`/`), `src/pickem/Simulasi4a.jsx` (`/simulasi/:comp`), `src/pickem/Bracket4a.jsx` (`/bagan/:comp`), `src/pickem/GrupHome.jsx` (`/grup/:code`), `src/pickem/InviteLanding.jsx` (`/g/:code`), `src/pickem/PickSheet.jsx` (`/pick/:id`), `src/pickem/Login4a.jsx` (`/masuk`), `src/pickem/Profile4a.jsx` (`/profil`), `src/pickem/Ops4a.jsx` (`/ops`) |
| **4a Shared Components** | `src/pickem/components/TopologyTree4a.jsx`, `src/pickem/components/TabBar4a.jsx`, `src/pickem/components/SideRail4a.jsx`, `src/pickem/components/UpgradeSheet4a.jsx`, `src/pickem/components/primitives4a.jsx` |
| **Client Seam & Guest Claim** | `src/pickem/api.js`, `src/pickem/guestStore.js`, `src/pickem/claim.js`, `src/pickem/pricing.js`, `src/lib/AppContext.jsx`, `src/pages/AuthCallback.jsx` |
| **Server API (`8/12` Node)** | `api/pickem.js` → `api/_lib/pickem/{league-detail,get-bracket,upsert-bracket,peer-bracket,rollover-league,ops-playoff,topology-state,league-config}.js`; `api/billing.js`; `api/_lib/og/share4a.js` (`g4-bracket`) |
| **Database Migrations** | `supabase/migrations/0024_leaderboard_views_close.sql`, `supabase/migrations/0025_playoff_topologies.sql` |

---

## 4. Pending Owner / Dashboard Actions (Before Jan 14, 2027 M8 Public Beta)

> All `v0.91.1` features run cleanly on the existing live Supabase schema today (using `brackets`, `picks`, `ce_league_state`, and `leagues.scoring_config`), so nothing in prod is broken while these dashboard steps are completed.

1. **Apply SQL Migrations (Supabase SQL Editor → `egzacjfbmgbcwhtvqixc`):**
   - Run `supabase/migrations/0024_leaderboard_views_close.sql` (closes anon access to the 3 leaderboard views → verify with `node scripts/rls-attack.mjs`).
   - Run `supabase/migrations/0025_playoff_topologies.sql` (creates `public.league_seasons` + `brackets.entry_phase`).
2. **Enable Google OAuth (Supabase → Auth → Providers → Google):**
   - Paste Google Cloud OAuth Client ID & Secret (callback `https://egzacjfbmgbcwhtvqixc.supabase.co/auth/v1/callback`).
   - Test 1-tap `"Lanjutkan dengan Google"` on `https://www.gibol.co/masuk`.
3. **Configure Resend Custom SMTP (`masuk@gibol.co`):**
   - Follow §2c in `docs/00-STATE.md` (GoDaddy `resend._domainkey` TXT + `send` MX/TXT → Supabase SMTP `smtp.resend.com:465`, sender name `Gibol`, raise email rate limit from 2/hr to 100/hr).
4. **Optional Beta Order Link (Vercel Env):**
   - Set `VITE_ORDER_URL` to a `https://wa.me/62...` business link for instant manual QRIS upgrades during Jan M8 Beta.
5. **Before Feb 16, 2027 (`UCL-KO-2026-27` Paid Launch):**
   - Set `MIDTRANS_SERVER_KEY` (+ `MIDTRANS_ENV=production`) and `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` in Vercel env vars; point webhooks to `https://www.gibol.co/api/billing/webhook`.

---

## 5. Launch Ops Runbook (Jan 10–14 M8 Beta → Feb 16 UCL)

1. **Jan 10, 2027 (Post-M8 Swiss Stage):** Open `https://www.gibol.co/ops` on mobile → enter `PICKEM_ADMIN_TOKEN` → **Unggulan & Laga** tab → update the 8 qualified M8 teams (zero code deploy needed).
2. **Jan 14–23, 2027 (M8 Knockout Matches):** After each Bo5/Bo7 series finishes, open `/ops` → **Skor Bagan** tab → tap the winner + series score (`3-1`, `4-2`, etc.). All Full & `Babak Baru` brackets rescore immediately across all grups.
3. **Manual QRIS Pass Requests:** Open `/ops` → **Aktifkan Pass** tab → tap/type the grup `invite_code` → tap **Aktifkan Pass & Setujui Anggota →**.
4. **Jan 24, 2027 (Post-M8 Rollover):** Commissioners tap **Lanjut Turnamen Baru** on `/grup/:code` to archive M8 winners into `Lemari Trofi` and roll their grup straight into `ID-Masters-2027` (Feb 9) or `UCL-KO-2026-27` (Feb 16).
5. **Feb 12, 2027 (`UCL-KO-2026-27`):** Flip `UCL-KO-2026-27.feed.status` from `'upcoming'` to `'live'` in `src/pickem/competitions.js`, run `npm run registry`, and push so `football-backfill.yml` auto-scores UCL matches every 2 hours.

---

## 6. Backlog for Next Sprint (`v0.92+`)

- **Web Push 60-Min Lock Reminders:** Extend `.github/workflows/push-scanner.yml` to send opt-in PWA push notifications 60 minutes before Playoff Bracket & match locks.
- **Creator / Watch-Party Branded Grups (`gibol.co/p/:slug`):** Public verified grups backed by the existing `sponsor_pool` entitlement with custom banner + merch prize slot.
- **Dec 2026 Internal Dogfooding Dry-Run:** Run a 5-minute end-to-end phone rehearsal (`/simulasi` → WA share → `/grup/baru` → `/bagan` → `/ops` score → `Intip Bagan` → `Lemari Trofi` rollover).
- **Automated ESPN Bracket Sync:** Auto-map finalized ESPN KO matches in `backfill-fixtures-football.mjs` / `backfill-fixtures-nba.mjs` into `ops-playoff` (`ce_league_state`) for hands-free `UCL-KO-2026-27` and `NBA-Playoffs-2027` bracket rescoring.
