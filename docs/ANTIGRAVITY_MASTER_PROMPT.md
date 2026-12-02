# Gibol (`KAS-11` · `gibol.co`) — Unified Google Antigravity Master Prompt (`v0.93.0` → `v1.0`)

- **Companion Google Doc:** [Gibol (KAS-11) — APAC Regional Pick'em Platform Master Antigravity Prompt (v0.93.0 → v1.0)](https://docs.google.com/document/d/1SPQbIP6sl-hKxzWFPFoQmXq6awF9BEh4CH05sZHWBpQ/edit)
- **Publisher & Sole Data Controller ([UU No. 27 Tahun 2022 / UU PDP](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022)):** [KAS Studio](https://kasstudio.id) (`South Jakarta, Indonesia` · `masuk@gibol.co` · `privacy@kasstudio.id`)
- **Local Repo & Verified Commit:** `/Users/user/Developer/2. KAS/KAS Studio/gibol` · branch `main` · commit `0d51c37` (`v0.93.0`, `18/18` Vitest suites, `179/179` tests, `644` prerendered routes, `7/12` Vercel Hobby Node functions)

## Copy-Paste Takeover Prompt for Google Antigravity

```text
Read @docs/ANTIGRAVITY_MASTER_PROMPT.md and @STATUS_AND_HANDOVER.md in full. You are taking over end-to-end engineering, live deployment, external dashboard wiring, automated APAC data ingestion, and v1.0 regional expansion for Gibol (KAS-11 · gibol.co · id.kasstudio.gibol) by KAS Studio — the leading non-gambling social sports & playoff pick 'em platform curated for Indonesia, Singapore, Australia, and global tentpoles.

Starting from the verified v0.93.0 baseline on main (commit 0d51c37, 18/18 test suites, 179/179 tests, 644 prerendered routes, 7/12 Vercel Node functions), execute Waves A0 through A6 sequentially:

1. Wave A0 (Baseline Verification, Push v0.93.0 & KAS Admin Commit):
   - Run `npm run build` in `gibol` and `npm --prefix "../kas-admin" run verify:portfolio-privacy`.
   - Commit `docs/ANTIGRAVITY_MASTER_PROMPT.md` if untracked and push `gibol` `main` to deploy v0.93.0 to https://www.gibol.co.
   - In `../kas-admin`, stage and commit ONLY the 4 KAS-11 Gibol onboarding files (`supabase/migrations/0019_onboard_gibol.sql`, `lib/crm-routing.ts`, `scripts/verify-portfolio-intake-compliance.mjs`, `tests/unit/crm-routing.test.ts`) without touching unrelated modified files.

2. Wave A1 (Live Production Smoke QA, RLS & Column Audit):
   - Verify HTTP 200 and rendered UI across `/`, `/tools`, `/tools/super-league`, `/tools/premier-league`, `/tools/spl`, `/tools/afl`, `/simulasi/M8-KO-2027`, `/simulasi/AFL-FINALS-2027`, `/simulasi/NRL-FINALS-2027`, `/simulasi/PROLIGA-FF-2027`, `/aturan`, `/privacy.html`, and `/support.html`.
   - Run `node scripts/check-api-columns.mjs` and `node scripts/rls-attack.mjs` against live Supabase (`egzacjfbmgbcwhtvqixc`).

3. Wave A2 (Auth, Resend Custom SMTP & Multi-Currency Billing Wiring):
   - Configure Google OAuth in Supabase (`egzacjfbmgbcwhtvqixc/auth/v1/callback` -> `https://www.gibol.co/masuk` & `https://www.gibol.co/auth/callback`).
   - Configure Resend Custom SMTP (`Gibol <masuk@gibol.co>`, `smtp.resend.com:465`, rate limit `100/hr`) and enable Supabase Leaked Password Protection.
   - Configure Vercel env vars for Midtrans Snap QRIS (`MIDTRANS_SERVER_KEY`, `IDR`) and Stripe Checkout (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` for `SGD`, `AUD`, `USD`).

4. Wave A3 (Automated APAC Data Feeds — Squiggle AFL + SPL + Proliga):
   - Build `scripts/backfill-fixtures-afl.mjs` + `.github/workflows/afl-backfill.yml` consuming `api/_lib/pickem/squiggle-afl.js` against https://api.squiggle.com.au/ (`?q=games;year=2027` with User-Agent `Gibol.co (masuk@gibol.co)`) to auto-upsert AFL fixtures, auto-score completed matches, and auto-sync `AFL-FINALS-2027` Top-8 `doubleChance` brackets.
   - Extend `scripts/backfill-fixtures-football.mjs` for `SPL-RUNIN-2027` and add `/ops` preset seed loaders for `PROLIGA-FF-2027` and `NRL-FINALS-2027`.

5. Wave A4 (Grup Season Table Contests — `/tools` Connected to Grup):
   - Add migration `0028_table_predictions.sql` (`public.table_predictions` with strict RLS; extend `scripts/rls-attack.mjs`) and sub-actions `upsert-table-prediction` & `list-table-leaderboard` under `api/_lib/pickem/` dispatched via `api/pickem.js` (0 new Vercel Node functions), reusing `scoreTablePrediction` from `src/pickem/tablePredictor.js`.
   - Add "Kunci ke Grup" on `Tools4a.jsx` and a `Klasemen Tebakan` tab on `GrupHome.jsx`.

6. Wave A5 (WhatsApp / Web Push Regional Retention Loop):
   - Localize `api/_lib/pickem/playoff-lock-reminders.js` push copy in `WIB` / `SGT` / `AEST` and dispatch automated post-matchday `Topi Pekan` winner notifications.
   - Add 1-tap "Rekap Pekan WA" digest on `GrupHome.jsx` highlighting the `Topi Pekan` winner, sharpest `TDM` margin predictor, and `< 25%` `⚡ ×1.5` Underdog hits.

7. Wave A6 (Optional Capacitor 8 Native App Shell — `id.kasstudio.gibol` v1.0.0):
   - Wrap the Sistem 4a SPA in Capacitor 8 (`id.kasstudio.gibol`, JDK 21) for iOS & Android (`Sports` category, 100% free-to-play / zero wagering) with byte-identical `privacy.html` & `support.html` parity verified via `kas-admin` `verify:portfolio-privacy`.
```

## Benchmark References & Non-Negotiable Guardrails

- **Benchmarks Replicated:** [Playoff Pick'Ems](https://www.playoffpickems.com/), [Playoff Pick'Ems Tools](https://www.playoffpickems.com/tools), [Superbru Points](https://superbru.reamaze.com/kb/points), [Superbru Yellow Cap](https://superbru.reamaze.com/kb/tournaments/scores-are-tied-for-the-yellow-cap-how-was-the-yellow-cap-allocated), [Superbru Tiebreakers](https://superbru.reamaze.com/kb/points/how-are-ties-broken-in-the-leaderboard-rankings), [AFL 2027 Fixture](https://www.afl.com.au/news/1636515/afl-2027-fixture-statement), [Squiggle AFL API](https://api.squiggle.com.au/), [Singapore Premier League](https://support.google.com/knowledgepanel/answer/9787176), and [Proliga Final Four](https://www.kompas.id/artikel/en-substitusi-dan-rotasi-krusial-di-final-four-surabaya).
- **Repo Guards (`npm run build`):** Zero edits to static visual files in `public/` or `../_brand/*`; zero wagering/gambling words (`scripts/check-vocab.mjs`); strict `kamu/-mu` Bahasa register and `grup` social unit; `src/pickem/api.js` sole client seam (`scripts/check-seam.mjs`); `≤ 12` non-edge Vercel Node functions (`7` currently); `scripts/check-api-columns.mjs` + `scripts/rls-attack.mjs` passing; `~/Documents` untouched per iCloud freeze.
