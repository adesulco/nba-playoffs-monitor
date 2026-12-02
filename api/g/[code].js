/**
 * GET /g/:code for link crawlers (rewritten from /api/g/:code).
 *
 * WHY THIS EXISTS
 * ---------------
 * `/g/:code` rewrites to the static SPA shell, and crawlers don't execute
 * JS — so the <SEO> tags InviteLanding.jsx sets at runtime were never seen.
 * Sharing a grup invite on WhatsApp previewed "Skor Live NBA · F1 · Liga
 * Inggris" with the generic site image: someone sends "join my grup" and the
 * recipient sees a live-scores ad. The invite IS the acquisition loop, so
 * that was the most expensive broken thing on the site.
 *
 * Only crawlers reach this handler — vercel.json routes here on a
 * user-agent `has` condition, so human traffic keeps hitting the SPA and the
 * live invite flow is untouched. Same shape as api/recap/page/[gameId].js.
 *
 * The og:image points at the g4-invite share card at its 1200×630 crop
 * (`size=og`) — link unfurls are landscape; the 1080² crop is for a human
 * pasting the image itself into a chat.
 */

export const config = { runtime: 'edge' };

const ORIGIN = 'https://www.gibol.co';

/**
 * Human labels for competition keys come from the registry mirror
 * (doc 17 §2.1) — the edge bundler inlines the JSON. Unknown keys fall
 * through to no season line at all: a blank line reads better than a slug
 * on the single most-shared image we produce.
 */
import registry from '../../src/pickem/competitions.json';
const COMPETITION_LABELS = Object.fromEntries(
  Object.values(registry.competitions).map((c) => [c.key, c.labelLong.id]),
);

export default async function handler(req) {
  const url = new URL(req.url);
  // Vercel supplies the segment as ?code=… (or ?slug=… for /p/:slug partner pools)
  const slug = url.searchParams.get('slug') || '';
  const code = url.searchParams.get('code') || url.pathname.split('/').filter(Boolean).pop() || '';

  const league = await fetchLeague({ code: slug ? '' : code, slug });

  // A dead or mistyped code still has to unfurl as something sane — a
  // crawler must never see a 404 card for a link a human is about to open.
  const name = league?.name || 'Grup Pick’em';
  const members = league?.member_count ?? 0;
  const sponsor = league?.sponsor || null;
  const inviter = sponsor?.brand_name
    ? sponsor.brand_name
    : league?.members?.find((m) => m.is_owner)?.display_name ||
      league?.members?.[0]?.display_name ||
      '';
  const seasonLabel = COMPETITION_LABELS[league?.competition] || '';

  const title = sponsor?.brand_name
    ? `${name} × ${sponsor.brand_name} | Gibol · KAS Studio`
    : inviter
      ? `${inviter} mengundang kamu ke ${name} | Gibol`
      : `Gabung ${name} di Gibol · KAS Studio`;
  const desc = sponsor?.prize_summary
    ? `${sponsor.prize_summary} · ${members} anggota sudah bergabung. 100% gratis di gibol.co.`
    : members
      ? `${members} anggota sudah bergabung. Tebak skor dalam 3 tap, 100% gratis — semua demi gengsi.`
      : 'Tebak skor dalam 3 tap bersama grup WhatsApp kamu — 100% gratis karya KAS Studio.';

  const pageUrl = slug
    ? `${ORIGIN}/p/${encodeURIComponent(slug)}`
    : `${ORIGIN}/g/${encodeURIComponent(code)}`;
  const effectiveCode = league?.invite_code || code;
  const ogImage =
    `${ORIGIN}/api/og-recap?type=g4-invite&size=og` +
    `&grup=${encodeURIComponent(name)}` +
    `&members=${encodeURIComponent(String(members))}` +
    `&code=${encodeURIComponent(effectiveCode)}` +
    (slug ? `&slug=${encodeURIComponent(slug)}` : '') +
    (seasonLabel ? `&season=${encodeURIComponent(seasonLabel)}` : '') +
    (sponsor?.brand_name ? `&sponsor=${encodeURIComponent(sponsor.brand_name)}` : '') +
    (sponsor?.accent_color ? `&accent=${encodeURIComponent(sponsor.accent_color)}` : '');

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Gibol · KAS Studio" />
<meta property="og:locale" content="id_ID" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(ogImage)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:url" content="${esc(pageUrl)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${esc(ogImage)}" />
<link rel="canonical" href="${esc(pageUrl)}" />
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(pageUrl)}">Buka undangan</a></p>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Short edge TTL: member_count changes as people join, and a stale
      // "3 orang udah gabung" on a growing grup reads as dead.
      'cache-control': 'public, s-maxage=120, stale-while-revalidate=600',
    },
  });
}

async function fetchLeague({ code, slug }) {
  if (!code && !slug) return null;
  try {
    const q = slug
      ? `slug=${encodeURIComponent(slug)}`
      : `code=${encodeURIComponent(code)}`;
    const res = await fetch(
      `${ORIGIN}/api/pickem?_action=league-detail&${q}`,
      { headers: { accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data.league) return null;
    return { ...data.league, members: data.members || [] };
  } catch {
    // Never fail the unfurl on a lookup error — generic copy beats no card.
    return null;
  }
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
