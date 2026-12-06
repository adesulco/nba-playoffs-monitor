# GIBOL (`KAS-11` · `gibol.co`) — `v3.0.0` "Floodlight Arena" Complete 18-Module Architecture & Waves R1–R7 Master Plan

- **Canonical Local Repository**: `/Users/user/Developer/2. KAS/KAS Studio/gibol` (`main` baseline `v2.1.0`, commit `20e09b6`, `21/21` Vitest suites / `192/192` tests)
- **Studio Admin Repository**: `/Users/user/Developer/2. KAS/KAS Studio/kas-admin` (`KAS-11` · `id.kasstudio.gibol` · `halo@gibol.co` · `admin.kasstudio.id`)
- **Brand Master Source (Read-Only)**: `/Users/user/Developer/2. KAS/KAS Studio/kas-studio-web/public/assets/games/gibol-icon.png` & `public/brand/gibol-favicon.svg`
- **Publisher & UU PDP Data Controller**: **KAS Studio** (South Jakarta, Indonesia)

---

## 1. Non-Negotiable Architecture & Brand Guardrails

1. **Strict Read-Only Official Logo & Brand Guideline Lock**:
   - NEVER redraw, trace, recolor, crop, or AI-generate any official logo or brand file (`Logo4a.jsx` `GibolMark`, `_brand/*`, `kas-studio-web/public/assets/games/gibol-icon.png`, `public/brand/gibol-favicon.svg`).
   - Retire stale July 2026 amber-bullseye assets (`public/brand/gibol-mark.svg`, `public/gibol-logo-512.png`, `public/gibol-logo-1024.png`, `public/apple-touch-icon.png`, `public/icons/*`) strictly by byte-for-byte copying `public/brand/gibol-favicon.svg` -> `public/brand/gibol-mark.svg` and `../kas-studio-web/public/assets/games/gibol-icon.png` -> PNG icon targets.
2. **Floodlight-First Color & Token Architecture**:
   - **Default 24/7 Theme**: Floodlight Dark (`data-theme4a="dark"`) — Stadium Pitch `#07090E` (`--g4-bg`), Elevated Slate `#101520` (`--g4-surface`), Recessed Well `#182032` (`--g4-surface-2`), KAS Coral `#FF5238` (`--g4-scarlet` / `--g4-accent`), Pitch Emerald `#10B981` (`--g4-win`), Championship Gold `#FACC15` (`--g4-gold`), Telemetry Cyan `#38BDF8` (`--g4-cyan`).
   - **Persistent Daylight Toggle**: Daylight Pitch (`data-theme4a="light"`) — Warm Stone `#F6F5F0` (`--g4-bg`), Card `#FFFFFF`, Coral `#E03A20`, Emerald `#059669`, Gold `#B45309`.
   - **Missing Obsidian Token Fix**: Define `--g4-obsidian: #0B101B`, `--g4-obsidian-card: #121929`, `--g4-obsidian-ink: #F8FAFC`, `--g4-obsidian-muted: #94A3B8`, and `--g4-obsidian-line: rgba(255, 255, 255, 0.12)` in `src/styles/tokens-4a.css` so dark callout cards in `GrupList.jsx`, `Profile4a.jsx`, and `Aturan4a.jsx` never render white text on transparent backgrounds in Daylight mode.
   - **Typography Preload**: Preload `/fonts/instrument-sans-latin.woff2` alongside `/fonts/space-grotesk-latin.woff2` and `/fonts/jetbrains-mono-latin.woff2` in `index.html`, and unify `<meta name="theme-color" content="#07090E" />`.
3. **Zero Wagering & Bahasa Register (`npm run check:vocab`)**:
   - Zero gambling vocabulary (`bet`, `odds`, `stake`, `wager`, `taruhan`, `judi`, `bandar`, `gacor`, `slot`) and zero `gue/gw/elo/elu` slang (`kamu/-mu` register; social pool = `grup`).
4. **Single Client Network Seam (`npm run check:seam`)**:
   - All `src/pickem/**` network calls route exclusively through `src/pickem/api.js`.
5. **Vercel Hobby 12-Function Cap (`8/12` Preserved)**:
   - Keep non-edge serverless functions in `api/` at `8/12`. Dispatch new Pick'em & Ops sub-actions (`grup-matrix`, `ops-live-fixture`, `ops-rescore-tables`, `ops-billing-queue`) inside `api/pickem.js` -> `api/_lib/pickem/*.js`.
6. **Live Supabase Schema Guard (`npm run check:columns`)**:
   - Query only verified production columns enforced by `scripts/check-api-columns.mjs`.
7. **Zero Raw OS Unicode Emojis**:
   - Replace all raw OS emojis (`🎁`, `🧢`, `🏆`, `🎯`, `⚡`, `✨`, `🚀`, `📋`) across `src/pickem/` and `/editor` with crisp SVG icons (`ArenaBadges4a.jsx` & `icons4a.jsx`).

---

## 2. Module-by-Module Review & Upgrade Matrix (`M01`–`M18`)

| ID | Module & Route(s) | Live `v2.1.0` State & Gaps Found on Disk | `v3.0.0` Floodlight Arena Upgrade (Playability · Desktop · Mobile) |
| :--- | :--- | :--- | :--- |
| **M01** | **Brand, Icons, Theme & CSS Shell** (`Logo4a.jsx`, `theme4a.js`, `tokens-4a.css`, `desktop-4a.css`, `index.html`) | `gibol-mark.svg` & `gibol-logo-512.png` still show July 2026 amber bullseye; `theme4a.js` forces light mode 06:00–17:59 WIB; `--g4-obsidian*` undefined; `.g4-shell` without `.g4-tabbar` stays `480px` under fixed desktop masthead; `instrument-sans` not preloaded. | Byte-for-byte sync of `gibol-icon.png` + `gibol-favicon.svg`; 24/7 Floodlight `#07090E` default; define `--g4-obsidian*`; `.g4-shell:has(.g4-web-masthead)` desktop rule; `ClubShield4a.jsx` + `ArenaBadges4a.jsx`. |
| **M02** | **Arena Home** (`/` & `/main` · `MainShell.jsx`) | Clicking any match navigates away to `/pick/:id`; mini-table rows & tonight's cards lack club shields and kit floodlight washes. | Add `dualClubMeshStyle` hero wash, `<ClubShield4a />` on match/table cards, and inline **`Mode Cepat` (`RapidPickDeck4a`)** switcher so users lock an entire matchday without leaving Home. |
| **M03** | **Rapid-Pick Deck & Single Pick Sheet** (`RapidPickDeck4a.jsx` + `/pick/:fixtureId` `PickSheet.jsx`) | `PickSheet.jsx` lacks `<WebMasthead4a />` on desktop (stays `480px` mobile column), uses plain text team banner (`2px solid var(--g4-text)`), and raw `⚡` emoji on Underdog badge. | Ship `RapidPickDeck4a.jsx` (`[-]`/`[+]` score drums + AFL/NRL/Basket margin bands + `Jagoan ×2` star transfer + batch lock). Upgrade `PickSheet.jsx` with `<WebMasthead4a />`, 2-col desktop split, `<ClubShield4a size={36} />` + `dualClubMeshStyle` banner, and `<IconBoltUnderdog />`. |
| **M04** | **Official Playoff Bracket** (`/bagan` & `/bagan/:comp` · `Bracket4a.jsx` + `TopologyTree4a.jsx`) | `TopologyTree4a.jsx` uses stubby `14px` div borders instead of connected tree lines; no Quick-Fill on `/bagan`; horizontal scrolling required on mobile to see full bracket. | Add `BracketStudioOverlay4a.jsx` (`ResizeObserver` orthogonal rounded-elbow `<svg>` connectors with `#10B981` champion glow, `Unggulan` / `2 Kejutan` / `Acak Chaos` Quick-Fill, `Layar Penuh` Bird's-Eye Fit toggle, `<ClubShield4a />` on slots, and `1080×1350` Story Ticket). |
| **M05** | **Zero-Login Bracket Simulator** (`/simulasi` & `/simulasi/:comp` · `Simulasi4a.jsx`) | Only offers random `Acak Skenario` button; shares square `1080×1080` card only; lacks club shields on Champion reveal card. | Inherits `TopologyTree4a` SVG connectors, Quick-Fill presets, & Bird's-Eye Fit; adds `<ClubShield4a size={40} />` + kit glow on Champion Reveal card + 1-tap `1080×1350` WA Status / IG Story Ticket modal. |
| **M06** | **Season Standings & Ladder Predictors** (`/tools` & `/tools/:leagueSlug` · `Tools4a.jsx`) | Uses HTML5 `draggable` (no touch drag on iOS/Android mobile — mobile users must tap `↑`/`↓` 15 times to move a club) and lacks club shields on ladder rows. | Add `<ClubShield4a size={24} />` to every club row and Hub bento preview, add touch-friendly **Quick-Rank Jump Popover / Pointer Reorder** alongside `#1`/`↑`/`↓`, and add `1080×1350` Story Ticket export. |
| **M07** | **Grup Hub & Creation Wizard** (`/grup` `GrupList.jsx`, `/grup/baru` `GrupCreate4a.jsx`, `GrupJoin.jsx`) | `GrupList` `partnerCard` suffers from undefined `--g4-obsidian*` in light mode; `GrupCreate4a` stays `480px` single-column even on desktop (`max-width: 920px` form with no live rule preview). | Fix `--g4-obsidian*` tokens; give `GrupCreate4a` a 2-column desktop layout (Config Form left + Live Scoring & Mode Preview Card right) and sport skin badges on competition pills. |
| **M08** | **WhatsApp Invite & Partner Nobar Funnel** (`/g/:code` & `/p/:slug` · `InviteLanding.jsx` + `api/g/[code].js`) | Next-match strip shows plain text `HOME vs AWAY` without shields; partner accent fallback in `/ops` was `#D92D1C`. | Render `<ClubShield4a />` + `dualClubMeshStyle` on Next Match strip, unify default partner accent to `#FF5238`, and preserve `<=3-tap` zero-login-wall join flow. |
| **M09** | **Grup Clubhouse, Pick Matrix & Banter** (`/grup/:code` · `GrupHome.jsx` + `GrupPickMatrix4a.jsx`) | `57 KB` single-column stack of banners even on desktop; no side-by-side matrix to compare friends' locked scorelines; raw OS emojis (`🎁`, `🧢`, `🏆`, `🎯`, `⚡`). | Upgrade to `.g4-web-wide` + `.g4-clubhouse-grid` **3-Pane Desktop Clubhouse** (Standings left · `Matrix Laga` / `Bagan` / `Laga` / `Klasemen Tebakan` center · `Topi Pekan` Podium + Touchline Banter + `1080×1350` Story Ticket right); ship anti-peek `grup-matrix.js` + zero-emoji `ArenaBadges4a`. |
| **M10** | **M1 Gugur (Survivor Mode)** (`/gugur/:code` · `GugurSheet.jsx`) | Plain text `‹` back button, brutalist `1.5px solid var(--g4-text)` tricode buttons without club shields or full club names, no `<KasFooter4a />`, trapped at `480px` on desktop. | Upgrade to 2-column desktop split (Matchday Survivor Picker with `<ClubShield4a />` + `used` strike badges left · Live `Masih Bertahan` Survival Board + `StoryTicketModal4a` right) + `<KasFooter4a />`. |
| **M11** | **Live Scores & Provisional Tracker** (`/skor` · `SkorTab.jsx` + `/beranda` Legacy Hubs) | Mounts hidden `<SideRail4a />`; single-column `920px` stack on desktop; plain text `HOME 2–1 AWAY` rows without shields. | Upgrade `/skor` to `.g4-web-wide` 2-column desktop scoreboard (`Live & Upcoming` with `<ClubShield4a />` + provisional `+pts sementara` badges left · `Finished & Pick Results` right). |
| **M12** | **Papan Nasional (Leaderboards)** (`/papan` · `PapanNasional4a.jsx`) | Clean 4a table, but lacks top-3 podium highlight cards on desktop and `TDM` / `Exact` tiebreaker badges. | Add 3-card Floodlight Podium header (`#1`, `#2`, `#3`) above the top-100 list + pinned `"Posisi Kamu"` sticky bar when outside top 100. |
| **M13** | **Kabar Editorial Digest & Rules** (`/kabar` `Kabar4a.jsx`, `/aturan` `Aturan4a.jsx`) | `Kabar4a` lacks `<KasFooter4a />`, sport filter pills, and desktop 2-column card grid; `Aturan4a` `obsidianCard` lacked `--g4-obsidian*` definition. | Upgrade `Kabar4a` to responsive 2-column editorial digest cards with sport filter pills + `<KasFooter4a />`; fix `Aturan4a` obsidian card tokens. |
| **M14** | **Auth, Onboarding & Player Profile** (`/masuk` `Login4a.jsx`, `/profil` `Profile4a.jsx`) | `Login4a` lacks `.g4-tabbar` so `.g4-shell` stays `480px` with `paddingTop: 12` colliding with fixed `62px` desktop `WebMasthead4a`! `Profile4a` theme label still says `"Paper Light / Terang Kertas"`. | Fix `.g4-shell:has(.g4-web-masthead)` desktop spacing (`padding-top: 96px`) + centered 2-column Arena Sign-In card; update `Profile4a` theme labels to **`Floodlight Arena` / `Daylight Pitch`**. |
| **M15** | **Monetization, Regional Pricing & Sharing** (`UpgradeSheet4a.jsx`, `StoryTicketModal4a.jsx`, `api/og-recap.js`, `api/billing.js`) | `UpgradeSheet4a` bottom-sheet aligns to bottom even on desktop (`alignItems: 'flex-end'`); share cards only `1080×1080` & `1200×630` (missing `1080×1350` vertical Story/Status format). | Center `UpgradeSheet4a` modal on `>=768px` desktop while keeping bottom sheet on mobile; add client-side `<canvas width="1080" height="1350">` `StoryTicketModal4a.jsx` across Grup, Bracket, Simulasi, & Tools. |
| **M16** | **Platform LiveOps & Tournament Admin Console** (`/ops` · `Ops4a.jsx` + `api/_lib/pickem/ops-playoff.js` + `enter-result.js` + `api/health/data-sources.js`) | **Major Gap**: `maxWidth: 520` phone-only column with no `<WebMasthead4a />`; excludes Run-In leagues; no `[LIVE]` interim score button (only `[FT]`); `/api/health/data-sources` (including R0-7 scoring liveness!) has **zero UI**; `squiggle-afl` missing from health checks; no pending billing queue or table-contest rescore button. | **Upgrade `/ops` to v3.0 Responsive 5-Tab LiveOps Command Center** (1320px 2/3-pane desktop + 1-thumb mobile): **(1) `Kesehatan & Cron`** (live upstream feed latency + R0-7 stale-scoring alarms + `squiggle-afl` probe), **(2) `Skor Bagan`**, **(3) `Jadwal & Skor Live`** (all competitions + `[LIVE]` interim score push + `[FT]` settle), **(4) `Grup, Pass & Nobar`** (pending `billing_orders` queue + 1-tap QRIS grant + `/p/:slug` partner setup + 1-tap `table_predictions` rescore), **(5) `Redaksi & Studio`** (live `/editor` queue summary + `admin.kasstudio.id` launcher). |
| **M17** | **AI Content Engine Editorial Dashboard** (`/editor` · `src/pages/Editor.jsx` + `api/approve.js`) | Styled in legacy pre-4a `#0b0b0b` / `#F59E0B` amber; wrapped by legacy `V2TopBar` + `SportFooter` + `MobileBottomNav`; raw emojis; isolated from `/ops`. | Add `/editor` to `FOUR_A_CHROME_ROUTES` (`App.jsx` & `MobileBottomNav.jsx`), mount `<WebMasthead4a />` + quick `→ Konsol /ops` pill, restyle onto Floodlight Arena tokens (`#07090E` / `#101520` / `#FF5238` / `#10B981`), and replace raw emojis with vector icons. |
| **M18** | **KAS Studio Central Admin, Crons & Native Mobile** (`kas-admin`, `.github/workflows/*`, `ios/`, `android/`) | `kas-admin` What's New spotlight (`wn-gibol-arena`) still lists `v2.1`; Capacitor `ios/` & `android/` bundles need `v3.0.0` sync after web build. | Sync unmodified brand icons, keep all 11 GitHub Actions crons green, update `kas-admin` `wn-gibol-arena` spotlight to `v3.0 Floodlight Arena`, sync Capacitor web assets, and pass `verify:portfolio-privacy`. |

---

## 3. Complete 7-Wave Execution Plan (`Waves R1–R7`)

### Wave R1 — Brand Master Sync, Floodlight Default Theme, Token Repair & Kit Shield Primitives
- **Files**: `scripts/sync-v3-brand-icons.mjs`, `src/lib/theme4a.js`, `src/lib/theme4a.test.js`, `src/styles/tokens-4a.css`, `src/styles/desktop-4a.css`, `src/styles/arena-v3.css`, `index.html`, `src/main.jsx`, `src/pickem/components/ClubShield4a.jsx`, `src/pickem/components/ClubShield4a.test.js`, `src/pickem/components/ArenaBadges4a.jsx`.
- **Actions**:
  1. Copy `../kas-studio-web/public/assets/games/gibol-icon.png` byte-for-byte to `public/gibol-logo-512.png`, `public/gibol-logo-1024.png`, `public/apple-touch-icon.png`, `public/icons/apple-touch-icon.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, and copy `public/brand/gibol-favicon.svg` byte-for-byte to `public/brand/gibol-mark.svg`.
  2. Flip `theme4a.js` to 24/7 `'dark'` default (`#07090E`) with persistent `'light'` (`#F6F5F0`) user preference.
  3. Define `--g4-obsidian*` variables in `tokens-4a.css`, add `.g4-shell:has(.g4-web-masthead)` desktop spacing in `desktop-4a.css` (fixing `Login4a`, `PickSheet`, `Ops4a`, and `Editor` on desktop), preload `instrument-sans-latin.woff2` in `index.html`, and import `arena-v3.css` in `src/main.jsx`.
  4. Ship `ClubShield4a.jsx` (procedural 2-color kit shields + `dualClubMeshStyle`) and `ArenaBadges4a.jsx` (zero-OS-emoji vector badges).

### Wave R2 — Arena Home & Single-Screen Matchday Rapid-Pick Deck (`M02`, `M03`)
- **Files**: `src/pickem/components/RapidPickDeck4a.jsx`, `src/pickem/MainShell.jsx`, `src/pickem/PickSheet.jsx`, `src/pickem/components/primitives4a.jsx`.
- **Actions**:
  1. Ship `RapidPickDeck4a.jsx` (`[-]`/`[+]` tabular drums for Football/Voli/Badminton/MLBB, segmented Winner + Margin Bands for AFL/NRL/Basket, 1-tap `Jagoan ×2` star transfer, sticky batch save via `upsertPrediction` + `saveGuestPrediction`).
  2. Wire `Mode Cepat` / `Kartu Klasik` toggle, `dualClubMeshStyle` hero stage, and `<ClubShield4a />` into `MainShell.jsx` and `primitives4a.jsx` (`MatchCard` + `LiveTile`).
  3. Upgrade `PickSheet.jsx` with `<WebMasthead4a />`, desktop 2-column layout, `<ClubShield4a size={36} />` + `dualClubMeshStyle` match banner, and `<IconBoltUnderdog />` replacing raw `⚡`.

### Wave R3 — Orthogonal SVG Bracket Studio, Quick-Fill & Bird's-Eye Fit (`M04`, `M05`)
- **Files**: `src/pickem/components/BracketStudioOverlay4a.jsx`, `src/pickem/components/BracketStudioOverlay4a.test.js`, `src/pickem/components/TopologyTree4a.jsx`, `src/pickem/Bracket4a.jsx`, `src/pickem/Simulasi4a.jsx`.
- **Actions**:
  1. Ship `BracketStudioOverlay4a.jsx` (`buildOrthogonalElbowPath`, `extractTopologyEdges`, `BracketSvgConnectors4a` with `#10B981` champion glow, `BracketQuickToolbar4a` with `Unggulan` / `2 Kejutan` / `Acak Chaos` Quick-Fill + `Layar Penuh` Bird's-Eye Fit).
  2. Wire `BracketStudioOverlay4a`, `<ClubShield4a />`, and `StoryTicketModal4a` into `TopologyTree4a.jsx`, `Bracket4a.jsx`, and `Simulasi4a.jsx`.

### Wave R4 — 3-Pane Grup Clubhouse, Anti-Peek Pick Matrix, Banter & Survivor (`M07`, `M08`, `M09`, `M10`)
- **Files**: `api/_lib/pickem/grup-matrix.js`, `api/_lib/pickem/grup-matrix.test.js`, `api/pickem.js`, `src/pickem/api.js`, `src/pickem/components/GrupPickMatrix4a.jsx`, `src/pickem/GrupHome.jsx`, `src/pickem/GrupList.jsx`, `src/pickem/GrupCreate4a.jsx`, `src/pickem/InviteLanding.jsx`, `src/pickem/GugurSheet.jsx`.
- **Actions**:
  1. Register anti-peek `grup-matrix` in `api/pickem.js` (`8/12` Node functions unchanged) and `getGrupMatrix` in `src/pickem/api.js`.
  2. Upgrade `GrupHome.jsx` to `.g4-web-wide` + `.g4-clubhouse-grid` 3-pane desktop layout, add `'matrix'` (`Matrix Laga`) tab rendering `<GrupPickMatrix4a />`, wire `StoryTicketModal4a`, and replace all raw OS emojis with `ArenaBadges4a` vector components.
  3. Upgrade `GrupCreate4a.jsx` (2-col desktop config + preview), `InviteLanding.jsx` (`<ClubShield4a />` next-match strip), and `GugurSheet.jsx` (`<WebMasthead4a />` + 2-col desktop Survivor picker with `<ClubShield4a />` + `<KasFooter4a />`).

### Wave R5 — `1080×1350` Story Tickets, Touch-Friendly `/tools`, Desktop `/skor`, `/papan`, `/kabar`, `/masuk` & `/profil` (`M06`, `M11`–`M15`)
- **Files**: `src/pickem/components/StoryTicketModal4a.jsx`, `src/pickem/Tools4a.jsx`, `src/pickem/SkorTab.jsx`, `src/pickem/PapanNasional4a.jsx`, `src/pickem/Kabar4a.jsx`, `src/pickem/Login4a.jsx`, `src/pickem/Profile4a.jsx`, `src/pickem/components/UpgradeSheet4a.jsx`.
- **Actions**:
  1. Ship `StoryTicketModal4a.jsx` (`<canvas width="1080" height="1350">` WA Status / IG Story PNG + Web Share API).
  2. Add `<ClubShield4a />` + quick-rank jump selector & touch reorder to `Tools4a.jsx`.
  3. Upgrade `SkorTab.jsx` (`.g4-web-wide` 2-col desktop live/finished grid with `<ClubShield4a />`), `PapanNasional4a.jsx` (Top-3 Podium strip), `Kabar4a.jsx` (2-col digest grid + sport pills + `<KasFooter4a />`), `Profile4a.jsx` (`Floodlight Arena` / `Daylight Pitch` labels), and `UpgradeSheet4a.jsx` (centered desktop modal).

### Wave R6 — Platform Admin, LiveOps & Editorial Command Center (`/ops` v3.0 + `/editor` + `/api/health`) (`M16`, `M17`)
- **Files**: `api/health/data-sources.js`, `api/_lib/pickem/ops-playoff.js`, `api/_lib/pickem/enter-result.js`, `src/pickem/api.js`, `src/pickem/Ops4a.jsx`, `src/pages/Editor.jsx`, `src/App.jsx`, `src/components/MobileBottomNav.jsx`.
- **Actions**:
  1. **Upstream & Scoring Health Probe (`api/health/data-sources.js` + `src/pickem/api.js`)**: Add `squiggle-afl` check alongside `espn-nba`, `espn-soccer-eng1`, `openf1`, `jolpica-f1`, and `api-football`, and expose `opsGetHealth()` in `src/pickem/api.js`.
  2. **Backend LiveOps Enhancements (`ops-playoff.js` & `enter-result.js`)**:
     - Support `live_update: { fixture_id, home_score, away_score, status: 'live' | 'scheduled' }` in `enter-result.js` so operators can push live interim match scores during watch parties without premature finalization.
     - Return `pending_orders` (`billing_orders` where `status = 'pending'`, safely queried if table exists) and `table_predictions_count` in `GET ?_action=ops-playoff`, plus `sub_action: 'rescore-table-predictions'` to recompute club-table contest points on demand, and default partner accent `#FF5238`.
  3. **5-Tab Responsive `/ops` Command Center (`src/pickem/Ops4a.jsx`)**:
     - Mount `<WebMasthead4a />` + `.g4-web-wide` (`1320px` 2-column desktop workspace, `100%` 1-thumb mobile stack).
     - Unlock full `COMPETITION_ORDER` selector (covering both Bracket Playoff and Run-In Season competitions).
     - Render 5 tabs: **`Kesehatan & Cron`** (live provider latency cards + R0-7 per-competition scoring liveness badges), **`Skor Bagan`** (with `<ClubShield4a />`), **`Jadwal & Skor Live`** (`[LIVE]` interim score push + `[FT]` finalize), **`Grup, Pass & Nobar`** (pending QRIS orders + 1-tap pass grant + `/p/:slug` publisher + 1-tap Table Contest rescore), and **`Redaksi & Studio`** (live `/editor` article counts + direct links to `/editor` and `https://admin.kasstudio.id`).
  4. **Floodlight Editorial Queue (`src/pages/Editor.jsx` + `src/App.jsx` + `MobileBottomNav.jsx`)**:
     - Add `/^\/editor$/` to `FOUR_A_CHROME_ROUTES` so legacy `V2TopBar`/`SportFooter`/`MobileBottomNav` stop wrapping `/editor`.
     - Mount `<WebMasthead4a />`, add a header button linking straight to `/ops`, restyle onto Floodlight Arena tokens (`#07090E` / `#101520` / `#FF5238`), and replace raw Unicode emojis with crisp SVG icons.

### Wave R7 — `v3.0.0` Version Bump, `kas-admin` Spotlight Sync, Capacitor Sync & Full QA Gate (`M18`)
- **Files**: `src/lib/version.js`, `package.json`, `CHANGELOG.md`, `docs/00-STATE.md`, `docs/03-DESIGN.md`, `../kas-admin/lib/whats-new-v3.ts` (or spotlight seed).
- **Verification Gates**:
  1. `node scripts/sync-v3-brand-icons.mjs`
  2. `npm run check:vocab`
  3. `npm run check:seam`
  4. `npm run check:columns`
  5. `npm test` (all Vitest suites green, including new `theme4a`, `ClubShield4a`, `BracketStudioOverlay4a`, `grup-matrix`, and `ops` tests)
  6. `npm run build` (clean Vite bundle + prerendered SEO/GEO routes + `8/12` Vercel Node functions)
  7. `cd ../kas-admin && npm run verify:portfolio-privacy`
