#!/usr/bin/env node
/**
 * build-native-assets.mjs — Gibol (KAS-11 · id.kasstudio.gibol) Native iOS & Android
 * AppIcon + Adaptive Launcher + Floodlight Launch Splash Builder (v3.0.0).
 *
 * Strict Brand Fidelity + Apple ITMS-90717 Compliance:
 *   - Uses the unmodified official `gibol-icon.png` (`public/icons/icon-512.png`,
 *     synced byte-for-byte from `kas-studio-web/public/assets/games/gibol-icon.png`)
 *     without redrawing, cropping, or recoloring the artwork.
 *   - Encodes every PNG as 24-bit opaque RGB (`IHDR colorType = 2`, zero alpha channel)
 *     so Apple App Store Connect never triggers `ITMS-90717` (Invalid Large App Icon: alpha).
 *   - Populates:
 *       1. `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` (1024x1024 RGB)
 *       2. `android/app/src/main/res/values/ic_launcher_background.xml` (`#0B0E14`)
 *       3. `android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher{,_round,_foreground}.png`
 *       4. `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732{,-1,-2}.png` (2732x2732 RGB)
 *       5. `android/app/src/main/res/drawable-<density>/splash.png` (11 densities, Floodlight `#07090E` RGB)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const MASTER_ICON_PATH = resolve(ROOT, 'public', 'icons', 'icon-512.png');
const IOS_APP_ICON_PATH = resolve(
  ROOT,
  'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
);
const IOS_SPLASH_DIR = resolve(ROOT, 'ios/App/App/Assets.xcassets/Splash.imageset');
const ANDROID_RES_DIR = resolve(ROOT, 'android/app/src/main/res');

const ICON_BG_HEX = '#0B0E14';
const SPLASH_BG_HEX = '#07090E';

const ANDROID_MIPMAP_SPECS = [
  { dir: 'mipmap-mdpi', launcherSize: 48, foregroundSize: 108 },
  { dir: 'mipmap-hdpi', launcherSize: 72, foregroundSize: 162 },
  { dir: 'mipmap-xhdpi', launcherSize: 96, foregroundSize: 216 },
  { dir: 'mipmap-xxhdpi', launcherSize: 144, foregroundSize: 324 },
  { dir: 'mipmap-xxxhdpi', launcherSize: 192, foregroundSize: 432 },
];

const ANDROID_SPLASH_SPECS = [
  { dir: 'drawable', width: 480, height: 320 },
  { dir: 'drawable-land-mdpi', width: 480, height: 320 },
  { dir: 'drawable-land-hdpi', width: 800, height: 480 },
  { dir: 'drawable-land-xhdpi', width: 1280, height: 720 },
  { dir: 'drawable-land-xxhdpi', width: 1600, height: 960 },
  { dir: 'drawable-land-xxxhdpi', width: 1920, height: 1280 },
  { dir: 'drawable-port-mdpi', width: 320, height: 480 },
  { dir: 'drawable-port-hdpi', width: 480, height: 800 },
  { dir: 'drawable-port-xhdpi', width: 720, height: 1280 },
  { dir: 'drawable-port-xxhdpi', width: 960, height: 1600 },
  { dir: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
];

// Precomputed CRC32 table for deterministic 24-bit RGB PNG chunk encoding.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(typeAscii, dataBuf) {
  const typeBuf = Buffer.from(typeAscii, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(dataBuf.length, 0);
  const crcInput = Buffer.concat([typeBuf, dataBuf]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
}

/**
 * Encodes a raw RGBA buffer (`width * height * 4`) into a 24-bit opaque RGB PNG
 * (`IHDR colorType = 2`, zero alpha channel).
 */
export function encodeOpaqueRgbPng(width, height, rgbaPixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit per channel
  ihdr[9] = 2; // colorType 2 = truecolor RGB (no alpha!)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + width * 3;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // Filter type 0 (None)
    let dst = rowOffset + 1;
    let src = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      raw[dst] = rgbaPixels[src];
      raw[dst + 1] = rgbaPixels[src + 1];
      raw[dst + 2] = rgbaPixels[src + 2];
      dst += 3;
      src += 4;
    }
  }

  const compressed = deflateSync(raw, { level: 9 });
  const out = Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);

  if (out[25] !== 2) {
    throw new Error(`Expected PNG IHDR colorType 2, got ${out[25]}`);
  }
  return out;
}

const iconDataUri = `data:image/png;base64,${readFileSync(MASTER_ICON_PATH).toString('base64')}`;

function renderOpaqueSvgToPng(svgMarkup, width, backgroundHex) {
  const resvg = new Resvg(svgMarkup, {
    background: backgroundHex,
    fitTo: { mode: 'width', value: width },
  });
  const rendered = resvg.render();
  return encodeOpaqueRgbPng(rendered.width, rendered.height, rendered.pixels);
}

function buildSquareLauncherPng(size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="${ICON_BG_HEX}" />
    <image href="${iconDataUri}" x="0" y="0" width="1024" height="1024" preserveAspectRatio="xMidYMid meet" />
  </svg>`;
  return renderOpaqueSvgToPng(svg, size, ICON_BG_HEX);
}

function buildAdaptiveForegroundPng(size) {
  // Keep official icon comfortably inside Android's 66dp / 108dp (~61.1%) unclipped safe zone.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1080 1080">
    <rect width="1080" height="1080" fill="${ICON_BG_HEX}" />
    <image href="${iconDataUri}" x="230" y="230" width="620" height="620" preserveAspectRatio="xMidYMid meet" />
  </svg>`;
  return renderOpaqueSvgToPng(svg, size, ICON_BG_HEX);
}

function buildFloodlightSplashPng(width, height) {
  const shortSide = Math.min(width, height);
  const badgeSize = Math.round(
    width === 2732 && height === 2732 ? 380 : Math.max(96, shortSide * 0.24)
  );
  const x = Math.round((width - badgeSize) / 2);
  const y = Math.round((height - badgeSize) / 2);
  const glowR = Math.round(badgeSize * 1.45);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <radialGradient id="g4Glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FF5238" stop-opacity="0.18" />
        <stop offset="100%" stop-color="${SPLASH_BG_HEX}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="${SPLASH_BG_HEX}" />
    <circle cx="${Math.round(width / 2)}" cy="${Math.round(height / 2)}" r="${glowR}" fill="url(#g4Glow)" />
    <image href="${iconDataUri}" x="${x}" y="${y}" width="${badgeSize}" height="${badgeSize}" preserveAspectRatio="xMidYMid meet" />
  </svg>`;
  return renderOpaqueSvgToPng(svg, width, SPLASH_BG_HEX);
}

function main() {
  // 1. iOS 1024x1024 opaque RGB AppIcon
  mkdirSync(dirname(IOS_APP_ICON_PATH), { recursive: true });
  const iosIconBytes = buildSquareLauncherPng(1024);
  writeFileSync(IOS_APP_ICON_PATH, iosIconBytes);
  console.log(`✓ Wrote iOS AppIcon-512@2x.png (1024x1024 opaque RGB, ${iosIconBytes.byteLength}B)`);

  // 2. Android launcher background + 5 mipmap densities
  const bgXmlPath = resolve(ANDROID_RES_DIR, 'values/ic_launcher_background.xml');
  mkdirSync(dirname(bgXmlPath), { recursive: true });
  writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${ICON_BG_HEX}</color>\n</resources>\n`,
    'utf8'
  );

  for (const spec of ANDROID_MIPMAP_SPECS) {
    const mipDir = resolve(ANDROID_RES_DIR, spec.dir);
    mkdirSync(mipDir, { recursive: true });
    const launcherBytes = buildSquareLauncherPng(spec.launcherSize);
    writeFileSync(resolve(mipDir, 'ic_launcher.png'), launcherBytes);
    writeFileSync(resolve(mipDir, 'ic_launcher_round.png'), launcherBytes);
    const fgBytes = buildAdaptiveForegroundPng(spec.foregroundSize);
    writeFileSync(resolve(mipDir, 'ic_launcher_foreground.png'), fgBytes);
  }
  console.log(`✓ Synced Android mipmap-{mdpi..xxxhdpi} launcher & adaptive icons`);

  // 3. iOS 2732x2732 Floodlight Splash (all 3 scale slots)
  mkdirSync(IOS_SPLASH_DIR, { recursive: true });
  const iosSplashBytes = buildFloodlightSplashPng(2732, 2732);
  for (const file of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    writeFileSync(resolve(IOS_SPLASH_DIR, file), iosSplashBytes);
  }
  console.log(`✓ Wrote iOS Splash.imageset (2732x2732 opaque RGB, ${iosSplashBytes.byteLength}B)`);

  // 4. Android 11 Floodlight splash densities
  for (const spec of ANDROID_SPLASH_SPECS) {
    const outPath = resolve(ANDROID_RES_DIR, spec.dir, 'splash.png');
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, buildFloodlightSplashPng(spec.width, spec.height));
  }
  console.log(`✓ Synced 11 Android Floodlight (#07090E) splash drawables`);
}

main();
