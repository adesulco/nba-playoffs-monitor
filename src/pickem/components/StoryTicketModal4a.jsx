/**
 * StoryTicketModal4a.jsx — 1080×1350 WA Status / IG Story Vertical Ticket Generator (v3.0.0).
 *
 * Client-side HTML5 `<canvas width="1080" height="1350">` renderer producing crisp
 * stadium-floodlight share tickets for Bracket Champions, Standings Tables, Grup
 * Clubhouse Podiums, and Gugur Survivor runs — zero server round-trip required.
 */

import { useEffect, useRef, useState } from 'react';
import { resolveClubColors } from './ClubShield4a.jsx';
import { IconShare, IconCheck, IconCopy } from './icons4a.jsx';
import { IconStoryCard } from './ArenaBadges4a.jsx';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawTicketCanvas(canvas, {
  eyebrow = 'GIBOL · FLOODLIGHT ARENA',
  competitionLabel = 'TURNAMEN',
  headline = 'Juara Pilihanmu',
  subheadline = '',
  accentHex = '#FF5238',
  heroTeam = '',
  rows = [],
  inviteCode = '',
  footerUrl = 'gibol.co',
  lang = 'id',
}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  const kit = resolveClubColors(heroTeam || headline, accentHex);
  const primaryGlow = kit.primary || accentHex || '#FF5238';

  // 1. Stadium Floodlight Pitch Backdrop (#07090E)
  ctx.fillStyle = '#07090E';
  ctx.fillRect(0, 0, W, H);

  // Dual radial stadium floodlights
  const g1 = ctx.createRadialGradient(200, 180, 30, 200, 180, 620);
  g1.addColorStop(0, `${primaryGlow}44`);
  g1.addColorStop(1, 'rgba(7,9,14,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(880, 240, 20, 880, 240, 560);
  g2.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  g2.addColorStop(1, 'rgba(7,9,14,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let gx = 60; gx < W; gx += 48) {
    for (let gy = 60; gy < H; gy += 48) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 2. Outer Stadium Ticket Card
  const cardX = 56;
  const cardY = 56;
  const cardW = W - 112;
  const cardH = H - 112;

  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#101520';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.stroke();

  // Top coral accent bar
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, 14, 7);
  ctx.fillStyle = primaryGlow;
  ctx.fill();
  ctx.restore();

  // 3. Brand Header Lockup
  // Squircle mark
  roundRect(ctx, cardX + 48, cardY + 46, 62, 62, 16);
  ctx.fillStyle = '#07090E';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('G', cardX + 79, cardY + 89);
  ctx.beginPath();
  ctx.arc(cardX + 96, cardY + 62, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FF5238';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 34px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('gibol.co', cardX + 126, cardY + 78);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('KAS STUDIO · ARENA PREDIKSI', cardX + 126, cardY + 104);

  // Competition pill top-right
  const compUpper = String(competitionLabel || '').toUpperCase().slice(0, 26);
  ctx.font = '700 19px "JetBrains Mono", monospace';
  const pillW = Math.min(400, ctx.measureText(compUpper).width + 44);
  roundRect(ctx, cardX + cardW - 48 - pillW, cardY + 54, pillW, 46, 23);
  ctx.fillStyle = '#182032';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.textAlign = 'center';
  ctx.fillText(compUpper, cardX + cardW - 48 - pillW / 2, cardY + 84);

  // 4. Hero Spotlight Block
  const heroBoxY = cardY + 146;
  roundRect(ctx, cardX + 48, heroBoxY, cardW - 96, 290, 28);
  ctx.fillStyle = '#0B101B';
  ctx.fill();
  ctx.strokeStyle = `${primaryGlow}66`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FF5238';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(String(eyebrow || '').toUpperCase(), cardX + 84, heroBoxY + 56);

  // Club kit shield badge inside hero
  roundRect(ctx, cardX + 84, heroBoxY + 84, 88, 88, 22);
  ctx.fillStyle = kit.primary;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(kit.code.slice(0, 3), cardX + 128, heroBoxY + 139);

  // Big Headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  const headText = String(headline || '').slice(0, 28);
  ctx.font = headText.length > 18
    ? '800 48px "Space Grotesk", system-ui, sans-serif'
    : '800 58px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(headText, cardX + 196, heroBoxY + 144);

  if (subheadline) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 25px "Instrument Sans", system-ui, sans-serif';
    ctx.fillText(String(subheadline).slice(0, 52), cardX + 84, heroBoxY + 232);
  }

  // 5. Structured Rows (Standings / Bracket Path / Grup Podium)
  const listStartY = heroBoxY + 326;
  const visibleRows = rows.slice(0, 6);
  const rowH = 92;
  const rowGap = 14;

  visibleRows.forEach((r, idx) => {
    const ry = listStartY + idx * (rowH + rowGap);
    roundRect(ctx, cardX + 48, ry, cardW - 96, rowH, 20);
    ctx.fillStyle = r.highlight ? 'rgba(16, 185, 129, 0.14)' : '#182032';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = r.highlight ? '#10B981' : 'rgba(255, 255, 255, 0.09)';
    ctx.stroke();

    const rowKit = resolveClubColors(r.label || '');
    // Rank pill
    roundRect(ctx, cardX + 72, ry + 22, 56, 48, 12);
    ctx.fillStyle = idx === 0 ? '#10B981' : '#0B101B';
    ctx.fill();
    ctx.fillStyle = idx === 0 ? '#07090E' : '#94A3B8';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(r.rank ?? `#${idx + 1}`), cardX + 100, ry + 54);

    // Kit dot
    ctx.beginPath();
    ctx.arc(cardX + 156, ry + 46, 12, 0, Math.PI * 2);
    ctx.fillStyle = rowKit.primary;
    ctx.fill();

    // Row label
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Instrument Sans", system-ui, sans-serif';
    ctx.fillText(String(r.label || '').slice(0, 26), cardX + 184, ry + 56);

    // Row meta right
    if (r.meta) {
      ctx.textAlign = 'right';
      ctx.fillStyle = r.highlight ? '#10B981' : '#FACC15';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(String(r.meta).slice(0, 16), cardX + cardW - 76, ry + 55);
    }
  });

  // 6. Perforated Ticket Divider + Footer CTA
  const footY = cardY + cardH - 134;
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 44, footY);
  ctx.lineTo(cardX + cardW - 44, footY);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(
    lang === 'id' ? 'Adu skenario gratis bareng grup WA' : 'Challenge your WhatsApp grup free',
    cardX + 52,
    footY + 58,
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 21px "JetBrains Mono", monospace';
  ctx.fillText(footerUrl, cardX + 52, footY + 94);

  if (inviteCode) {
    const codeLabel = `KODE: ${inviteCode}`;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    const cw = ctx.measureText(codeLabel).width + 44;
    roundRect(ctx, cardX + cardW - 52 - cw, footY + 34, cw, 58, 16);
    ctx.fillStyle = '#FF5238';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(codeLabel, cardX + cardW - 52 - cw / 2, footY + 71);
  }
}

export default function StoryTicketModal4a({
  open,
  onClose,
  eyebrow,
  competitionLabel,
  headline,
  subheadline,
  accentHex,
  heroTeam,
  rows = [],
  inviteCode = '',
  shareUrl = 'https://www.gibol.co',
  shareText = '',
  lang = 'id',
}) {
  const tx = (en, id) => (lang === 'id' ? id : en);
  const canvasRef = useRef(null);
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cleanDisplayUrl = String(shareUrl || 'gibol.co')
        .replace(/^https?:\/\/(www\.)?/, '')
        .slice(0, 38);
      drawTicketCanvas(canvas, {
        eyebrow,
        competitionLabel,
        headline,
        subheadline,
        accentHex,
        heroTeam,
        rows,
        inviteCode,
        footerUrl: cleanDisplayUrl,
        lang,
      });
      try {
        setDataUrl(canvas.toDataURL('image/png'));
      } catch {}
    }, 30);
    return () => clearTimeout(timer);
  }, [
    open,
    eyebrow,
    competitionLabel,
    headline,
    subheadline,
    accentHex,
    heroTeam,
    rows,
    inviteCode,
    shareUrl,
    lang,
  ]);

  if (!open) return null;

  async function handleNativeShare() {
    const canvas = canvasRef.current;
    if (!canvas || sharing) return;
    setSharing(true);
    try {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (blob && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([blob], 'gibol-story-ticket.png', { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: headline || 'Gibol',
            text: shareText ? `${shareText} ${shareUrl}` : shareUrl,
          });
          setSharing(false);
          return;
        }
      }
      // Fallback: download PNG automatically
      const url = dataUrl || canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gibol-story-ticket-1080x1350.png';
      a.click();
    } catch {
      // user cancelled share sheet
    }
    setSharing(false);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(
        shareText ? `${shareText}\n${shareUrl}` : shareUrl,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  }

  return (
    <div
      className="g4-modal-sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tx('Story Share Ticket', 'Tiket Story WA / IG')}
    >
      <div
        className="g4-modal-sheet-panel"
        style={S.panel}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={S.head}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={S.iconBadge}>
              <IconStoryCard size={15} />
            </span>
            <div>
              <div style={S.eyebrow}>1080 × 1350 · WA STATUS &amp; IG STORY</div>
              <div style={S.title}>{tx('Your Arena Story Ticket', 'Tiket Story Arena Kamu')}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Close', 'Tutup')}
            style={S.closeBtn}
          >
            ✕
          </button>
        </div>

        <div style={S.previewBox}>
          <canvas
            ref={canvasRef}
            width={1080}
            height={1350}
            style={S.canvasPreview}
          />
        </div>

        <div style={S.actions}>
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={sharing}
            style={S.primaryBtn}
          >
            <IconShare size={16} />
            <span>
              {sharing
                ? tx('Preparing PNG…', 'Menyiapkan gambar…')
                : tx('Share / Download 1080×1350 PNG', 'Bagikan / Unduh Tiket 1080×1350')}
            </span>
          </button>

          <div style={S.secRow}>
            <button type="button" onClick={handleCopyLink} style={S.secBtn}>
              {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              <span>{copied ? tx('Link copied!', 'Link tersalin!') : tx('Copy WA Link', 'Salin Link WA')}</span>
            </button>
            {dataUrl && (
              <a
                href={dataUrl}
                download="gibol-story-1080x1350.png"
                style={{ ...S.secBtn, textDecoration: 'none' }}
              >
                <span>{tx('Save PNG', 'Simpan PNG')}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const S = {
  panel: {
    padding: 18,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    background: 'var(--g4-lose-bg)',
    color: 'var(--g4-accent)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-accent)',
  },
  title: {
    font: '700 17px/1.2 var(--g4-font-display)',
    color: 'var(--g4-text)',
    marginTop: 2,
  },
  closeBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    width: 30,
    height: 30,
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 700,
  },
  previewBox: {
    background: '#07090E',
    borderRadius: 14,
    padding: 10,
    border: '1px solid var(--g4-border)',
    display: 'flex',
    justifyContent: 'center',
  },
  canvasPreview: {
    width: '100%',
    maxWidth: 270,
    height: 'auto',
    aspectRatio: '1080 / 1350',
    borderRadius: 10,
    display: 'block',
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  primaryBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-accent)',
    color: '#FFFFFF',
    borderRadius: 11,
    padding: '13px 16px',
    font: '700 13.5px/1.1 var(--g4-font-ui)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  secRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 8,
  },
  secBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface-2)',
    color: 'var(--g4-text)',
    borderRadius: 10,
    padding: '10px 12px',
    font: '600 12.5px/1.1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    cursor: 'pointer',
  },
};
