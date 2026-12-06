# Gibol (`KAS-11`) — ASO Audit & Store Listing Overhaul (`v3.0.0` Floodlight Arena)

Applies the **Pung Mahjong (`store-listing/1`)** App Store Optimization (ASO) & Store-Readiness discipline to **Gibol (`id.kasstudio.gibol` · `https://www.gibol.co`)**.

---

## 1. Pre-v3 Audit Findings Fixed

| Area | Pre-v3 State | v3.0.0 Floodlight Arena Fix |
| :--- | :--- | :--- |
| **App Store Title Overflow (`kas-admin`)** | `'Gibol: Playoff & Standings Pick’em'` (**34 chars** — rejected by App Store Connect `>30` limit) | `'Gibol: Tebak Skor & Klasemen'` (**28/30** `id`) & `'Gibol: Sports Bracket & Picks'` (**29/30** `en`), synced in `kas-admin/scripts/bootstrap-asc-bundle-ids.mjs` |
| **Apple 100-Char Keyword Bank** | Unstructured; overlapped title words | `98/100` (`id`) and `99/100` (`en`) comma-separated tokens, zero spaces, **0% overlap** with `name` + `subtitle` |
| **PWA `manifest.webmanifest` Drift** | Cream `#FAF7F1` theme/background, `"news"` category, old v1 copy | `#07090E` Floodlight Obsidian theme/background, `["sports", "games", "entertainment"]`, updated shortcuts (`Mode Cepat`, `Simulasi Bagan`, `Grup WhatsApp`) |
| **Icon Drift Across PWA & Native** | Legacy amber-bullseye PNGs in `public/` & `android/`/`ios/` | Byte-for-byte synced official Coral-on-Obsidian Gibol mark (`sha256=4d409e921a01`) via `scripts/sync-v3-brand-icons.mjs` |
| **Store Update Notes (`whatsNew`)** | No canonical `store-listing/1` JSON or player-first notes | 4-part player-first `whatsNew` (`id` + `en`) + in-app `WhatsNewModal4a.jsx` continuity card with 1-tap mission deep links |
| **Store Screenshots** | No reproducible bilingual screenshot pipeline | Deterministic Satori + Resvg pipeline (`scripts/build-store-screenshots.mjs`) generating 20 localized screenshots (`1290×2796` Apple + `1080×1920` Google Play) + `1024×500` Feature Graphic |

---

## 2. Keyword Architecture (Zero Title/Subtitle Overlap)

### Bahasa Indonesia (`id` — Primary Locale)
- **Name (`28/30`):** `Gibol: Tebak Skor & Klasemen`
- **Subtitle (`26/30`):** `Simulasi Bagan & Grup Bola`
- **Indexed Title + Subtitle Stem Set:** `gibol, tebak, skor, klasemen, simulasi, bagan, grup, bola`
- **Keywords (`98/100`):** `prediksi,sepakbola,playoff,jadwal,hasil,timnas,persib,persija,ucl,nba,mlbb,badminton,nobar,bracket`

### English (`en-US` — Secondary Regional APAC/Global Locale)
- **Name (`29/30`):** `Gibol: Sports Bracket & Picks`
- **Subtitle (`30/30`):** `League Table & Score Predictor`
- **Indexed Title + Subtitle Stem Set:** `gibol, sports, bracket, picks, league, table, score, predictor`
- **Keywords (`99/100`):** `football,soccer,playoffs,standings,fixtures,results,ucl,epl,nba,afl,nrl,mlbb,badminton,pool,friends`

---

## 3. Five-Frame Bilingual Visual Conversion Story

| Slot | Conversion Role | Headline (`id`) | Headline (`en`) |
| :--- | :--- | :--- | :--- |
| `1-arena.png` | **Core Loop (<15s Slate)** | `Tebak Skor Pekan Ini dalam 15 Detik` | `Lock Matchday Scores in 15 Seconds` |
| `2-bracket.png` | **Tentpole Differentiator** | `Simulasi Bagan Playoff 5 Bentuk` | `5-Shape Playoff Bracket Studio` |
| `3-standings.png` | **Year-Round Retention** | `Susun Klasemen Akhir Musim` | `Predict Full Season Standings` |
| `4-grup.png` | **Social Viral Engine** | `Markas Grup WA & Matrix Laga` | `WhatsApp Grup Hub & Match Matrix` |
| `5-scores.png` | **Matchday Companion + Share** | `Skor Live & Kartu Cerita 9:16` | `Live Scores & 9:16 Story Cards` |

---

## 4. Automated CI / Pre-Release Verification

`src/release/storeListing.test.js` enforces:
1. Strict store character limits across all 20 `id` + `en` fields.
2. Zero gambling/wagering/real-money/ad-network/fluff words (`bet`, `judi`, `taruhan`, `wager`, `cash`, `uang asli`, `premium`, `seamless`, em-dashes).
3. Zero word overlap between Apple `keywords` and `name` + `subtitle`, `>=95` chars utilization, and zero spaces after commas.
4. 4-part player-first `whatsNew` compliance (zero emojis/BMP dingbats on Apple, `120..499` chars on Google Play, zero developer jargon).
5. Word-for-word parity between `store-listing/listing.json` and `store-listing/LISTINGS.md`, plus existence & non-empty byte checks on all 22 screenshot/graphic PNGs.
