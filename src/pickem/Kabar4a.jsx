/**
 * /kabar — Floodlight Arena Editorial Digest (Wave R5 · v3.0.0).
 *
 * Responsive 2-column digest card grid (`>=768px`) with sport/competition
 * filter pills and full KAS Studio footer integration.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import { IconChevronRight } from './components/icons4a.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

const TYPE_LABEL = {
  preview: 'Preview',
  recap: 'Recap',
  standings: 'Klasemen',
  team: 'Profil',
  h2h: 'H2H',
};

export default function Kabar4a() {
  const navigate = useNavigate();
  const { lang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const [rows, setRows] = useState(null);
  const [sportFilter, setSportFilter] = useState('all');

  useEffect(() => {
    let cancelled = false;
    fetch('/content/index.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.articles || [];
        setRows(list);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allPublished = useMemo(
    () =>
      (rows || [])
        .filter((r) => r.published_at && r.approved === true && r.path)
        .sort((a, b) => String(b.published_at).localeCompare(String(a.published_at))),
    [rows],
  );

  const filterTags = useMemo(() => {
    const tags = new Set();
    for (const r of allPublished) {
      if (r.league) tags.add(String(r.league).toUpperCase());
      else if (r.sport) tags.add(String(r.sport).toUpperCase());
    }
    return [...tags].slice(0, 8);
  }, [allPublished]);

  const items = useMemo(
    () =>
      allPublished
        .filter((r) => {
          if (sportFilter === 'all') return true;
          const tag = String(r.league || r.sport || '').toUpperCase();
          return tag === sportFilter;
        })
        .slice(0, 40),
    [allPublished, sportFilter],
  );

  const latest = allPublished[0]?.published_at ? new Date(allPublished[0].published_at) : null;

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO
        title={tx('Kabar Editorial Digest | Gibol · KAS Studio', 'Kabar & Analisis Laga | Gibol · KAS Studio')}
        description={tx(
          'Match previews, recaps, and standings explainers across Gibol competitions.',
          'Preview pertandingan, rekap hasil, dan ulasan klasemen lintas olahraga di Gibol.',
        )}
      />
      <header style={S.header}>
        <span className="g4-mobile-only" style={{ display: 'inline-flex' }}>
          <Logo4a size={12} />
        </span>
        <div>
          <div style={S.eyebrow}>{tx('EDITORIAL DIGEST', 'REDAKSI ARENA')}</div>
          <h1 style={S.title}>Kabar</h1>
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        <p style={S.muted}>
          {latest
            ? tx(
                `Digest · last published ${latest.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`,
                `Digest · terakhir terbit ${latest.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}.`,
              )
            : tx(
                'Digest · the newsroom is paused; the archive below stays readable.',
                'Digest · redaksi sedang jeda; arsip di bawah tetap bisa dibaca.',
              )}
        </p>

        {filterTags.length > 1 && (
          <div style={S.filterRow}>
            <button
              type="button"
              onClick={() => setSportFilter('all')}
              style={{ ...S.pill, ...(sportFilter === 'all' ? S.pillOn : null) }}
            >
              {tx('All Sports', 'Semua')}
            </button>
            {filterTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSportFilter(tag)}
                style={{ ...S.pill, ...(sportFilter === tag ? S.pillOn : null) }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {rows == null && <p style={S.muted}>{tx('Loading…', 'Memuat…')}</p>}
        {rows != null && items.length === 0 && (
          <p style={S.muted}>{tx('Nothing published yet.', 'Belum ada yang terbit.')}</p>
        )}

        {items.length > 0 && (
          <div className="g4-kabar-grid">
            {items.map((r) => (
              <button
                key={r.path}
                type="button"
                onClick={() => navigate(r.path)}
                className="g4-interactive-card"
                style={S.card}
              >
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <span style={S.kicker}>
                    {TYPE_LABEL[r.type] || r.type}
                    {r.league ? ` · ${r.league}` : ''}
                  </span>
                  <span style={S.name}>{r.title}</span>
                  {r.description && <span style={S.meta}>{r.description}</span>}
                </span>
                <IconChevronRight size={18} style={{ color: 'var(--g4-accent)' }} />
              </button>
            ))}
          </div>
        )}

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="kabar" lang={lang} />
    </div>
  );
}

const S = {
  shell: {
    minHeight: '100dvh',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    fontFamily: 'var(--g4-font-ui)',
    maxWidth: 480,
    margin: '0 auto',
    paddingBottom: 96,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '18px 0 10px',
    borderBottom: '1px solid var(--g4-border)',
    margin: '0 var(--g4-gutter)',
  },
  eyebrow: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-accent)',
    marginBottom: 4,
  },
  title: {
    font: '800 22px/1.1 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
  },
  body: {
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  muted: {
    font: '500 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
  },
  filterRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text-muted)',
    borderRadius: 999,
    padding: '6px 11px',
    font: '700 11px/1 var(--g4-font-mono)',
    cursor: 'pointer',
  },
  pillOn: {
    background: 'var(--g4-accent)',
    borderColor: 'var(--g4-accent)',
    color: '#FFFFFF',
  },
  card: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    borderTop: '3px solid var(--g4-accent)',
    width: '100%',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  kicker: {
    display: 'block',
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'var(--g4-accent)',
    marginBottom: 5,
  },
  name: {
    display: 'block',
    font: '700 15px/1.28 var(--g4-font-display)',
  },
  meta: {
    display: 'block',
    font: '400 12.5px/1.45 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    marginTop: 5,
  },
};
