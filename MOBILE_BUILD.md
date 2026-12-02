# Gibol (`KAS-11` · `id.kasstudio.gibol`) — Capacitor 8 Native iOS & Android Shell (`v1.0.0`)

- **Publisher & Sole Data Controller (UU No. 27/2022 / UU PDP):** **KAS Studio** (`South Jakarta, Indonesia` · `halo@gibol.co` · `privacy@kasstudio.id` · `admin.kasstudio.id`)
- **App Store / Google Play Category:** `Sports` (100% free-to-play social predictions & bracket pools · zero real-money wagering · zero third-party ad tracking / `AD_ID` stripped)
- **Bundle ID / Package Name:** `id.kasstudio.gibol`
- **Native Runtime:** Capacitor 8 (`@capacitor/ios` SPM + `@capacitor/android` `minSdk 24` / `targetSdk 36`, **JDK 21**)

## Commands

```bash
# Sync Sistem 4a SPA + byte-identical privacy.html & support.html into ios/ & android/
npm run cap:sync

# Verify KAS Studio UU PDP & Capacitor asset parity across all 18 studio repos
npm --prefix "../kas-admin" run verify:portfolio-privacy

# Dry-run JDK 21 + Gradle preflight or build release .aab
npm run release:android -- --dry-run
npm run release:android

# Open native IDEs
npm run cap:ios
npm run cap:android
```

## Monitored Closed Beta Gatekeeping (KAS Studio Rule §3)
- **Apple TestFlight:** `public_link_enabled = false` across all cohorts. Approve named Apple ID seats via **KAS Admin** (`admin.kasstudio.id/demos`).
- **Google Play Closed Testing:** Bound to studio-managed Google Workspace Groups (`beta-gibol-int-kas-core@kasstudio.id`, `beta-gibol-community-wave@kasstudio.id`, etc.) provisioned via **KAS Admin**.
