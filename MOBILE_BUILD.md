# Gibol (`KAS-11` · `id.kasstudio.gibol`) — Capacitor 8 Native iOS & Android Shell (`v3.0.0` Build `3`)

- **Publisher & Sole Data Controller (UU No. 27/2022 / UU PDP):** **KAS Studio** (`South Jakarta, Indonesia` · `halo@gibol.co` · `privacy@kasstudio.id` · `admin.kasstudio.id`)
- **App Store / Google Play Category:** `Sports` (100% free-to-play social predictions & bracket pools · zero real-money wagering · zero third-party ad tracking / `AD_ID` stripped)
- **Bundle ID / Package Name:** `id.kasstudio.gibol`
- **Version / Build:** `3.0.0` (`versionCode 3` on Android · `CURRENT_PROJECT_VERSION = 3` on iOS)
- **Native Runtime:** Capacitor 8 (`@capacitor/ios` SPM + `@capacitor/android` `minSdk 24` / `targetSdk 36`, **JDK 21**)
- **Surface Theme:** `#07090E` Floodlight Obsidian (`AppIcon-512@2x.png` 24-bit opaque RGB `colorType = 2`, zero alpha channel for Apple `ITMS-90717` compliance)

## Commands

```bash
# Regenerate 24-bit opaque RGB iOS AppIcon (1024x1024), Android mipmap-* adaptive icons & #07090E Floodlight splashes
npm run native:assets

# Sync Floodlight Arena v3.0 SPA + byte-identical privacy.html & support.html into ios/ & android/
npm run cap:sync

# Verify KAS Studio UU PDP & Capacitor asset parity across all studio repos
npm --prefix "../kas-admin" run verify:portfolio-privacy

# Dry-run or build cryptographically signed Android .aab + .apk (auto-loads gitignored .env.release)
npm run release:android -- --dry-run
npm run release:android

# Dry-run, archive, export signed iOS .ipa, or upload to App Store Connect (auto-loads .env.release)
npm run release:ios -- --dry-run
npm run release:ios
npm run release:ios -- --upload

# Regenerate 1024x1024 300-DPI DJKI Merek Kata & Lukisan specimen
node scripts/build-djki-etiket.mjs

# Open native IDEs
npm run cap:ios
npm run cap:android
```

## Monitored Closed Beta Gatekeeping (KAS Studio Rule §3)
- **Apple TestFlight:** `public_link_enabled = false` across all cohorts. Approve named Apple ID seats via **KAS Admin** (`admin.kasstudio.id/demos`).
- **Google Play Closed Testing:** Bound to studio-managed Google Workspace Groups (`beta-gibol-int-kas-core@kasstudio.id`, `beta-gibol-vip-partners@kasstudio.id`, `beta-gibol-schools-pilot@kasstudio.id`, `beta-gibol-community-wave@kasstudio.id`) provisioned via **KAS Admin**.
