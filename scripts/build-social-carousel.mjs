#!/usr/bin/env node
/**
 * Gibol (KAS-11 · v3.0.0 Floodlight Arena) — 4:5 (1080x1350) Social Launch Carousel Generator
 *
 * Renders 5 Instagram / Threads / WhatsApp 4:5 (1080x1350) PNG slides placing our
 * verified Floodlight Arena screens inside sleek phone frames with official Gibol
 * branding (`public/icons/icon-512.png`) and zero wagering / marketing fluff.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'store-listing', 'social', 'ig-carousel-4x5');
fs.mkdirSync(OUT_DIR, { recursive: true });

const h = React.createElement;
const ICON_URI = `data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'public/icons/icon-512.png')).toString('base64')}`;

const FONTS = [
  {
    name: 'Space Grotesk',
    data: fs.readFileSync(path.join(ROOT, 'public/fonts/space-grotesk-700.ttf')),
    weight: 700,
    style: 'normal',
  },
  {
    name: 'Space Grotesk',
    data: fs.readFileSync(path.join(ROOT, 'public/fonts/space-grotesk-400.ttf')),
    weight: 400,
    style: 'normal',
  },
];

const SLIDES = [
  {
    out: 'slide-01-debat-grup-wa.png',
    shot: '1-arena.png',
    kicker: '01 · ARENA PREDIKSI OLAHRAGA SOSIAL',
    title: 'Debat Skor di Grup WA Kini Ada Papan Skornya!',
    sub: 'Kunci prediksi bola, basket & esports bareng teman kantor atau kampus. 100% gratis, murni adu akurasi skor.',
    chipL: 'Mode Cepat < 15d',
    chipR: 'Bintang Jagoan x2',
  },
  {
    out: 'slide-02-bagan-playoff-5-format.png',
    shot: '2-bracket.png',
    kicker: '02 · STUDIO BAGAN PLAYOFF v3.0',
    title: '5 Bentuk Bagan Resmi: M8, UCL, NBA & BWF',
    sub: 'Isi cepat pakai preset Unggulan, 2 Kejutan, atau Acak Chaos lalu pamerkan Tiket Story 9:16.',
    chipL: 'Double-Elim & 2-Leg',
    chipR: 'Seri Best-of-7',
  },
  {
    out: 'slide-03-prediksi-klasemen-musim.png',
    shot: '3-standings.png',
    kicker: '03 · PREDIKSI KLASEMEN MUSIM PENUH',
    title: 'Susun Juara Sampai Zona Degradasi!',
    sub: ' Urutkan 18 klub BRI Super League, 20 klub EPL, SPL Singapura & tangga AFL dalam hitungan detik.',
    chipL: 'Perisai Jersei 2-Warna',
    chipR: 'Adu Akurasi Grup',
  },
  {
    out: 'slide-04-matrix-laga-anti-contek.png',
    shot: '4-grup.png',
    kicker: '04 · KLUB GRUP WHATSAPP PRIVAT',
    title: 'Matrix Laga Terbuka Tepat Saat Kick-Off!',
    sub: 'Prediksi terkunci rapat sebelum laga dimulai — bebas contek, lengkap dengan Lemari Trofi lintas turnamen.',
    chipL: '1 Kode Undangan WA',
    chipR: 'Tepat +5 · Nyaris +1',
  },
  {
    out: 'slide-05-skor-live-cta.png',
    shot: '5-scores.png',
    kicker: '05 · SKOR LIVE & ZONA WAKTU LOKAL',
    title: 'Main Gratis Sekarang di gibol.co',
    sub: 'Pantau skor live Bola, NBA, F1, Tenis & Esports otomatis dalam WIB, SGT, atau AEST.',
    chipL: 'Web · iOS · Android',
    chipR: 'KAS Studio · Jaksel',
    cta: 'BUKA GRATIS -> GIBOL.CO',
  },
];

for (const s of SLIDES) {
  const shotPath = path.join(ROOT, 'store-listing/screenshots/google/id', s.shot);
  const shotUri = `data:image/png;base64,${fs.readFileSync(shotPath).toString('base64')}`;

  const svg = await satori(
    h(
      'div',
      {
        style: {
          width: '1080px',
          height: '1350px',
          backgroundColor: '#07090E',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(255,82,56,0.26), rgba(7,9,14,0) 58%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '54px 60px 48px',
          color: '#F8FAFC',
          fontFamily: 'Space Grotesk',
        },
      },
      [
        // Header block
        h(
          'div',
          {
            style: {
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
            },
          },
          [
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  marginBottom: '16px',
                },
              },
              [
                h('img', {
                  src: ICON_URI,
                  width: 42,
                  height: 42,
                  style: { borderRadius: '10px' },
                }),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '20px',
                      fontWeight: 700,
                      letterSpacing: '0.09em',
                      color: '#FF5238',
                    },
                  },
                  s.kicker
                ),
              ]
            ),
            h(
              'div',
              {
                style: {
                  fontSize: '48px',
                  fontWeight: 700,
                  lineHeight: 1.12,
                  letterSpacing: '-0.025em',
                  marginBottom: '14px',
                  maxWidth: '940px',
                },
              },
              s.title
            ),
            h(
              'div',
              {
                style: {
                  fontSize: '23px',
                  fontWeight: 400,
                  lineHeight: 1.4,
                  color: '#CBD5E1',
                  maxWidth: '900px',
                },
              },
              s.sub.trim()
            ),
          ]
        ),

        // Upright phone preview + side chips
        h(
          'div',
          {
            style: {
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '26px',
              marginTop: '14px',
            },
          },
          [
            h(
              'div',
              {
                style: {
                  backgroundColor: '#111520',
                  border: '2px solid #263044',
                  borderRadius: '18px',
                  padding: '16px 20px',
                  width: '220px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                },
              },
              [
                h('span', { style: { fontSize: '15px', color: '#FF5238', fontWeight: 700, marginBottom: '4px' } }, 'FITUR UTAMA'),
                h('span', { style: { fontSize: '21px', fontWeight: 700, color: '#F8FAFC' } }, s.chipL),
              ]
            ),
            h(
              'div',
              {
                style: {
                  width: '450px',
                  height: '800px',
                  borderRadius: '38px',
                  border: '8px solid #242E44',
                  backgroundColor: '#0B0E14',
                  overflow: 'hidden',
                  display: 'flex',
                  boxShadow: '0 26px 60px rgba(0,0,0,0.65)',
                },
              },
              [
                h('img', {
                  src: shotUri,
                  width: 434,
                  height: 784,
                  style: { width: '434px', height: '784px', objectFit: 'cover' },
                }),
              ]
            ),
            h(
              'div',
              {
                style: {
                  backgroundColor: '#111520',
                  border: '2px solid #263044',
                  borderRadius: '18px',
                  padding: '16px 20px',
                  width: '220px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                },
              },
              [
                h('span', { style: { fontSize: '15px', color: '#34D399', fontWeight: 700, marginBottom: '4px' } }, '100% GRATIS'),
                h('span', { style: { fontSize: '21px', fontWeight: 700, color: '#F8FAFC' } }, s.chipR),
              ]
            ),
          ]
        ),

        // Footer pill
        h(
          'div',
          {
            style: {
              marginTop: '14px',
              backgroundColor: s.cta ? '#FF5238' : '#111520',
              border: s.cta ? '2px solid #FF7A66' : '2px solid #242E44',
              borderRadius: '999px',
              padding: '12px 32px',
              fontSize: '20px',
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: '0.03em',
            },
          },
          s.cta || 'GIBOL.CO · KAS STUDIO · 100% HIBURAN OLAHRAGA SOSIAL'
        ),
      ]
    ),
    { width: 1080, height: 1350, fonts: FONTS }
  );

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1080 } }).render().asPng();
  const dst = path.join(OUT_DIR, s.out);
  fs.writeFileSync(dst, png);
  console.log(`[gibol-carousel] ✓ ${s.out} (${Math.round(png.length / 1024)} KB)`);
}
