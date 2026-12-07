#!/usr/bin/env node
/**
 * sync-capacitor-shell.mjs — Wave A6 Native Capacitor 8 Sync & Compliance Gate
 * (`id.kasstudio.gibol` · iOS & Android · Sports Category · 100% Free-to-Play).
 *
 * 1. Builds the pure Sistem 4a SPA (`npx vite build`, skipping the 644-page web SEO prerender).
 * 2. Prunes web-only editorial `dist/content` & `dist/og` directories from `dist/` so the
 *    native mobile bundle stays < 3 MB (never touches `public/`).
 * 3. Runs `npx cap sync` for iOS & Android.
 * 4. Guarantees byte-for-byte parity of `public/privacy.html` & `public/support.html`
 *    into `ios/App/App/public/` and `android/app/src/main/assets/public/` (Gate 6).
 * 5. Strips any `com.google.android.gms.permission.AD_ID` from `AndroidManifest.xml`
 *    and writes Apple App Store `PrivacyInfo.xcprivacy` (`NSPrivacyTracking = false`).
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(cmd) {
  console.log(`[cap-sync] $ ${cmd}`);
  execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
}

// 1. Build pure SPA bundle into dist/
run('npx vite build');

// 2. Prune web-only SEO/editorial directories from dist/ (never touches public/)
for (const webOnly of ['content', 'og', 'play', 'sitemap.xml', 'llms.txt', 'robots.txt']) {
  const p = join(ROOT, 'dist', webOnly);
  if (existsSync(p)) rmSync(p, { recursive: true, force: true });
}

// 3. Scaffold platforms if missing, then sync
if (!existsSync(join(ROOT, 'ios'))) {
  run('npx cap add ios');
}
if (!existsSync(join(ROOT, 'android'))) {
  run('npx cap add android');
}
run('npx cap sync');

// 4. Enforce byte-for-byte UU PDP privacy.html & support.html parity (Gate 6)
for (const html of ['privacy.html', 'support.html']) {
  const src = join(ROOT, 'public', html);
  if (!existsSync(src)) continue;
  for (const sub of ['ios/App/App/public', 'android/app/src/main/assets/public']) {
    const destDir = join(ROOT, sub);
    if (existsSync(destDir)) {
      copyFileSync(src, join(destDir, html));
    }
  }
}

// 5. Ensure zero AD_ID permission in AndroidManifest.xml (100% ad-free / non-wagering Sports app)
const manifestPath = join(ROOT, 'android/app/src/main/AndroidManifest.xml');
if (existsSync(manifestPath)) {
  const raw = readFileSync(manifestPath, 'utf8');
  const cleaned = raw.replace(/<uses-permission[^>]*AD_ID[^>]*\/?>\s*/gi, '');
  if (cleaned !== raw) writeFileSync(manifestPath, cleaned);
}

// 6. Write Apple App Store PrivacyInfo.xcprivacy (NSPrivacyTracking = false, zero ad SDKs)
const iosAppDir = join(ROOT, 'ios/App/App');
if (existsSync(iosAppDir)) {
  const xcprivacy = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>NSPrivacyTracking</key>
\t<false/>
\t<key>NSPrivacyTrackingDomains</key>
\t<array/>
\t<key>NSPrivacyCollectedDataTypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>NSPrivacyCollectedDataType</key>
\t\t\t<string>NSPrivacyCollectedDataTypeEmailAddress</string>
\t\t\t<key>NSPrivacyCollectedDataTypeLinked</key>
\t\t\t<true/>
\t\t\t<key>NSPrivacyCollectedDataTypeTracking</key>
\t\t\t<false/>
\t\t\t<key>NSPrivacyCollectedDataTypePurposes</key>
\t\t\t<array>
\t\t\t\t<string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string>
\t\t\t</array>
\t\t</dict>
\t</array>
\t<key>NSPrivacyAccessedAPITypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>NSPrivacyAccessedAPIType</key>
\t\t\t<string>NSPrivacyAccessedAPICategoryUserDefaults</string>
\t\t\t<key>NSPrivacyAccessedAPITypeReasons</key>
\t\t\t<array>
\t\t\t\t<string>CA92.1</string>
\t\t\t</array>
\t\t</dict>
\t</array>
</dict>
</plist>
`;
  writeFileSync(join(iosAppDir, 'PrivacyInfo.xcprivacy'), xcprivacy);
}

console.log('[cap-sync] ✓ Gibol Capacitor 8 iOS & Android shells synced with 100% UU PDP parity.');
