/**
 * /tools & /tools/:leagueSlug — Zero-Login Regional Predictors Hub &
 * Interactive Standings / Ladder Predictor (Wave 1).
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  TABLE_PREDICTOR_ORDER,
  TABLE_PREDICTORS,
  getTablePredictor,
  defaultClubOrder,
  moveClubRank,
  spiceShuffleOrder,
  encodeTableQuery,
  decodeTableQuery,
  saveGuestTableOrder,
  loadGuestTableOrder,
  zoneForRank,
} from './tablePredictor.js';
import { COMPETITIONS, BRACKET_COMPETITION_ORDER } from './competitions.js';
import { skinForCompetition } from './sportSkins.js';
import { cardUrl, shareCard } from './share.js';
import { listMyGrups, upsertTablePrediction } from './api.js';
import Logo4a from './components/Logo4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import ClubShield4a from './components/ClubShield4a.jsx';
import StoryTicketModal4a from './components/StoryTicketModal4a.jsx';
import { IconStoryCard } from './components/ArenaBadges4a.jsx';
import { IconChevronLeft, IconShare, IconCheck, IconMoon, IconSun, IconSpark, SportIcon } from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { resolveTheme, toggleTheme } from '../lib/theme4a.js';
import { trackEvent } from '../lib/analytics.js';
import SEO from '../components/SEO.jsx';

export default function Tools4a() {
  const { leagueSlug } = useParams();
  return (
    <AuthProvider>
      {!leagueSlug ? <ToolsHub /> : <TablePredictorScreen slug={leagueSlug} />}
    </AuthProvider>
  );
}

function ToolsHub() {
  const navigate = useNavigate();
  const { lang, toggleLang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const isNight = theme4a === 'dark';
  const handleToggleTheme = () => setTheme4aState(toggleTheme());

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO
        title={tx(
          'Free Sports Standings & Playoff Predictors — Gibol | KAS Studio',
          'Simulator Klasemen & Bagan Playoff Gratis — Gibol | KAS Studio'
        )}
        description={tx(
          'Rank clubs and simulate brackets across BRI Super League, Premier League, Singapore Premier League, and AFL with zero sign-up.',
          'Susun prediksi klasemen & simulasikan bagan BRI Super League, Premier League, Singapore Premier League, dan AFL tanpa daftar.'
        )}
      />

      <header className="g4-mobile-only-header" style={S.header}>
        <div style={S.headerLeft}>
          <button type="button" onClick={() => navigate('/')} aria-label={tx('Back', 'Kembali')} style={S.backBtn}>
            <IconChevronLeft size={20} />
          </button>
          <Logo4a size={12} />
          <h1 style={S.headerTitle}>{tx('Predictor Tools', 'Alat Prediksi')}</h1>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <button type="button" onClick={toggleLang} style={S.ctrlPill}>
            {lang === 'id' ? 'ID' : 'EN'}
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={tx('Toggle dark mode', 'Ganti mode gelap/terang')}
            style={S.iconPill}
          >
            {isNight ? <IconSun size={14} /> : <IconMoon size={14} />}
          </button>
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        <div style={S.heroBox}>
          <div style={S.eyebrow}>{tx('ZERO LOGIN · INSTANT SHARE', 'TANPA DAFTAR · LANGSUNG BAGIKAN')}</div>
          <div style={S.heroHeading}>
            {tx('Simulate standings & brackets in 30 seconds.', 'Susun klasemen & skenario juara dalam 30 detik.')}
          </div>
          <p style={S.heroSub}>
            {tx(
              'Curated for Indonesia, Singapore, Australia, and global tentpoles. Share your card straight into your WhatsApp grup.',
              'Dikurasi untuk Indonesia, Singapura, Australia, dan turnamen dunia. Bagikan kartumu langsung ke grup WhatsApp.'
            )}
          </p>
        </div>

        <div style={S.sectionRule}>
          <span style={S.sectionTitle}>{tx('Standings & Ladder Predictors', 'Prediksi Klasemen & Tangga')}</span>
          <span style={S.sectionMeta}>ID · UK · SG · AU</span>
        </div>

        <div className="g4-bento-4">
          {TABLE_PREDICTOR_ORDER.map((slug) => {
            const p = TABLE_PREDICTORS[slug];
            const saved = loadGuestTableOrder(slug);
            const clubsByCode = Object.fromEntries(p.clubs.map((c) => [c.code, c]));
            const champName = saved?.[0] ? clubsByCode[saved[0]]?.name : null;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => navigate(`/tools/${slug}`)}
                className="g4-interactive-card"
                style={{ ...S.toolCard, borderTop: `3px solid ${p.accent}` }}
              >
                <div style={S.toolCardTop}>
                  <span style={{ ...S.regionPill, background: p.accent }}>
                    {p.region} · {p.season}
                  </span>
                  <span style={S.clubCountMeta}>
                    {tx(`${p.clubs.length} clubs`, `${p.clubs.length} klub`)}
                  </span>
                </div>
                <div style={S.toolTitle}>{p.title[lang] || p.title.id}</div>
                <div style={S.toolDesc}>{p.subtitle[lang] || p.subtitle.id}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  {(saved?.slice(0, 3) || p.clubs.slice(0, 3).map((c) => c.code)).map((cCode) => {
                    const cObj = clubsByCode[cCode];
                    return (
                      <ClubShield4a
                        key={cCode}
                        name={cObj?.name || cCode}
                        code={cCode}
                        accent={cObj?.accent}
                        size={20}
                      />
                    );
                  })}
                </div>
                {champName && (
                  <div style={S.savedDraftTag}>
                    <IconCheck size={12} /> {tx(`Saved #1: ${champName}`, `Tersimpan #1: ${champName}`)}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div style={S.sectionRule}>
          <span style={S.sectionTitle}>{tx('Playoff Bracket Simulators', 'Simulator Bagan Playoff')}</span>
          <span style={S.sectionMeta}>{tx('5 formats', '5 format')}</span>
        </div>

        <div className="g4-bento-4">
          {BRACKET_COMPETITION_ORDER.map((compKey) => {
            const c = COMPETITIONS[compKey];
            if (!c) return null;
            const skin = skinForCompetition(compKey, c);
            return (
              <button
                key={compKey}
                type="button"
                onClick={() => navigate(`/simulasi/${encodeURIComponent(compKey)}`)}
                className="g4-interactive-card"
                style={S.simCardBtn}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  <span style={{ color: skin.accentHex, display: 'inline-flex' }}>
                    <SportIcon sport={skin.key} size={15} />
                  </span>
                  <span>{lang === 'id' ? c.labelI18n.id : c.labelI18n.en}</span>
                </span>
                <span style={{ color: 'var(--g4-accent)', fontWeight: 700 }}>→</span>
              </button>
            );
          })}
        </div>

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="main" lang={lang} />
    </div>
  );
}

function TablePredictorScreen({ slug }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, toggleLang } = useApp();
  const { user } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const isNight = theme4a === 'dark';
  const handleToggleTheme = () => setTheme4aState(toggleTheme());

  const predictor = getTablePredictor(slug);
  const activePredictor = predictor || TABLE_PREDICTORS['super-league'];
  const grupQueryCode = String(searchParams.get('grup') || '').trim();
  const clubsByCode = useMemo(
    () => Object.fromEntries(activePredictor.clubs.map((c) => [c.code, c])),
    [activePredictor],
  );

  const [order, setOrder] = useState(() => {
    const q = searchParams.get('t');
    if (q) return decodeTableQuery(activePredictor, q);
    return loadGuestTableOrder(activePredictor.slug) || defaultClubOrder(activePredictor);
  });
  const [dragIdx, setDragIdx] = useState(null);
  const [shareFeedback, setShareFeedback] = useState(null);
  const [myGrups, setMyGrups] = useState([]);
  const [selectedGrupCode, setSelectedGrupCode] = useState(grupQueryCode);
  const [lockBusy, setLockBusy] = useState(false);
  const [lockedResult, setLockedResult] = useState(null);
  const [lockErr, setLockErr] = useState(null);
  const [storyOpen, setStoryOpen] = useState(false);

  useEffect(() => {
    const q = searchParams.get('t');
    if (q) {
      setOrder(decodeTableQuery(activePredictor, q));
    } else {
      setOrder(loadGuestTableOrder(activePredictor.slug) || defaultClubOrder(activePredictor));
    }
    setLockedResult(null);
    setLockErr(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePredictor.slug]);

  useEffect(() => {
    if (!user) {
      setMyGrups([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const res = await listMyGrups();
      if (cancelled || !res?.ok) return;
      const list = (res.grups || []).filter((g) => g && g.invite_code);
      setMyGrups(list);
      if (grupQueryCode) {
        setSelectedGrupCode(grupQueryCode);
      } else if (list.length > 0) {
        setSelectedGrupCode((prev) => prev || list[0].invite_code);
      }
    })();
    return () => { cancelled = true; };
  }, [user, grupQueryCode]);

  const applyOrder = (nextOrder) => {
    setOrder(nextOrder);
    setLockedResult(null);
    if (typeof window !== 'undefined') window.KAS_BEACON?.trackGameStart?.();
    saveGuestTableOrder(activePredictor.slug, nextOrder);
    const encoded = encodeTableQuery(activePredictor, nextOrder);
    const nextParams = {};
    if (encoded) nextParams.t = encoded;
    if (grupQueryCode) nextParams.grup = grupQueryCode;
    setSearchParams(nextParams, { replace: true });
  };

  const handleLockToGrup = async () => {
    saveGuestTableOrder(activePredictor.slug, order);
    const encoded = encodeTableQuery(activePredictor, order);
    const qs = new URLSearchParams();
    if (encoded) qs.set('t', encoded);
    if (selectedGrupCode) qs.set('grup', selectedGrupCode);
    const nextPath = `/tools/${activePredictor.slug}${qs.toString() ? `?${qs.toString()}` : ''}`;

    if (!user) {
      navigate(`/masuk?next=${encodeURIComponent(nextPath)}`);
      return;
    }
    const targetCode = selectedGrupCode || grupQueryCode;
    if (!targetCode) {
      navigate(`/grup/baru?competition=${encodeURIComponent(activePredictor.linkedCompetition)}`);
      return;
    }
    if (lockBusy) return;
    setLockBusy(true);
    setLockErr(null);
    const res = await upsertTablePrediction({
      league_code: targetCode,
      predictor_slug: activePredictor.slug,
      club_order: order,
    });
    setLockBusy(false);
    if (!res?.ok) {
      setLockErr(String(res?.error || tx('Could not lock table to grup', 'Gagal mengunci klasemen ke grup')));
      return;
    }
    setLockedResult(res);
  };

  const handleMove = (from, to) => {
    applyOrder(moveClubRank(order, from, to));
  };

  const handleShuffle = () => {
    applyOrder(spiceShuffleOrder(activePredictor));
    trackEvent('pickem_table_shuffle', { predictor: activePredictor.slug });
  };

  const handleReset = () => {
    const def = defaultClubOrder(activePredictor);
    setOrder(def);
    saveGuestTableOrder(activePredictor.slug, def);
    setSearchParams({}, { replace: true });
  };

  const champion = clubsByCode[order[0]];
  const runnerUp = clubsByCode[order[1]];
  const topFourNames = order.slice(0, Math.min(4, order.length)).map((c) => clubsByCode[c]?.code || c).join(' · ');
  const bottomClub = clubsByCode[order[order.length - 1]];
  const compTitle = `${activePredictor.title[lang] || activePredictor.title.id} ${activePredictor.season}`;
  const shareParams = {
    context: tx('TABLE PREDICTION', 'PREDIKSI KLASEMEN'),
    champ: champion?.name || compTitle,
    comp: `${compTitle}${runnerUp?.name ? ` · #2 ${runnerUp.name}` : ''}`,
    sub: `Top 4: ${topFourNames}${bottomClub?.name ? ` · ${tx('Bottom', 'Bawah')}: ${bottomClub.name}` : ''}`,
    slug: activePredictor.slug,
  };
  const ogImageUrl = cardUrl('bracket', { ...shareParams, size: 'og' });

  const handleShare = async () => {
    const encoded = encodeTableQuery(activePredictor, order);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.gibol.co';
    const targetUrl = `${origin}/tools/${activePredictor.slug}${encoded ? `?t=${encoded}` : ''}`;
    const via = await shareCard({
      type: 'bracket',
      params: shareParams,
      title: `${compTitle} — Gibol`,
      text: tx(
        `My ${compTitle} prediction: #1 ${champion?.name}, #2 ${runnerUp?.name}! Build yours on Gibol:`,
        `Prediksi klasemen ${compTitle} versiku: #1 ${champion?.name}, #2 ${runnerUp?.name}! Susun versimu di Gibol:`
      ),
      url: targetUrl,
    });
    if (via === 'copy') {
      setShareFeedback(tx('Link copied!', 'Link tersalin!'));
      setTimeout(() => setShareFeedback(null), 2400);
    }
  };

  if (!predictor) {
    return (
      <div className="g4-shell" style={S.shell}>
        <div className="g4-body" style={S.body}>
          <p style={{ textAlign: 'center', padding: 24 }}>
            {tx('Predictor not found.', 'Prediksi tidak ditemukan.')}
          </p>
          <button type="button" onClick={() => navigate('/tools')} style={S.primaryBtn}>
            {tx('See all predictors →', 'Lihat semua alat prediksi →')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="g4-shell g4-web-wide" style={S.shell}>
      <SEO
        title={`${compTitle} — Gibol | KAS Studio`}
        description={activePredictor.subtitle[lang] || activePredictor.subtitle.id}
        image={ogImageUrl}
      />

      <header className="g4-mobile-only-header" style={S.header}>
        <div style={S.headerLeft}>
          <button type="button" onClick={() => navigate('/tools')} aria-label={tx('Back', 'Kembali')} style={S.backBtn}>
            <IconChevronLeft size={20} />
          </button>
          <span style={S.headerTitle}>
            {activePredictor.title[lang] || activePredictor.title.id}
          </span>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <button type="button" onClick={toggleLang} style={S.ctrlPill}>
            {lang === 'id' ? 'ID' : 'EN'}
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={tx('Toggle dark mode', 'Ganti mode gelap/terang')}
            style={S.iconPill}
          >
            {isNight ? <IconSun size={14} /> : <IconMoon size={14} />}
          </button>
          <button type="button" onClick={() => navigate('/tools')} style={S.ctrlPill}>
            {tx('All Tools', 'Semua Alat')}
          </button>
        </div>
      </header>

      <div className="g4-body" style={S.body}>
        <div style={S.switcherStrip}>
          {TABLE_PREDICTOR_ORDER.map((k) => {
            const p = TABLE_PREDICTORS[k];
            const isOn = k === activePredictor.slug;
            return (
              <button
                key={k}
                type="button"
                onClick={() => navigate(`/tools/${k}`)}
                style={{
                  ...S.switchPill,
                  ...(isOn ? { background: p.accent, color: '#fff', borderColor: p.accent } : {}),
                }}
              >
                {p.region} · {p.slug === 'super-league' ? 'Super League' : p.slug === 'premier-league' ? 'Premier League' : p.slug.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div className="g4-predictor-split">
        <div className="g4-pred-summary" style={S.summaryCard}>
          <div style={{ ...S.summaryStrip, background: activePredictor.accent }}>
            <span>
              {activePredictor.season} · {tx('TAP ARROWS OR DRAG TO RANK', 'GESER ATAU TAP PANAH URUTAN')}
            </span>
            <span>{tx('Proximity Scoring', 'Skor Kedekatan')}</span>
          </div>
          <div style={S.summaryBody}>
            <div style={S.summaryGrid}>
              <div>
                <div style={S.kpiLabel}>{tx('#1 CHAMPION', '#1 JUARA')}</div>
                <div style={{ ...S.kpiVal, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  {champion ? <ClubShield4a name={champion.name} code={champion.code} accent={champion.accent} size={22} /> : null}
                  <span>{champion?.name || '—'}</span>
                </div>
              </div>
              <div>
                <div style={S.kpiLabel}>{tx('BOTTOM SPOT', 'POSISI BAWAH')}</div>
                <div style={{ ...S.kpiVal, color: 'var(--g4-scarlet)' }}>{bottomClub?.name || '—'}</div>
              </div>
            </div>
            <div style={S.utilBtns}>
              <button type="button" onClick={handleShuffle} style={S.utilPill}>
                <IconSpark size={13} /> {tx('Spice Shuffle', 'Acak Kejutan')}
              </button>
              <button type="button" onClick={handleReset} style={S.utilPill}>
                {tx('Reset Default', 'Ulangi Awal')}
              </button>
            </div>
          </div>
        </div>

        <div className="g4-pred-list" style={S.tableList} role="list">
          {order.map((code, idx) => {
            const club = clubsByCode[code];
            if (!club) return null;
            const rank = idx + 1;
            const zone = zoneForRank(activePredictor, rank);
            return (
              <div key={code}>
                {zone?.cutlineBefore && (
                  <div style={{ ...S.cutline, color: zone.color, borderColor: zone.color }}>
                    {zone.cutlineBefore[lang] || zone.cutlineBefore.id}
                  </div>
                )}
                <div
                  role="listitem"
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx != null && dragIdx !== idx) handleMove(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  style={{
                    ...S.clubRow,
                    borderLeft: `4px solid ${zone?.color || club.accent || 'var(--g4-border)'}`,
                    opacity: dragIdx === idx ? 0.55 : 1,
                  }}
                >
                  <label style={{ position: 'relative', display: 'inline-flex', cursor: 'pointer' }}>
                    <span
                      style={{
                        ...S.rankBadge,
                        background: rank === 1 ? '#10B981' : zone?.color ? `${zone.color}18` : 'var(--g4-bg)',
                        color: rank === 1 ? '#07090E' : zone?.color || 'var(--g4-text)',
                      }}
                      title={tx('Tap to jump to any rank', 'Ketuk angka buat lompat posisi')}
                    >
                      {rank}
                    </span>
                    <select
                      aria-label={tx(`Set rank for ${club.name}`, `Posisi ${club.name}`)}
                      value={idx}
                      onChange={(e) => handleMove(idx, Number(e.target.value))}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0,
                        cursor: 'pointer',
                        width: '100%',
                        height: '100%',
                      }}
                    >
                      {order.map((_, rIdx) => (
                        <option key={rIdx} value={rIdx}>
                          #{rIdx + 1}
                        </option>
                      ))}
                    </select>
                  </label>

                  <ClubShield4a name={club.name} code={club.code} accent={club.accent} size={24} />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.clubNameRow}>
                      <span style={S.clubName}>{club.name}</span>
                      {zone?.badge && (
                        <span style={{ ...S.zoneTag, color: zone.color, borderColor: zone.color }}>
                          {zone.badge[lang] || zone.badge.id}
                        </span>
                      )}
                    </div>
                    <div style={S.clubMeta}>{club.code} · {club.city}</div>
                  </div>

                  <div style={S.rowCtrls}>
                    {idx > 1 && (
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 0)}
                        aria-label={tx(`Send ${club.name} to #1`, `Naikkan ${club.name} ke #1`)}
                        style={S.topJumpBtn}
                      >
                        #1
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, idx - 1)}
                      aria-label={tx(`Move ${club.name} up`, `Naikkan ${club.name}`)}
                      style={{ ...S.arrowBtn, opacity: idx === 0 ? 0.3 : 1 }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === order.length - 1}
                      onClick={() => handleMove(idx, idx + 1)}
                      aria-label={tx(`Move ${club.name} down`, `Turunkan ${club.name}`)}
                      style={{ ...S.arrowBtn, opacity: idx === order.length - 1 ? 0.3 : 1 }}
                    >
                      ↓
                    </button>
                  </div>
                </div>
                {zone?.cutlineAfter && (
                  <div style={{ ...S.cutline, color: zone.color, borderColor: zone.color }}>
                    {zone.cutlineAfter[lang] || zone.cutlineAfter.id}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="g4-pred-actions" style={S.shareCardBox}>
          <div style={S.eyebrow}>
            {tx('SEASON TABLE CONTEST · GRUP', 'ADU KLASEMEN TEBAKAN · GRUP')}
          </div>
          {user && (myGrups.length > 0 || grupQueryCode) && (
            <select
              value={selectedGrupCode}
              onChange={(e) => {
                setSelectedGrupCode(e.target.value);
                setLockedResult(null);
              }}
              aria-label={tx('Select grup', 'Pilih grup')}
              style={{
                font: '700 13px/1.2 var(--g4-font-ui)',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1.5px solid var(--g4-text)',
                background: 'var(--g4-bg)',
                color: 'var(--g4-text)',
              }}
            >
              {grupQueryCode && !myGrups.some((g) => g.invite_code === grupQueryCode) && (
                <option value={grupQueryCode}>Grup · {grupQueryCode}</option>
              )}
              {myGrups.map((g) => (
                <option key={g.id || g.invite_code} value={g.invite_code}>
                  {g.name} ({g.invite_code})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={lockBusy}
            onClick={handleLockToGrup}
            style={{ ...S.grupLaunchBtn, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <IconCheck size={15} />
            <span>
              {lockBusy
                ? tx('Locking to Grup…', 'Mengunci ke Grup…')
                : tx('Lock to Grup', 'Kunci ke Grup')}
            </span>
          </button>
          {lockErr && (
            <div style={{ font: '600 12px/1.35 var(--g4-font-ui)', color: 'var(--g4-scarlet)' }}>
              {lockErr}
            </div>
          )}
          {lockedResult?.league?.invite_code && (
            <div style={S.savedDraftTag}>
              ✓ {tx(
                `Locked to ${lockedResult.league.name} (#1 ${champion?.code} · ${lockedResult.score?.total ?? 0} pts)`,
                `Terkunci ke grup ${lockedResult.league.name} (#1 ${champion?.code} · ${lockedResult.score?.total ?? 0} poin)`
              )}{' '}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/grup/${encodeURIComponent(lockedResult.league.invite_code)}?tab=table&predictor=${encodeURIComponent(activePredictor.slug)}`
                  )
                }
                style={{
                  appearance: 'none',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--g4-win)',
                  font: '800 11px/1.2 var(--g4-font-ui)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  padding: '0 4px',
                }}
              >
                {tx('Open Klasemen Tebakan →', 'Lihat Klasemen Tebakan →')}
              </button>
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            <button type="button" onClick={handleShare} style={S.primaryBtn}>
              <IconShare size={15} />
              <span>{shareFeedback || tx('Share 1:1 Card', 'Kartu WA 1:1')}</span>
            </button>
            <button type="button" onClick={() => setStoryOpen(true)} style={S.primaryBtn}>
              <IconStoryCard size={15} />
              <span>{tx('Story 1080×1350', 'Tiket Story')}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(`/grup/baru?competition=${encodeURIComponent(activePredictor.linkedCompetition)}`)
            }
            style={{ ...S.ctrlPill, width: '100%', padding: '10px 14px', textAlign: 'center' }}
          >
            {tx('Create New WhatsApp Grup →', 'Buat Grup WhatsApp Baru →')}
          </button>
        </div>
        </div>

        <StoryTicketModal4a
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          eyebrow={tx('SEASON STANDINGS PREDICTION', 'PREDIKSI KLASEMEN MUSIM')}
          competitionLabel={compTitle}
          headline={champion?.name || compTitle}
          subheadline={tx(
            `Top 4: ${topFourNames} · Bottom: ${bottomClub?.name || '—'}`,
            `4 Besar: ${topFourNames} · Bawah: ${bottomClub?.name || '—'}`,
          )}
          accentHex={activePredictor.accent}
          heroTeam={champion?.name || ''}
          rows={order.slice(0, 6).map((cCode, rIdx) => {
            const cObj = clubsByCode[cCode];
            const z = zoneForRank(activePredictor, rIdx + 1);
            return {
              rank: `#${rIdx + 1}`,
              label: cObj?.name || cCode,
              meta: z?.badge ? (z.badge[lang] || z.badge.id) : cCode,
              highlight: rIdx === 0,
            };
          })}
          inviteCode={selectedGrupCode || grupQueryCode || ''}
          shareUrl={`https://www.gibol.co/tools/${activePredictor.slug}?t=${encodeURIComponent(encodeTableQuery(activePredictor, order))}`}
          shareText={tx(
            `My ${compTitle} table prediction: #1 ${champion?.name}!`,
            `Prediksi klasemen ${compTitle} versiku: #1 ${champion?.name}!`,
          )}
          lang={lang}
        />

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="main" lang={lang} />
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
    justifyContent: 'space-between',
    gap: 8,
    padding: '14px 0 10px',
    borderBottom: 'var(--g4-rule-strong) solid var(--g4-text)',
    margin: '0 var(--g4-gutter)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 },
  backBtn: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: 2,
    cursor: 'pointer',
    display: 'flex',
  },
  headerTitle: {
    font: '800 16px/1.15 var(--g4-font-display)',
    letterSpacing: '-0.3px',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  ctrlPill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '5px 10px',
    font: '700 11px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  iconPill: {
    appearance: 'none',
    border: '1.5px solid var(--g4-text)',
    background: 'transparent',
    color: 'var(--g4-text)',
    borderRadius: '50%',
    width: 28,
    height: 28,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer',
  },
  body: {
    padding: '12px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  heroBox: {
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-hero)',
    padding: '15px 16px',
  },
  eyebrow: {
    font: '800 10px/1 var(--g4-font-ui)',
    letterSpacing: '0.6px',
    color: 'var(--g4-scarlet)',
    marginBottom: 6,
  },
  heroHeading: {
    font: '800 21px/1.1 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
  },
  heroSub: {
    font: '500 12px/1.45 var(--g4-font-ui)',
    opacity: 0.84,
    margin: '6px 0 0',
  },
  sectionRule: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderBottom: '1px solid var(--g4-text)',
    paddingBottom: 4,
    marginTop: 4,
  },
  sectionTitle: { font: '800 15px/1.1 var(--g4-font-display)' },
  sectionMeta: { font: '700 10px/1 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  cardGrid: { display: 'flex', flexDirection: 'column', gap: 9 },
  toolCard: {
    appearance: 'none',
    textAlign: 'left',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '15px 16px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  toolCardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  regionPill: {
    color: '#fff',
    font: '600 10px/1 var(--g4-font-mono)',
    padding: '4px 8px',
    borderRadius: 6,
    letterSpacing: '0.05em',
  },
  clubCountMeta: { font: '600 10.5px/1 var(--g4-font-mono)', color: 'var(--g4-muted)' },
  toolTitle: { font: '700 16.5px/1.2 var(--g4-font-display)', marginTop: 2 },
  toolDesc: { font: '400 12.5px/1.45 var(--g4-font-ui)', color: 'var(--g4-text-muted)' },
  savedDraftTag: {
    marginTop: 4,
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    background: 'var(--g4-win-bg)',
    color: 'var(--g4-win)',
    font: '600 11px/1.2 var(--g4-font-ui)',
    padding: '4px 8px',
    borderRadius: 6,
  },
  simPills: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  simCardBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 'var(--g4-radius-card-sm)',
    padding: '12px 14px',
    font: '600 13px/1.25 var(--g4-font-ui)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer',
  },
  switcherStrip: { display: 'flex', gap: 7, overflowX: 'auto', scrollbarWidth: 'none' },
  switchPill: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-surface)',
    color: 'var(--g4-text)',
    borderRadius: 9,
    padding: '8px 13px',
    font: '600 12px/1.1 var(--g4-font-ui)',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  summaryCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    overflow: 'hidden',
  },
  summaryStrip: {
    display: 'flex',
    justifyContent: 'space-between',
    color: '#fff',
    padding: '8px 14px',
    font: '600 10px/1.2 var(--g4-font-mono)',
    letterSpacing: '0.05em',
  },
  summaryBody: { padding: '14px', display: 'flex', flexDirection: 'column', gap: 12 },
  summaryGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  kpiLabel: { font: '600 10px/1 var(--g4-font-mono)', letterSpacing: '0.06em', color: 'var(--g4-muted)' },
  kpiVal: { font: '700 15px/1.2 var(--g4-font-display)', marginTop: 4 },
  utilBtns: { display: 'flex', gap: 8 },
  utilPill: {
    appearance: 'none',
    flex: 1,
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 8,
    padding: '8px 10px',
    font: '600 11.5px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    cursor: 'pointer',
  },
  tableList: { display: 'flex', flexDirection: 'column', gap: 5 },
  clubRow: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 10,
    padding: '8px 10px',
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    cursor: 'grab',
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    font: '800 12px/1 var(--g4-font-display)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  clubNameRow: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  clubName: { font: '700 13px/1.2 var(--g4-font-ui)' },
  zoneTag: {
    font: '800 8px/1 var(--g4-font-ui)',
    border: '1px solid currentColor',
    borderRadius: 999,
    padding: '2px 5px',
    letterSpacing: '0.3px',
  },
  clubMeta: { font: '500 10px/1.2 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 },
  rowCtrls: { display: 'inline-flex', alignItems: 'center', gap: 4, flex: 'none' },
  topJumpBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text-muted)',
    borderRadius: 6,
    padding: '5px 6px',
    font: '800 10px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
  arrowBtn: {
    appearance: 'none',
    border: '1px solid var(--g4-border-strong)',
    background: 'var(--g4-bg)',
    color: 'var(--g4-text)',
    borderRadius: 7,
    width: 28,
    height: 28,
    font: '700 13px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  cutline: {
    font: '600 9.5px/1 var(--g4-font-mono)',
    letterSpacing: '0.07em',
    textAlign: 'center',
    borderBottom: '1px dashed currentColor',
    padding: '6px 0 4px',
    margin: '2px 0 4px',
  },
  shareCardBox: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border-strong)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '14px 16px',
    boxShadow: 'var(--g4-shadow-card)',
    display: 'flex',
    flexDirection: 'column',
    gap: 9,
  },
  primaryBtn: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'var(--g4-scarlet)',
    color: '#fff',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 14px',
    font: '700 13px/1 var(--g4-font-ui)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    cursor: 'pointer',
  },
  grupLaunchBtn: {
    appearance: 'none',
    border: 'none',
    width: '100%',
    background: 'var(--g4-ink-block)',
    color: 'var(--g4-paper)',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '12px 14px',
    font: '700 13px/1 var(--g4-font-ui)',
    cursor: 'pointer',
  },
};
