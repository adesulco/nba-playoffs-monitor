#!/usr/bin/env node
/**
 * sync-v3-brand-icons.mjs — Gibol v3.0 Floodlight Arena Official Brand Sync.
 *
 * Strict Read-Only Brand Lock:
 *   - NEVER redraws, crops, recolors, or re-encodes any official brand file.
 *   - Copies `../kas-studio-web/public/assets/games/gibol-icon.png` (when
 *     present in the monorepo workspace; otherwise verifies the committed
 *     `public/gibol-logo-512.png` master) byte-for-byte across all legacy PNG
 *     icon targets so the July 2026 amber-bullseye assets are retired cleanly.
 *   - Copies `public/brand/gibol-favicon.svg` byte-for-byte onto
 *     `public/brand/gibol-mark.svg`.
 */

import { createHash } from 'node:crypto';
import {
  copyFileSync as fsCopyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const WORKSPACE_PNG_MASTER = resolve(
  ROOT,
  '..',
  'kas-studio-web',
  'public',
  'assets',
  'games',
  'gibol-icon.png',
);
const LOCAL_PNG_FALLBACK = resolve(ROOT, 'public', 'gibol-logo-512.png');
const SVG_MASTER = resolve(ROOT, 'public', 'brand', 'gibol-favicon.svg');

const PNG_TARGETS = [
  'public/gibol-logo-512.png',
  'public/gibol-logo-1024.png',
  'public/apple-touch-icon.png',
  'public/icons/apple-touch-icon.png',
  'public/icons/icon-512.png',
  'public/icons/icon-maskable-512.png',
  'public/icons/icon-192.png',
  'public/icons/icon-maskable-192.png',
];

const SVG_TARGETS = ['public/brand/gibol-mark.svg'];

function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

const pngSource = existsSync(WORKSPACE_PNG_MASTER)
  ? WORKSPACE_PNG_MASTER
  : LOCAL_PNG_FALLBACK;

if (!existsSync(pngSource)) {
  console.error(`FATAL: official PNG icon master not found at ${pngSource}`);
  process.exit(1);
}
if (!existsSync(SVG_MASTER)) {
  console.error(`FATAL: official SVG crest master not found at ${SVG_MASTER}`);
  process.exit(1);
}

const masterPngHash = sha256(pngSource);
const masterSvgHash = sha256(SVG_MASTER);

for (const rel of PNG_TARGETS) {
  const dest = resolve(ROOT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  if (dest !== pngSource) {
    fsCopyFileSync(pngSource, dest);
  }
  const destHash = sha256(dest);
  if (destHash !== masterPngHash) {
    console.error(`FATAL: SHA-256 mismatch after copying ${rel}`);
    process.exit(1);
  }
}

for (const rel of SVG_TARGETS) {
  const dest = resolve(ROOT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  fsCopyFileSync(SVG_MASTER, dest);
  const destHash = sha256(dest);
  if (destHash !== masterSvgHash) {
    console.error(`FATAL: SHA-256 mismatch after copying ${rel}`);
    process.exit(1);
  }
}

console.log(
  `✓ Synced ${PNG_TARGETS.length} PNG icon targets (sha256=${masterPngHash.slice(0, 12)}) and ${SVG_TARGETS.length} SVG mark target (sha256=${masterSvgHash.slice(0, 12)})`,
);
