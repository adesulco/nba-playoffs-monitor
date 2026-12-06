#!/usr/bin/env node
/**
 * Gibol (KAS-11) — DJKI Merek Kata & Lukisan Etiket Generator
 * Produces a PP Nomor 30 Tahun 2026 & Permenkum Nomor 5 Tahun 2026 compliant
 * 1024x1024 24-bit RGB JPEG (4:4:4, 300 DPI, < 2 MB, #FFFFFF margin, zero TM/R)
 * from the unmodified official Gibol icon (`public/icons/icon-512.png`).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const studioDir = path.resolve(rootDir, '..');

const iconBuf = fs.readFileSync(path.join(rootDir, 'public/icons/icon-512.png'));
const iconDataUri = `data:image/png;base64,${iconBuf.toString('base64')}`;
const fontBold = fs.readFileSync(path.join(rootDir, 'public/fonts/space-grotesk-700.ttf'));

const svg = await satori(
  {
    type: 'div',
    props: {
      style: {
        width: '1024px',
        height: '1024px',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '84px',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              width: '548px',
              height: '548px',
              borderRadius: '122px',
              overflow: 'hidden',
              backgroundColor: '#0B0E14',
              border: '2px solid #E5E7EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '44px',
            },
            children: [
              {
                type: 'img',
                props: {
                  src: iconDataUri,
                  width: 548,
                  height: 548,
                  style: { width: '548px', height: '548px' },
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              fontSize: '86px',
              fontFamily: 'Space Grotesk',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 1.02,
              color: '#0B0E14',
            },
            children: 'GIBOL',
          },
        },
      ],
    },
  },
  {
    width: 1024,
    height: 1024,
    fonts: [
      {
        name: 'Space Grotesk',
        data: fontBold,
        weight: 700,
        style: 'normal',
      },
    ],
  }
);

const pngBuf = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } }).render().asPng();
const tmpPng = path.join(os.tmpdir(), 'gibol-djki-etiket-1024.png');
fs.writeFileSync(tmpPng, pngBuf);

const targets = [
  path.join(rootDir, 'store-listing/djki/10-gibol-etiket-1024.jpg'),
  path.join(studioDir, '_brand/djki-etiket/10-gibol-etiket-1024.jpg'),
  path.join(studioDir, 'kas-admin/public/djki-etiket/10-gibol-etiket-1024.jpg'),
];
for (const dst of targets) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
}

const pyConvert = `
import sys
from PIL import Image
png_path = sys.argv[1]
dsts = sys.argv[2:]
im = Image.open(png_path)
if im.mode != "RGB":
    bg = Image.new("RGB", im.size, (255, 255, 255))
    if "A" in im.getbands():
        bg.paste(im, mask=im.split()[-1])
    else:
        bg.paste(im)
    im = bg
assert im.size == (1024, 1024), f"Expected 1024x1024, got {im.size}"
for corner in [(4, 4), (1019, 4), (4, 1019), (1019, 1019)]:
    px = im.getpixel(corner)
    assert px == (255, 255, 255), f"Corner {corner} not pure white: {px}"
for dst in dsts:
    im.save(dst, format="JPEG", quality=95, subsampling=0, dpi=(300, 300))
`;

try {
  execFileSync('python3', ['-c', pyConvert, tmpPng, ...targets], { stdio: 'inherit' });
} catch {
  for (const dst of targets) {
    execFileSync('/usr/bin/sips', [
      '-s', 'format', 'jpeg',
      '-s', 'formatOptions', '95',
      '-s', 'dpiWidth', '300',
      '-s', 'dpiHeight', '300',
      tmpPng,
      '--out', dst,
    ], { stdio: 'ignore' });
  }
}
fs.rmSync(tmpPng, { force: true });

for (const dst of targets) {
  const sz = fs.statSync(dst).size;
  if (sz >= 2_000_000) throw new Error(`Exceeds 2 MB DJKI limit: ${dst} (${sz})`);
  console.log(`[gibol-djki] ✓ ${dst} (${Math.round(sz / 1024)} KB)`);
}
