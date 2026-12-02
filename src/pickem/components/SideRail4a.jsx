/**
 * SideRail4a — the desktop right rail (>=1200px only).
 *
 * Balances the 3-column desktop arena with:
 *   1. Your WhatsApp Grup standing (or 1-click grup starter)
 *   2. Instant Regional Standings Predictors (Super League, EPL, SPL, AFL)
 *   3. Clear all-ages scoring & 100%-free trust summary
 *
 * Hidden below 1200px via CSS so mobile pays zero layout cost.
 */

import { useNavigate } from 'react-router-dom';
import { IconChevronRight } from './icons4a.jsx';

export default function SideRail4a({ grups = [], lang = 'en', extra = null }) {
  const navigate = useNavigate();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const primary = grups[0] || null;

  return (
    <aside className="g4-siderail" aria-label={tx('Sidebar', 'Panel samping')}>
      {primary ? (
        <section style={S.card}>
          <div style={S.label}>{tx('YOUR GRUP', 'GRUP KAMU')}</div>
          <button type="button" onClick={() => navigate(`/grup/${primary.invite_code}`)} style={S.grupBtn}>
            <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <span style={S.grupName}>{primary.name}</span>
              <span style={S.grupMeta}>
                {primary.my_rank ? tx(`Rank #${primary.my_rank}`, `Peringkat #${primary.my_rank}`) : tx('View standings', 'Lihat klasemen')}
                {primary.member_count ? tx(` · ${primary.member_count} players`, ` · ${primary.member_count} anggota`) : ''}
              </span>
            </span>
            <IconChevronRight size={16} />
          </button>
        </section>
      ) : (
        <section style={S.card}>
          <div style={S.label}>{tx('WHATSAPP GRUP', 'GRUP WHATSAPP')}</div>
          <p style={S.emptyMeta}>
            {tx(
              'Play solo anytime, or invite up to 10 friends into a private WhatsApp grup for free.',
              'Main sendiri bebas kapan saja, atau ajak s/d 10 teman di grup WhatsApp secara gratis.'
            )}
          </p>
          <button type="button" onClick={() => navigate('/grup/baru')} style={S.ghostBtn}>
            {tx('Create free grup →', 'Buat grup gratis →')}
          </button>
        </section>
      )}

      <section style={S.card}>
        <div style={S.label}>{tx('STANDINGS PREDICTORS', 'PREDIKSI KLASEMEN')}</div>
        {[
          { label: 'BRI Super League', meta: tx('Indonesia · 18 clubs', 'Indonesia · 18 klub'), to: '/tools/super-league' },
          { label: 'Premier League', meta: tx('England · 20 clubs', 'Inggris · 20 klub'), to: '/tools/premier-league' },
          { label: 'Singapore SPL', meta: tx('Singapore · 9 clubs', 'Singapura · 9 klub'), to: '/tools/spl' },
          { label: 'AFL Premiership', meta: tx('Australia · 18 clubs', 'Australia · 18 klub'), to: '/tools/afl' },
        ].map((l, idx) => (
          <button
            key={l.to}
            type="button"
            onClick={() => navigate(l.to)}
            style={{
              ...S.linkBtn,
              borderTop: idx === 0 ? 'none' : '1px solid var(--g4-border-soft)',
            }}
          >
            <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <span style={S.linkLabel}>{l.label}</span>
              <span style={S.linkMeta}>{l.meta}</span>
            </span>
            <IconChevronRight size={15} />
          </button>
        ))}
      </section>

      <section style={S.trustCard}>
        <div style={S.label}>{tx('HOW POINTS WORK', 'RINGKASAN POIN')}</div>
        <div style={S.ruleItem}>
          <span>{tx('Exact Score (Tebak Skor)', 'Tebak Skor Tepat')}</span>
          <strong>+5</strong>
        </div>
        <div style={S.ruleItem}>
          <span>{tx('Correct Winner', 'Pemenang Tepat')}</span>
          <strong>+2 / +3</strong>
        </div>
        <div style={S.ruleItem}>
          <span>{tx('Star Pick (Jagoan ★)', 'Pilihan Jagoan ★')}</span>
          <strong>×2</strong>
        </div>
        <div style={S.ruleItem}>
          <span>{tx('Underdog (<25% crowd)', 'Kejutan (<25% pemain)')}</span>
          <strong>×1.5</strong>
        </div>
        <button type="button" onClick={() => navigate('/aturan')} style={S.rulesBtn}>
          {tx('Full scoring guide →', 'Panduan poin lengkap →')}
        </button>
      </section>

      {extra}
    </aside>
  );
}

const S = {
  card: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    marginBottom: 14,
  },
  trustCard: {
    background: 'var(--g4-surface)',
    border: '1.5px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    marginBottom: 14,
  },
  label: {
    font: '800 10px/1 var(--g4-font-ui)',
    letterSpacing: '0.6px',
    color: 'var(--g4-text-muted)',
    marginBottom: 10,
  },
  grupBtn: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '10px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  grupName: { display: 'block', font: '700 13px/1.2 var(--g4-font-ui)' },
  grupMeta: { display: 'block', font: '500 10px/1.3 var(--g4-font-ui)', opacity: 0.78, marginTop: 2 },
  emptyMeta: { font: '500 12px/1.45 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: '0 0 10px' },
  ghostBtn: {
    appearance: 'none',
    width: '100%',
    background: 'transparent',
    border: '1.5px solid var(--g4-text)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-cta)',
    padding: '9px 12px',
    font: '700 12px/1.2 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  linkBtn: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: '8px 0',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  linkLabel: { display: 'block', font: '700 13px/1.2 var(--g4-font-ui)' },
  linkMeta: { display: 'block', font: '500 10px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 },
  ruleItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    font: '500 11px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-text)',
    padding: '4px 0',
    borderBottom: '1px dashed var(--g4-border-soft)',
  },
  rulesBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-accent)',
    font: '700 11px/1.2 var(--g4-font-ui)',
    padding: '8px 0 0',
    cursor: 'pointer',
  },
};
