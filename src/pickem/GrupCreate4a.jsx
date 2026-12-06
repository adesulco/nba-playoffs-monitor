/**
 * /grup/baru — create a grup in the 4a grammar (doc 17 S2 + Wave 1 Forgiving Bracket Mode).
 *
 * Decisions on one screen:
 *   1. Grup name
 *   2. Competition (Playoff / Run-in tentpoles)
 *   3. Match scoring template (Santai / Standar / Sultan)
 *   4. Bracket knockout rule when competition has a bracket:
 *      - `forgiving_round` (Default — Playoff Pick'Ems style: team wins that round = points, even via another bracket path)
 *      - `strict_slot` (Classic: team must win in the exact bracket slot)
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createGrup } from './api.js';
import { COMPETITIONS, PLAYOFF_COMPETITION_ORDER, defaultPlayoffCompetitionKey } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import { IconChevronLeft, SportIcon, IconStar, IconCheck } from './components/icons4a.jsx';
import { IconBoltUnderdog, IconCapTopi } from './components/ArenaBadges4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

const TEMPLATES = [
  { key: 'santai',  name: 'Santai',  en: 'Ladder only. Every pick counts the same.',                  id: 'Tangga poin saja. Semua pick setara.' },
  { key: 'standar', name: 'Standar', en: 'Ladder + jagoan ★ ×2 + underdog ×1.5.',                       id: 'Tangga poin + jagoan ★ ×2 + underdog ×1,5.' },
  { key: 'sultan',  name: 'Sultan',  en: 'Standar + jagoan miss costs a point + streak bonus +3.',      id: 'Standar + jagoan meleset kena −1 + bonus streak +3.' },
];

const BRACKET_MODES = [
  {
    key: 'forgiving_round',
    name: { en: 'Forgiving Round (Recommended)', id: 'Fleksibel per Babak (Disarankan)' },
    desc: {
      en: 'Points count whenever your picked team wins that round, even if they took a different bracket path.',
      id: 'Poin tetap dihitung asal tim pilihanmu menang di babak tersebut, walau pindah jalur bagan.',
    },
  },
  {
    key: 'strict_slot',
    name: { en: 'Strict Bracket Slot', id: 'Slot Bagan Ketat' },
    desc: {
      en: 'Classic tree rule: teams must win in the exact bracket slot you placed them.',
      id: 'Aturan klasik: tim harus menang persis di kotak bagan tempat kamu menaruhnya.',
    },
  },
];

export default function GrupCreate4a() {
  return (
    <AuthProvider>
      <GrupCreateInner />
    </AuthProvider>
  );
}

function GrupCreateInner() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { lang } = useApp();
  const { user, loading: authLoading } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);

  const choices = useMemo(() => {
    const t = Date.now();
    return PLAYOFF_COMPETITION_ORDER
      .map((k) => COMPETITIONS[k])
      .filter((c) => c && new Date(c.closeAt).getTime() > t);
  }, []);

  const fromSimulasi = params.get('from') === 'simulasi';
  const [name, setName] = useState('');
  const [competition, setCompetition] = useState(() => {
    const qp = params.get('competition');
    return qp && COMPETITIONS[qp] ? qp : defaultPlayoffCompetitionKey();
  });
  const [template, setTemplate] = useState('standar');
  const [bracketMode, setBracketMode] = useState('forgiving_round');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const selectedComp = COMPETITIONS[competition];
  const selectedSkin = useMemo(
    () => skinForCompetition(competition, selectedComp),
    [competition, selectedComp],
  );
  const selectedTemplate = TEMPLATES.find((t) => t.key === template) || TEMPLATES[1];
  const selectedBracketObj = BRACKET_MODES.find((m) => m.key === bracketMode) || BRACKET_MODES[0];

  useEffect(() => {
    if (!authLoading && !user) {
      const dest = window.location.pathname + window.location.search;
      navigate('/masuk?next=' + encodeURIComponent(dest), { replace: true });
    }
  }, [user, authLoading, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2 || n.length > 60) { setError(tx('Name must be 2–60 characters.', 'Nama grup 2–60 karakter.')); return; }
    setSubmitting(true);
    setError(null);
    const comp = COMPETITIONS[competition];
    const res = await createGrup({
      name: n,
      visibility: 'private',
      competition,
      enabled_modes: { match: true, jagoan: template !== 'santai', upset: template !== 'santai', bracket: !!comp?.hasBracket, survivor: false },
      scoring_config: {
        template,
        ...(comp?.hasBracket ? { bracket_scoring_mode: bracketMode } : {}),
      },
    });
    setSubmitting(false);
    if (!res?.ok) { setError(String(res?.error || tx('Could not create the grup', 'Gagal bikin grup'))); return; }
    navigate(`/grup/${res.invite_code || res.inviteCode}?welcome=1`, { replace: true });
  };

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO title="Bikin grup — Pick'em | gibol.co" description="Bikin grup Pick'em kamu." noindex />
      <header style={S.header}>
        <button type="button" onClick={() => navigate('/grup')} aria-label={tx('Back', 'Kembali')} style={S.back}>
          <IconChevronLeft size={20} />
        </button>
        <h1 style={S.title}>{tx('Create WhatsApp Grup', 'Buat Grup Baru')}</h1>
      </header>

      <div className="g4-body" style={S.body}>
        <div className="g4-split-2col">
          {/* Left Column: Configuration Form */}
          <form style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={submit}>
            {fromSimulasi && (
              <div style={{ background: 'var(--g4-win-bg)', color: 'var(--g4-win)', padding: '10px 12px', borderRadius: 'var(--g4-radius-card-sm)', font: '700 12px/1.35 var(--g4-font-ui)' }}>
                {tx(
                  'Your simulated bracket is saved on this device and ready to lock inside your new grup.',
                  'Bagan simulasimu sudah tersimpan di perangkat ini dan siap dikunci di grup barumu.'
                )}
              </div>
            )}
            <label style={S.label}>
              {tx('Grup name', 'Nama grup')}
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tx('e.g. Tongkrongan Kantor', 'mis. Tongkrongan Kantor')}
                maxLength={60}
                style={S.input}
                autoFocus
              />
            </label>

            <div style={S.label}>{tx('Competition', 'Kompetisi')}</div>
            <div style={S.pills}>
              {choices.map((c) => {
                const cSkin = skinForCompetition(c.key, c);
                const active = competition === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCompetition(c.key)}
                    style={{ ...S.pill, ...(active ? S.pillOn : {}) }}
                  >
                    <span style={{ color: active ? 'var(--g4-accent)' : cSkin.accentHex, display: 'inline-flex', marginRight: 5 }}>
                      <SportIcon sport={cSkin.key} size={13} />
                    </span>
                    {lang === 'id' ? c.labelI18n.id : c.labelI18n.en} · {c.season}
                  </button>
                );
              })}
            </div>

            <div style={S.label}>{tx('Match scoring template', 'Template poin laga')}</div>
            <div style={S.templates}>
              {TEMPLATES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTemplate(t.key)}
                  style={{ ...S.template, ...(template === t.key ? S.templateOn : {}) }}
                >
                  <span style={S.templateName}>{t.name}</span>
                  <span style={S.templateDesc}>{lang === 'id' ? t.id : t.en}</span>
                </button>
              ))}
            </div>

            {selectedComp?.hasBracket && (
              <>
                <div style={S.label}>{tx('Playoff bracket scoring', 'Aturan poin bagan Playoff')}</div>
                <div style={S.templates}>
                  {BRACKET_MODES.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setBracketMode(m.key)}
                      style={{ ...S.template, ...(bracketMode === m.key ? S.templateOn : {}) }}
                    >
                      <span style={S.templateName}>{m.name[lang] || m.name.id}</span>
                      <span style={S.templateDesc}>{m.desc[lang] || m.desc.id}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <p style={S.hint}>
              {tx('Exact score 5 · result + margin 3 · result 2 · nyaris 1. Frozen after the first lock.',
                  'Skor tepat 5 · hasil + selisih 3 · hasil 2 · nyaris 1. Terkunci setelah lock pertama.')}
            </p>

            {error && <p style={S.error}>{error}</p>}
            <button type="submit" disabled={submitting || name.trim().length < 2} style={{ ...S.cta, opacity: submitting || name.trim().length < 2 ? 0.5 : 1 }}>
              {submitting ? tx('Creating…', 'Membuat…') : tx('Create grup →', 'Bikin grup →')}
            </button>
          </form>

          {/* Right Column: Live Grup Clubhouse & Scoring Rules Preview */}
          <aside style={S.previewCard} aria-label={tx('Grup rule preview', 'Pratinjau aturan grup')}>
            <div style={{ ...S.previewTop, borderTop: `3px solid ${selectedSkin.accentHex}` }}>
              <span style={{ ...S.previewEyebrow, color: selectedSkin.accentHex }}>
                <SportIcon sport={selectedSkin.key} size={13} />
                <span>{tx('LIVE GRUP PREVIEW', 'PRATINJAU GRUP KAMU')}</span>
              </span>
              <div style={S.previewTitle}>{name.trim() || tx('Tongkrongan Kantor', 'Tongkrongan Kantor')}</div>
              <div style={S.previewSub}>
                {(lang === 'id' ? selectedComp?.labelLongI18n?.id : selectedComp?.labelLongI18n?.en) || competition}
              </div>
            </div>

            <div style={S.previewRows}>
              <div style={S.previewRow}>
                <IconCheck size={14} style={{ color: 'var(--g4-win)' }} />
                <span>
                  <strong>{tx('Score Ladder:', 'Tangga Poin:')}</strong> 5 / 3 / 2 / 1 (nyaris)
                </span>
              </div>
              {template !== 'santai' && (
                <div style={S.previewRow}>
                  <IconStar size={14} filled style={{ color: 'var(--g4-accent)' }} />
                  <span>
                    <strong>Jagoan ×2</strong> &amp; <IconBoltUnderdog size={12} style={{ color: 'var(--g4-gold)' }} /> <strong>Underdog ×1.5</strong> ({selectedTemplate.name})
                  </span>
                </div>
              )}
              {selectedComp?.hasBracket && (
                <div style={S.previewRow}>
                  <IconCheck size={14} style={{ color: 'var(--g4-win)' }} />
                  <span>
                    <strong>{tx('Bracket Mode:', 'Mode Bagan:')}</strong> {selectedBracketObj.name[lang] || selectedBracketObj.name.id}
                  </span>
                </div>
              )}
              <div style={S.previewRow}>
                <IconCapTopi size={14} style={{ color: 'var(--g4-gold)' }} />
                <span>
                  {tx(
                    'Weekly Topi Pekan cap, Post-Lock Pick Matrix, & free up to 10 friends.',
                    'Topi Pekan otomatis, Matriks Skor anti-intip, & gratis s/d 10 anggota.',
                  )}
                </span>
              </div>
            </div>
          </aside>
        </div>

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="grup" lang={lang} />
    </div>
  );
}

const S = {
  shell: { minHeight: '100dvh', background: 'var(--g4-bg)', color: 'var(--g4-text)', fontFamily: 'var(--g4-font-ui)', maxWidth: 480, margin: '0 auto', paddingBottom: 96, boxSizing: 'border-box' },
  header: { display: 'flex', alignItems: 'center', gap: 8, padding: '18px 0 12px', borderBottom: '1px solid var(--g4-border)', margin: '0 var(--g4-gutter)' },
  back: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)', padding: 4, cursor: 'pointer', display: 'flex' },
  title: { font: '700 22px/1.12 var(--g4-font-display)', letterSpacing: 'var(--g4-track-display)', margin: 0 },
  body: { padding: '14px var(--g4-gutter) 0', display: 'flex', flexDirection: 'column', gap: 12 },
  label: { font: '700 10px/1 var(--g4-font-mono)', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--g4-text-muted)', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 },
  input: { font: '600 16px/1.2 var(--g4-font-ui)', padding: '12px 14px', borderRadius: 'var(--g4-radius-card)', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-surface)', color: 'var(--g4-text)', boxShadow: 'var(--g4-shadow-card)', textTransform: 'none', letterSpacing: 0 },
  pills: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  pill: { appearance: 'none', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-surface)', color: 'var(--g4-text)', font: '600 12px/1 var(--g4-font-ui)', padding: '9px 13px', borderRadius: 'var(--g4-radius-pill)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' },
  pillOn: { background: 'var(--g4-ink-block)', color: 'var(--g4-on-ink)', borderColor: 'var(--g4-ink-block-border)' },
  previewCard: {
    background: 'var(--g4-obsidian-card)',
    border: '1px solid var(--g4-obsidian-line)',
    color: 'var(--g4-obsidian-ink)',
    borderRadius: 'var(--g4-radius-card)',
    overflow: 'hidden',
    boxShadow: 'var(--g4-shadow-card)',
  },
  previewTop: {
    padding: '16px 18px 14px',
    borderBottom: '1px solid var(--g4-obsidian-line)',
  },
  previewEyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
  },
  previewTitle: {
    font: '800 22px/1.15 var(--g4-font-display)',
    marginTop: 8,
  },
  previewSub: {
    font: '500 12.5px/1.4 var(--g4-font-ui)',
    color: 'var(--g4-obsidian-muted)',
    marginTop: 4,
  },
  previewRows: {
    padding: '14px 18px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  previewRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    font: '500 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-obsidian-ink)',
  },
  templates: { display: 'flex', flexDirection: 'column', gap: 8 },
  template: { appearance: 'none', textAlign: 'left', border: '1px solid var(--g4-border)', background: 'var(--g4-surface)', color: 'var(--g4-text)', boxShadow: 'var(--g4-shadow-card)', padding: '14px 16px', borderRadius: 'var(--g4-radius-card)', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 },
  templateOn: { borderColor: 'var(--g4-scarlet)', boxShadow: 'inset 0 0 0 1px var(--g4-scarlet)' },
  templateName: { font: '700 15px/1.15 var(--g4-font-display)' },
  templateDesc: { font: '500 12px/1.4 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  hint: { font: '500 11px/1.45 var(--g4-font-ui)', color: 'var(--g4-text-muted)', margin: 0 },
  error: { font: '600 12px/1.3 var(--g4-font-ui)', color: 'var(--g4-scarlet)', margin: 0 },
  cta: { appearance: 'none', border: 'none', background: 'var(--g4-scarlet)', color: '#fff', font: '700 14px/1.2 var(--g4-font-ui)', padding: '15px 18px', borderRadius: 'var(--g4-radius-cta)', cursor: 'pointer', marginTop: 6 },
};
