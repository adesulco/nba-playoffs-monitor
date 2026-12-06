/**
 * Store listings for Apple App Store & Google Play Console (`store-listing/listing.json`),
 * field character-limit validators, markdown renderer (`store-listing/LISTINGS.md`),
 * and structured `v3.0.0` "Floodlight Arena" player-first update highlights shared
 * with the in-app `WhatsNewModal4a` continuity card.
 */

export const LISTING_LIMITS = Object.freeze({
  apple: Object.freeze({
    name: 30,
    subtitle: 30,
    promotionalText: 170,
    whatsNew: 4000,
    keywords: 100,
    description: 4000,
  }),
  google: Object.freeze({
    title: 30,
    shortDescription: 80,
    whatsNew: 499,
    fullDescription: 4000,
  }),
});

export const paragraphs = (lines = []) => lines.join('\n\n');
export const linesBlock = (lines = []) => lines.join('\n');

export function listingFields(listing) {
  return ['id', 'en'].flatMap((lang) => {
    const { apple, google } = listing[lang];
    const a = LISTING_LIMITS.apple;
    const g = LISTING_LIMITS.google;
    return [
      { where: `${lang} apple name`, text: apple.name, limit: a.name },
      { where: `${lang} apple subtitle`, text: apple.subtitle, limit: a.subtitle },
      { where: `${lang} apple promotional text`, text: apple.promotionalText, limit: a.promotionalText },
      { where: `${lang} apple what's new`, text: paragraphs(apple.whatsNew), limit: a.whatsNew },
      { where: `${lang} apple keywords`, text: apple.keywords, limit: a.keywords },
      { where: `${lang} apple description`, text: paragraphs(apple.description), limit: a.description },
      { where: `${lang} google title`, text: google.title, limit: g.title },
      { where: `${lang} google short description`, text: google.shortDescription, limit: g.shortDescription },
      { where: `${lang} google what's new`, text: linesBlock(google.whatsNew), limit: g.whatsNew },
      { where: `${lang} google full description`, text: paragraphs(google.fullDescription), limit: g.fullDescription },
    ];
  });
}

const block = (label, text, limit) =>
  `**${label}** (${[...text].length} of ${limit} characters)\n\n\`\`\`text\n${text}\n\`\`\`\n`;

export function renderListings(listing) {
  const out = [
    '# Gibol Store Listings (v3.0.0 Floodlight Arena)',
    '',
    `Generated from \`store-listing/listing.json\` via \`npm run store-listing\`; edit \`listing.json\` rather than this file directly. ${listing.status} Build: \`${listing.build}\`.`,
    '',
  ];
  const a = LISTING_LIMITS.apple;
  const g = LISTING_LIMITS.google;
  for (const [lang, title] of [
    ['id', 'Bahasa Indonesia (Primary Locale)'],
    ['en', 'English (`en-US`)'],
  ]) {
    const { apple, google } = listing[lang];
    out.push(`## ${title}`, '', '### Apple App Store', '');
    out.push(block('Name', apple.name, a.name));
    out.push(block('Subtitle', apple.subtitle, a.subtitle));
    out.push(block('Promotional text', apple.promotionalText, a.promotionalText));
    out.push(block("What's New (Release Notes)", paragraphs(apple.whatsNew), a.whatsNew));
    out.push(block('Keywords', apple.keywords, a.keywords));
    out.push(block('Description', paragraphs(apple.description), a.description));
    out.push('### Google Play', '');
    out.push(block('Title', google.title, g.title));
    out.push(block('Short description', google.shortDescription, g.shortDescription));
    out.push(block("What's New (Release Notes)", linesBlock(google.whatsNew), g.whatsNew));
    out.push(block('Full description', paragraphs(google.fullDescription), g.fullDescription));
  }
  return `${out.join('\n').trimEnd()}\n`;
}

/**
 * In-app "What's New in v3.0 Floodlight Arena" continuity data.
 * Auto-surfaces once ONLY for returning players upgrading from < 3.0.0,
 * and can be reopened anytime from Profile.
 */
export const WHATS_NEW_V3 = Object.freeze({
  version: '3.0.0',
  badge: {
    id: 'BARU · v3.0 FLOODLIGHT ARENA',
    en: 'NEW · v3.0 FLOODLIGHT ARENA',
  },
  title: {
    id: 'Lampu Stadion Resmi Menyala!',
    en: 'Stadium Lights Are On!',
  },
  hook: {
    id: 'Selamat datang di tampilan baru Floodlight Arena. Isi semua skor pekan ini lebih cepat, uji skenario kejutan di bagan playoff, dan pamerkan Kartu Cerita 9:16 ke grup WhatsApp kamu.',
    en: 'Welcome to Floodlight Arena. Lock every matchday score faster, test upset paths in Bracket Studio, and share 9:16 Story Cards straight to your WhatsApp grup.',
  },
  missions: Object.freeze([
    {
      key: 'rapid',
      title: {
        id: 'Mode Cepat & Bintang Jagoan x2',
        en: 'Rapid-Pick Deck & Jagoan x2 Star',
      },
      desc: {
        id: 'Atur skor semua laga pekan ini dalam satu layar dan simpan sekaligus.',
        en: 'Step through every matchday scoreline on one deck and save in one tap.',
      },
      cta: { id: 'Coba Mode Cepat', en: 'Open Rapid Deck' },
      to: '/',
    },
    {
      key: 'bracket',
      title: {
        id: 'Studio Bagan: Coba 2 Kejutan!',
        en: 'Bracket Studio: Try 2 Upsets!',
      },
      desc: {
        id: 'Tantangan malam ini: isi otomatis M8 Knockout dengan 2 Kejutan lalu bagikan Kartu Cerita 9:16.',
        en: 'Tonight’s dare: quick-fill M8 Knockout with 2 Upsets and export your 9:16 Story Card.',
      },
      cta: { id: 'Buka Bagan M8', en: 'Try M8 Bracket' },
      to: '/simulasi/M8-KO-2027',
    },
    {
      key: 'standings',
      title: {
        id: 'Susun Klasemen Super League',
        en: 'Rank Super League Table',
      },
      desc: {
        id: 'Pindahkan klub ke posisi puncak dalam dua ketukan lengkap dengan perisai jersey baru.',
        en: 'Jump any club to your predicted rank in two taps with new 2-color kit shields.',
      },
      cta: { id: 'Susun Klasemen', en: 'Rank Standings' },
      to: '/tools/super-league',
    },
    {
      key: 'grup',
      title: {
        id: 'Matrix Laga Grup WhatsApp',
        en: 'WhatsApp Grup Match Matrix',
      },
      desc: {
        id: 'Intip pilihan semua teman satu grup berdampingan begitu kickoff dimulai.',
        en: 'Compare every grup member’s picks side-by-side right after kickoff.',
      },
      cta: { id: 'Buka Markas Grup', en: 'Open Grup Hub' },
      to: '/grup',
    },
  ]),
});
