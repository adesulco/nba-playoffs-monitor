/**
 * Sistem 4a share cards — KAS Arena v2.1 (Obsidian + KAS Coral).
 *
 * Moments:
 *   g4-arena     — platform / rules / hub link unfurl
 *   g4-tools     — club standings / ladder predictor unfurl
 *   g4-juara     — weekly grup winner
 *   g4-streak    — ×N correct in a row
 *   g4-matchday  — pre-match challenge with the grup's consensus split
 *   g4-gugur     — survivor elimination moment
 *   g4-bracket   — playoff simulator champion card
 *   g4-invite    — grup or Partner Watch-Party ("Nobar") invite
 *
 * ALWAYS DARK (`#080A0F` Obsidian Stadium) so shared PNGs read crisp against
 * both light and dark WhatsApp, Slack, X, and Discord chat bubbles.
 *
 * Two sizes off one renderer: `square` 1080×1080 for WA/IG, and `og`
 * 1200×630 for link unfurls. Lives under api/_lib/ (dispatched from
 * api/og-recap.js via ?type=g4-*) so we stay at 8/12 Vercel Hobby functions.
 */

import React from 'react';

const h = React.createElement;

const INK = '#080A0F';
const SURFACE = '#11151F';
const BORDER = 'rgba(255,255,255,0.12)';
const PAPER = '#F8FAFC';
const SCARLET = '#FF4429';
const SCARLET_SOFT = '#FF5238';
const MUTED = '#94A3B8';

/** Card copy per moment. Second headline line renders in KAS Coral. */
function moment(type, p) {
  switch (type) {
    case 'g4-arena':
      return {
        context: p.context || 'KAS ARENA · GIBOL.CO',
        line1: p.line1 || 'Bagan, Klasemen,',
        line2: p.line2 || '& Tebak Skor.',
        stats: [
          p.sub1 || 'Simulasi Playoff 30 Detik · Prediksi Klasemen · Grup WA',
          p.sub2 || '100% Gratis · Tanpa Iklan · Karya KAS Studio',
        ],
        cta: p.cta || 'Mulai main → gibol.co',
      };
    case 'g4-tools':
      return {
        context: p.context || 'PREDIKSI KLASEMEN',
        line1: p.comp || 'Susun Urutan',
        line2: p.season || 'Klub Musim Ini.',
        stats: [
          p.sub1 || 'Urutkan juara sampai zona degradasi dalam 30 detik.',
          p.sub2 || 'Kunci ke Grup WA tanpa daftar · gibol.co/tools',
        ],
        cta: p.slug ? `Susun tabelmu → gibol.co/tools/${p.slug}` : 'gibol.co/tools',
      };
    case 'g4-juara':
      return {
        context: p.context || 'REKAP PEKAN',
        line1: 'Juara',
        line2: 'grup.',
        stats: [
          `${p.name || 'Kamu'} · ${p.points || '0'} pts · #1 dari ${p.members || '0'}`,
          p.grup || '',
        ],
        cta: p.code ? `Tantang grupnya → gibol.co/g/${p.code}` : 'gibol.co',
      };
    case 'g4-streak':
      return {
        context: p.context || 'REKAP PEKAN',
        line1: 'Streak',
        line2: `×${p.streak || '0'} benar.`,
        stats: [
          `${p.name || 'Kamu'}${p.rank ? ` · naik ke #${p.rank}` : ''}`,
          `${p.streak || '0'} pick beruntun tepat`,
        ],
        cta: p.code ? `Berani samain? → gibol.co/g/${p.code}` : 'gibol.co',
      };
    case 'g4-matchday':
      return {
        context: p.context || '● MALAM INI',
        line1: p.home || 'Indonesia',
        line2: p.away || 'Thailand',
        separator: true,
        stats: [
          p.pct && p.pick ? `Grup kami ${p.pct}% pilih ${p.pick}.` : 'Grup kami sudah kunci tebakan.',
          'Tebakan kamu apa?',
        ],
        cta: p.code ? `Ikut tebak → gibol.co/g/${p.code}` : 'gibol.co',
        live: true,
      };
    case 'g4-gugur':
      return {
        context: p.context || 'MODE GUGUR',
        line1: 'Gugur',
        line2: p.mw ? `di MW${p.mw}.` : 'duluan.',
        stats: [
          `${p.name || 'Satu kursi kosong'}${p.grup ? ` · ${p.grup}` : ''}`,
          p.alive ? `${p.alive} orang masih bertahan.` : 'Sisanya masih bertahan.',
        ],
        cta: p.code ? `Berani coba? → gibol.co/gugur/${p.code}` : 'gibol.co',
      };
    case 'g4-bracket':
      return {
        context: p.context || 'SIMULASI PLAYOFF',
        line1: p.champ || 'Bagan Playoff',
        line2: p.champ ? 'versi baganmu.' : '30 Detik.',
        stats: [
          p.runnerUp ? `${p.comp || 'Playoff'} · Final vs ${p.runnerUp}` : (p.comp || 'M8 · UCL · NBA · BWF · Piala Asia'),
          p.sub || 'Simulasikan skenario juara & tantang grup WhatsApp kamu.',
        ],
        cta: p.code
          ? `Adu bagan → gibol.co/g/${p.code}`
          : p.slug
            ? `Coba skenariomu → gibol.co/simulasi/${p.slug}`
            : 'gibol.co/simulasi',
      };
    case 'g4-invite':
    default:
      return {
        context: p.sponsor ? 'NOBAR & PARTNER POOL' : (p.context || 'UNDANGAN GRUP'),
        line1: p.sponsor ? (p.grup || 'Grup Nobar') : 'Kursimu',
        line2: p.sponsor ? 'sudah dibuka.' : 'masih kosong.',
        stats: [
          `${p.grup || 'Grup'}${p.members ? ` · ${p.members} anggota` : ''}`,
          p.season || 'Tebak skor 3 tap · 100% gratis demi gengsi',
        ],
        cta: p.slug
          ? `Gabung gratis → gibol.co/p/${p.slug}`
          : p.code
            ? `Gabung gratis → gibol.co/g/${p.code}`
            : 'gibol.co',
      };
  }
}

/** Architectural KAS Arena v2 crest + gibol. wordmark + KAS STUDIO badge. */
function logoBlock(isOg) {
  const box = isOg ? 48 : 62;
  const wordSize = isOg ? 34 : 44;
  return h(
    'div',
    {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: isOg ? 14 : 18,
      },
    },
    h(
      'div',
      {
        style: {
          width: box,
          height: box,
          borderRadius: isOg ? 12 : 16,
          background: SURFACE,
          border: `2px solid ${SCARLET}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Space Grotesk',
          fontWeight: 700,
          fontSize: isOg ? 26 : 34,
          color: PAPER,
        },
      },
      'G'
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'baseline',
            fontFamily: 'Space Grotesk',
            fontWeight: 700,
            fontSize: wordSize,
            lineHeight: 1,
            letterSpacing: -1.2,
            color: PAPER,
          },
        },
        h('span', null, 'gibol'),
        h('span', { style: { color: SCARLET_SOFT } }, '.')
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontFamily: 'JetBrains Mono',
            fontWeight: 700,
            fontSize: isOg ? 11 : 14,
            letterSpacing: 2.2,
            color: MUTED,
            marginTop: 4,
          },
        },
        'KAS STUDIO'
      )
    )
  );
}

/**
 * Build the card tree. `size` is 'square' (1080×1080) or 'og' (1200×630).
 */
export function buildShare4a(type, params) {
  const size = params.size === 'og' ? 'og' : 'square';
  const isOg = size === 'og';
  const W = isOg ? 1200 : 1080;
  const H = isOg ? 630 : 1080;
  const m = moment(type, params);

  const pad = isOg ? 60 : 84;
  const headlineSize = isOg ? 88 : 124;
  const sponsorName = String(params.sponsor || '').trim().slice(0, 42);
  const accentPill = /^#[0-9a-fA-F]{6}$/.test(String(params.accent || '').trim())
    ? String(params.accent).trim()
    : SCARLET;

  return h(
    'div',
    {
      style: {
        width: W,
        height: H,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: INK,
        padding: pad,
        fontFamily: 'Instrument Sans',
        borderTop: `8px solid ${accentPill}`,
      },
    },
    // Top row — logo + optional sponsor badge + context pill
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: isOg ? 18 : 24 } },
        logoBlock(isOg),
        sponsorName
          ? h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  borderLeft: `2px solid ${BORDER}`,
                  paddingLeft: isOg ? 16 : 20,
                },
              },
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    fontFamily: 'JetBrains Mono',
                    fontSize: isOg ? 12 : 15,
                    fontWeight: 700,
                    letterSpacing: 1.8,
                    color: SCARLET_SOFT,
                  },
                },
                'VERIFIED PARTNER'
              ),
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    fontSize: isOg ? 22 : 28,
                    fontWeight: 700,
                    color: PAPER,
                    marginTop: 2,
                  },
                },
                sponsorName
              )
            )
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            padding: isOg ? '8px 16px' : '10px 20px',
            borderRadius: 999,
            background: SURFACE,
            border: `1px solid ${BORDER}`,
            fontFamily: 'JetBrains Mono',
            fontSize: isOg ? 15 : 19,
            fontWeight: 700,
            letterSpacing: 1.5,
            color: m.live ? SCARLET_SOFT : MUTED,
          },
        },
        m.context
      )
    ),

    // Headline — two lines in Space Grotesk
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column' } },
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontFamily: 'Space Grotesk',
            fontWeight: 700,
            fontSize: headlineSize,
            lineHeight: 1.02,
            letterSpacing: -headlineSize * 0.032,
            color: PAPER,
          },
        },
        m.line1
      ),
      m.separator
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                fontFamily: 'JetBrains Mono',
                fontSize: headlineSize * 0.36,
                fontWeight: 700,
                color: MUTED,
                marginTop: 6,
                marginBottom: 6,
              },
            },
            'VS'
          )
        : null,
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontFamily: 'Space Grotesk',
            fontWeight: 700,
            fontSize: headlineSize,
            lineHeight: 1.02,
            letterSpacing: -headlineSize * 0.032,
            color: m.separator ? PAPER : SCARLET_SOFT,
          },
        },
        m.line2
      )
    ),

    // Stats block + architectural CTA bar
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column' } },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', marginBottom: isOg ? 20 : 32 } },
        ...m.stats.filter(Boolean).map((line, i) =>
          h(
            'div',
            {
              key: `s${i}`,
              style: {
                display: 'flex',
                fontSize: isOg ? 24 : 32,
                fontWeight: i === 0 ? 700 : 600,
                lineHeight: 1.38,
                color: i === 0 ? PAPER : MUTED,
              },
            },
            line
          )
        )
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: accentPill,
            color: '#FFFFFF',
            borderRadius: 16,
            padding: isOg ? '16px 28px' : '24px 36px',
            fontFamily: 'Space Grotesk',
            fontSize: isOg ? 24 : 32,
            fontWeight: 700,
          },
        },
        h('span', null, m.cta),
        h(
          'span',
          {
            style: {
              fontFamily: 'JetBrains Mono',
              fontSize: isOg ? 14 : 18,
              letterSpacing: 1.5,
              opacity: 0.9,
            },
          },
          'GRATIS · TANPA IKLAN'
        )
      )
    )
  );
}

export const SHARE4A_TYPES = [
  'g4-arena',
  'g4-tools',
  'g4-juara',
  'g4-streak',
  'g4-matchday',
  'g4-invite',
  'g4-gugur',
  'g4-bracket',
];

/** Pixel size for a given request, so the caller can set ImageResponse. */
export function share4aSize(params) {
  return params.size === 'og'
    ? { width: 1200, height: 630 }
    : { width: 1080, height: 1080 };
}
