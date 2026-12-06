# 03 · Design — Sistem 4a ("Floodlight Arena" v3.0.0)

The design system every Gibol (`KAS-11` · `gibol.co`) surface is built from. Tokens: `src/styles/tokens-4a.css`. Desktop & multi-column workspaces: `src/styles/desktop-4a.css` + `src/styles/arena-v3.css`. Primitives: `src/pickem/components/primitives4a.jsx`, kit shields `ClubShield4a.jsx`, vector awards `ArenaBadges4a.jsx`, icons `icons4a.jsx`, locked brand mark `Logo4a.jsx`, navigation `TabBar4a.jsx`, rapid entry `RapidPickDeck4a.jsx`, bracket studio `BracketStudioOverlay4a.jsx`, vertical share cards `StoryTicketModal4a.jsx`.

## Principles

- **Floodlight dark default, persistent Daylight Pitch toggle.** Default 24/7 Stadium Pitch (`--g4-bg #07090E`), Elevated Slate (`--g4-surface #101520`), Recessed Well (`--g4-surface-2 #182032`), KAS Coral (`--g4-accent #FF5238`), Pitch Emerald (`--g4-win #10B981`), Championship Gold (`--g4-gold #FACC15`), Telemetry Cyan (`--g4-cyan #38BDF8`). Users can switch to Daylight Pitch (`#F6F5F0` / `#FFFFFF` / `#E03A20`) anytime via `theme4a.js` (`v: 3` storage).
- **Locked official brand mark + IP-clean procedural kit shields.** `Logo4a.jsx` (`GibolMark`) and `public/brand/gibol-favicon.svg` / `gibol-icon.png` are strictly read-only. Club rows and match stages use procedural 2-color `ClubShield4a` SVG shields (`stripes`, `halves`, `sash`, `hoops`, `chevron`) and `dualClubMeshStyle` radial floodlight washes.
- **Self-hosted static font faces.** `Space Grotesk` (display), `Instrument Sans` (UI), and `JetBrains Mono` (tabular numerals). Static per-weight `.ttf` instances power Satori (`api/og-recap.js` and `scripts/build-store-screenshots.mjs`).
- **Register & zero wagering.** `kamu/-mu` register, `grup` for social pools, zero gambling/wagering vocabulary (`scripts/check-vocab.mjs`), and zero raw OS Unicode emojis (`ArenaBadges4a.jsx`).
- **Under 15 seconds per slate.** `RapidPickDeck4a` lets fans step through every matchday scoreline, assign one `Jagoan ×2` star, and batch-save on Home without page hops.

## Layout

Responsive dual-surface architecture: mobile (<900px) uses a thumb-friendly stack + frosted 4-tab `TabBar4a`; desktop (>=900px) promotes to sticky full-width `WebMasthead4a` + `1320px` multi-column workspaces (`.g4-web-wide`, `.g4-split-2col`, `.g4-clubhouse-grid`, `.g4-ops-grid`, `.g4-bento-4`, `.g4-podium-3`). Verify every layout change at `390×844` and `1440×900`.

## Share Cards & Store Screenshots

- **Edge OG & Square Cards:** `api/og-recap?type=g4-*` rendered by `api/_lib/og/share4a.js` (`1200×630` & `1080×1080`).
- **9:16 / 4:5 Story Tickets:** `StoryTicketModal4a.jsx` renders crisp `1080×1350` PNGs client-side for WhatsApp Status & Instagram Stories.
- **Bilingual Store Screenshots:** `scripts/build-store-screenshots.mjs` renders 20 localized Apple (`1290×2796`) & Google Play (`1080×1920`) PNGs + `1024×500` Feature Graphic from `store-listing/listing.json`.
