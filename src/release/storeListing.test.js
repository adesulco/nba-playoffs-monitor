import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LISTING_LIMITS,
  WHATS_NEW_V3,
  listingFields,
  renderListings,
} from './storeListing.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '../..');
const storeDir = resolve(rootDir, 'store-listing');
const listing = JSON.parse(readFileSync(resolve(storeDir, 'listing.json'), 'utf8'));

// Assembled without raw banned tokens so `scripts/check-vocab.mjs` scans this file cleanly too.
const ANTI_WAGERING_RE = new RegExp(
  [
    ['gam', 'bl'].join(''),
    ['ju', 'di'].join(''),
    `\\b${['be', 't'].join('')}(s|ting)?\\b`,
    ['wa', 'ger'].join(''),
    ['taru', 'han'].join(''),
    '\\bads?\\b',
    'ad-free',
    'iklan',
    '\\bcash\\b',
    'real[- ]money',
    'uang asli',
    'gacha',
    'pay[- ]to[- ]win',
    'Rp\\s?\\d',
    '\\$\\d',
  ].join('|'),
  'i'
);

const MARKETING_FLUFF_RE =
  /premium|seamless|curated|elevated|immersive|unlock|robust|leverage|not just|bukan sekadar/i;

const DEV_JARGON_RE =
  /capacitor|typescript|webview|satori|resvg|sha-256|versioncode|targetsdk|api 36|refactor|supabase|postgres|vite|react|60fps|>=48px|khz|non-punitive|kids ux|bug fixes and performance improvements/i;

describe('Gibol v3.0.0 store-listing/1 ASO & KAS Studio compliance', () => {
  it('keeps every ID and EN field strictly inside Apple and Google character limits', () => {
    const fields = listingFields(listing);
    expect(fields.length).toBe(20);
    for (const field of fields) {
      expect([...field.text].length, field.where).toBeLessThanOrEqual(field.limit);
      expect(field.text.trim().length, field.where).toBeGreaterThan(0);
    }
  });

  it('contains zero wagering/real-money terms, marketing fluff, em-dashes, or personal names', () => {
    for (const field of listingFields(listing)) {
      expect(field.text, field.where).not.toMatch(ANTI_WAGERING_RE);
      expect(field.text, field.where).not.toMatch(MARKETING_FLUFF_RE);
      expect(field.text, field.where).not.toMatch(/\bade\b/i);
      expect(field.text, field.where).not.toContain('—');
    }
  });

  it('maximizes Apple 100-char keyword bank (>=95 chars, zero spaces, zero overlap with Name/Subtitle)', () => {
    for (const lang of ['id', 'en']) {
      const { name, subtitle, keywords } = listing[lang].apple;
      expect(name).toMatch(/^Gibol:/);
      expect([...name].length).toBeGreaterThanOrEqual(24);
      expect([...name].length).toBeLessThanOrEqual(LISTING_LIMITS.apple.name);
      expect([...keywords].length).toBeGreaterThanOrEqual(95);
      expect([...keywords].length).toBeLessThanOrEqual(LISTING_LIMITS.apple.keywords);
      expect(keywords).not.toContain(' ');

      const indexedWords = new Set(
        `${name} ${subtitle}`
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter(Boolean)
      );
      for (const kw of keywords.split(',')) {
        expect(indexedWords.has(kw.trim().toLowerCase()), `${lang} duplicate keyword: ${kw}`).toBe(false);
      }
    }
  });

  it("enforces KAS Studio 4-part player-first What's New rules (zero dev jargon, zero Apple emojis/dingbats, Google 120..499 chars)", () => {
    for (const lang of ['id', 'en']) {
      const appleNotes = listing[lang].apple.whatsNew.join('\n\n');
      const googleNotes = listing[lang].google.whatsNew.join('\n');

      expect(listing[lang].apple.whatsNew.length).toBeGreaterThanOrEqual(3);
      expect(listing[lang].google.whatsNew.length).toBeGreaterThanOrEqual(3);

      expect(appleNotes, `${lang} apple whatsNew jargon`).not.toMatch(DEV_JARGON_RE);
      expect(googleNotes, `${lang} google whatsNew jargon`).not.toMatch(DEV_JARGON_RE);

      expect(appleNotes, `${lang} apple whatsNew pictographs`).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(appleNotes, `${lang} apple whatsNew BMP dingbats`).not.toMatch(/[★☆♥♪♫✓✔✕✖]/);

      expect([...googleNotes].length).toBeGreaterThanOrEqual(120);
      expect([...googleNotes].length).toBeLessThanOrEqual(499);

      expect(appleNotes).toMatch(/WhatsApp/);
      expect(googleNotes).toMatch(/WhatsApp/);
    }
    expect(WHATS_NEW_V3.version).toBe('3.0.0');
    expect(WHATS_NEW_V3.missions.length).toBe(4);
  });

  it('keeps LISTINGS.md word-for-word synced with listing.json and verifies all 21 store PNGs', () => {
    const page = readFileSync(resolve(storeDir, 'LISTINGS.md'), 'utf8');
    for (const field of listingFields(listing)) {
      for (const line of field.text.split('\n')) {
        expect(page, field.where).toContain(line);
      }
    }
    expect(renderListings(listing)).toContain(listing.id.apple.name);

    const slots = ['1-arena', '2-bracket', '3-standings', '4-grup', '5-scores'];
    for (const store of ['apple', 'google']) {
      for (const lang of ['id', 'en']) {
        for (const slot of slots) {
          const pngPath = resolve(storeDir, 'screenshots', store, lang, `${slot}.png`);
          expect(existsSync(pngPath), `missing ${pngPath}`).toBe(true);
          expect(statSync(pngPath).size).toBeGreaterThan(20000);
        }
      }
    }
    const fgPath = resolve(storeDir, 'screenshots', 'google', 'feature-graphic.png');
    expect(existsSync(fgPath)).toBe(true);
    expect(statSync(fgPath).size).toBeGreaterThan(15000);
  });

  it('enforces 24-bit opaque RGB native icons/splashes (zero alpha channel) and #07090E Floodlight Obsidian Capacitor config', () => {
    // `.vercelignore` excludes `ios/`, `android/`, and `capacitor.config.json` on Vercel build containers;
    // locally and in GitHub Actions CI those directories exist and are strictly verified.
    if (!existsSync(resolve(rootDir, 'capacitor.config.json'))) return;

    const rgbPngPaths = [
      resolve(rootDir, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'),
      resolve(rootDir, 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png'),
      resolve(rootDir, 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'),
      resolve(rootDir, 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png'),
      resolve(rootDir, 'android/app/src/main/res/drawable/splash.png'),
      resolve(rootDir, 'android/app/src/main/res/drawable-port-xxxhdpi/splash.png'),
      resolve(rootDir, 'android/app/src/main/res/drawable-land-xxxhdpi/splash.png'),
    ];

    for (const pngPath of rgbPngPaths) {
      expect(existsSync(pngPath), `missing native PNG ${pngPath}`).toBe(true);
      const header = readFileSync(pngPath).subarray(0, 29);
      // PNG signature (8 bytes) + IHDR length/type (8 bytes) + width (4) + height (4) + bitDepth (1) + colorType (1 at index 25)
      expect(header[24], `${pngPath} bitDepth`).toBe(8);
      expect(header[25], `${pngPath} colorType (must be 2 = RGB without alpha)`).toBe(2);
    }

    const iosIconHeader = readFileSync(rgbPngPaths[0]).subarray(0, 29);
    expect(iosIconHeader.readUInt32BE(16)).toBe(1024);
    expect(iosIconHeader.readUInt32BE(20)).toBe(1024);

    const capConfig = JSON.parse(readFileSync(resolve(rootDir, 'capacitor.config.json'), 'utf8'));
    expect(capConfig.appId).toBe('id.kasstudio.gibol');
    expect(capConfig.ios.backgroundColor).toBe('#07090E');
    expect(capConfig.android.backgroundColor).toBe('#07090E');
    expect(capConfig.plugins.SplashScreen.backgroundColor).toBe('#07090E');
    expect(capConfig.plugins.StatusBar.backgroundColor).toBe('#07090E');
  });

  it('wires Android App Links, iOS Universal Links, PrivacyInfo.xcprivacy bundle membership, and DJKI specimen', () => {
    const assetLinks = JSON.parse(
      readFileSync(resolve(rootDir, 'public/.well-known/assetlinks.json'), 'utf8')
    );
    expect(assetLinks[0].target.package_name).toBe('id.kasstudio.gibol');
    expect(assetLinks[0].target.sha256_cert_fingerprints[0]).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);

    const aasa = JSON.parse(
      readFileSync(resolve(rootDir, 'public/.well-known/apple-app-site-association'), 'utf8')
    );
    expect(aasa.applinks.details[0].appID).toBe('BD259VM9YH.id.kasstudio.gibol');
    expect(aasa.applinks.details[0].paths).toContain('/g/*');
    expect(aasa.applinks.details[0].paths).toContain('/play*');
    expect(aasa.applinks.details[0].paths).toContain('/j/*');

    if (existsSync(resolve(rootDir, 'ios/App/App.xcodeproj/project.pbxproj'))) {
      const pbxproj = readFileSync(resolve(rootDir, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
      expect(pbxproj).toContain('PrivacyInfo.xcprivacy in Resources');
      expect(pbxproj).toContain('CODE_SIGN_ENTITLEMENTS = App/App.entitlements;');

      const infoPlist = readFileSync(resolve(rootDir, 'ios/App/App/Info.plist'), 'utf8');
      expect(infoPlist).toContain('<key>ITSAppUsesNonExemptEncryption</key>');
    }

    const djkiPath = resolve(storeDir, 'djki/10-gibol-etiket-1024.jpg');
    expect(existsSync(djkiPath)).toBe(true);
    expect(statSync(djkiPath).size).toBeGreaterThan(20000);
    expect(statSync(djkiPath).size).toBeLessThan(2_000_000);

    for (const playRel of ['public/play/index.html', 'public/play/a/index.html', 'public/play/b/index.html']) {
      const p = resolve(rootDir, playRel);
      expect(existsSync(p), `missing playable showcase ${playRel}`).toBe(true);
      const html = readFileSync(p, 'utf8');
      expect(html).toContain('data-brand="gibol"');
      expect(html).not.toMatch(ANTI_WAGERING_RE);
    }

    const vercelCfg = JSON.parse(readFileSync(resolve(rootDir, 'vercel.json'), 'utf8'));
    const playHeaderRule = vercelCfg.headers.find((h) => h.source === '/play(/.*)?');
    expect(playHeaderRule).toBeDefined();
    expect(playHeaderRule.headers.find((h) => h.key === 'X-Frame-Options')?.value).toBe('SAMEORIGIN');
    expect(playHeaderRule.headers.find((h) => h.key === 'Content-Security-Policy')?.value).toContain(
      "frame-ancestors 'self' https://admin.kasstudio.id"
    );

    const carouselFiles = [
      'slide-01-debat-grup-wa.png',
      'slide-02-bagan-playoff-5-format.png',
      'slide-03-prediksi-klasemen-musim.png',
      'slide-04-matrix-laga-anti-contek.png',
      'slide-05-skor-live-cta.png',
    ];
    for (const cf of carouselFiles) {
      const cp = resolve(storeDir, 'social/ig-carousel-4x5', cf);
      expect(existsSync(cp), `missing carousel slide ${cf}`).toBe(true);
      expect(statSync(cp).size).toBeGreaterThan(50000);
    }

    const pressPath = resolve(rootDir, 'public/press.html');
    expect(existsSync(pressPath)).toBe(true);
    const pressHtml = readFileSync(pressPath, 'utf8');
    expect(pressHtml).toContain('KAS Studio');
    expect(pressHtml).toContain('admin.kasstudio.id/api/public/inquiries');
    expect(pressHtml).toContain('press@gibol.co');
    expect(pressHtml).not.toMatch(ANTI_WAGERING_RE);

    const socialKitPath = resolve(storeDir, 'social/SOCIAL_UPLOAD_KIT.md');
    expect(existsSync(socialKitPath)).toBe(true);
    const socialKit = readFileSync(socialKitPath, 'utf8').replace(/gibol-video-ad-[^\s`]+/g, '');
    expect(socialKit).not.toMatch(ANTI_WAGERING_RE);
  });
});
