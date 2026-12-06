/**
 * /profil — your profile in the 4a grammar (doc 17 S2 + Wave 0 Regional Settings).
 * Stats for the current competition, nickname (through update-profile), badges,
 * regional timezone (`WIB`/`WITA`/`WIT` · `SGT` · `AEST`/`AEDT`), regional
 * currency (`IDR` · `SGD` · `AUD` · `USD`), and logout. Guests are sent to /masuk.
 */
import { useEffect, useState } from 'react';
import { onInstallAvailable, promptInstall } from '../lib/pwa.js';
import { useNavigate } from 'react-router-dom';
import { listProfile, updateProfile, signOut } from './api.js';
import { COMPETITIONS, defaultCompetitionKey } from './competitions.js';
import { SUPPORTED_CURRENCIES, CURRENCY_META } from './pricing.js';
import { REGIONAL_TIMEZONES } from '../lib/timezone.js';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import Logo4a from './components/Logo4a.jsx';
import WhatsNewModal4a from './components/WhatsNewModal4a.jsx';
import { IconChevronLeft, IconCheck, IconMoon, IconSun } from './components/icons4a.jsx';
import { AuthProvider, useAuth } from '../lib/AuthContext.jsx';
import { useApp } from '../lib/AppContext.jsx';
import { resolveTheme, toggleTheme } from '../lib/theme4a.js';
import { promptPush, setPushTag, removePushTag } from '../lib/push.js';
import SEO from '../components/SEO.jsx';

const PUSH_LOCK_STORAGE_KEY = 'gibol:push:playoff_lock';

export default function Profile4a() {
  return (
    <AuthProvider>
      <ProfileInner />
    </AuthProvider>
  );
}

function ProfileInner() {
  const navigate = useNavigate();
  const {
    lang,
    toggleLang,
    tzPref,
    tzLabel,
    setTzPref,
    currency,
    setCurrency,
  } = useApp();
  const { user, loading: authLoading } = useAuth();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const competitionKey = defaultCompetitionKey();
  const competition = COMPETITIONS[competitionKey];
  const [theme4a, setTheme4aState] = useState(() => resolveTheme());
  const flipTheme = () => setTheme4aState(toggleTheme());

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [canInstall, setCanInstall] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  useEffect(() => onInstallAvailable(setCanInstall), []);

  // Zero-SDK-on-mount 60-min Playoff Lock Push opt-in (loads OneSignal only on click)
  const [pushOn, setPushOn] = useState(() => {
    try { return localStorage.getItem(PUSH_LOCK_STORAGE_KEY) === 'on'; } catch { return false; }
  });
  const [pushBusy, setPushBusy] = useState(false);
  const [pushNote, setPushNote] = useState(null);

  const togglePlayoffPush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushNote(null);
    if (pushOn) {
      await removePushTag('playoff_lock');
      try { localStorage.removeItem(PUSH_LOCK_STORAGE_KEY); } catch {}
      setPushOn(false);
      setPushBusy(false);
      return;
    }
    const perm = await promptPush();
    if (perm === 'granted' || perm === true) {
      await setPushTag('playoff_lock', 'on');
      try { localStorage.setItem(PUSH_LOCK_STORAGE_KEY, 'on'); } catch {}
      setPushOn(true);
    } else if (perm === 'denied' || perm === false) {
      setPushNote(tx('Push permission blocked in browser settings.', 'Izin notifikasi diblokir di pengaturan browser kamu.'));
    } else {
      setPushNote(tx('Notifications unavailable on this browser.', 'Notifikasi belum tersedia di browser ini.'));
    }
    setPushBusy(false);
  };

  useEffect(() => {
    if (!authLoading && !user) navigate('/masuk?next=' + encodeURIComponent('/profil'), { replace: true });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    (async () => {
      const res = await listProfile({ competition: competitionKey, history_limit: 8 });
      if (cancelled) return;
      if (res?.ok) setProfile(res.profile);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user, competitionKey]);

  const saveName = async () => {
    const n = draft.trim();
    if (n.length < 2 || n.length > 20) { setErr(tx('Name must be 2–20 characters.', 'Nama 2–20 karakter.')); return; }
    setSaving(true);
    setErr(null);
    const res = await updateProfile({ nickname: n });
    setSaving(false);
    if (!res?.ok) { setErr(String(res?.error || tx('Save failed', 'Gagal simpan'))); return; }
    setProfile((p) => (p ? { ...p, username: res.profile?.nickname || n } : p));
    setEditing(false);
  };

  const logout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const name = profile?.username || (user?.email ? user.email.split('@')[0] : '');
  const initial = (name || '?').charAt(0).toUpperCase();

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO title="Profil — Pick'em | gibol.co" description="Profil Pick'em kamu." noindex />
      <header style={S.header}>
        <button type="button" onClick={() => navigate('/')} aria-label={tx('Back', 'Kembali')} className="g4-mobile-only" style={S.back}>
          <IconChevronLeft size={20} />
        </button>
        <span className="g4-mobile-only" style={{ display: 'inline-flex' }}>
          <Logo4a size={12} />
        </span>
        <h1 style={S.title}>{tx('Profile & Preferences', 'Profil & Pengaturan')}</h1>
      </header>

      <div className="g4-body" style={S.body}>
        <div style={S.card}>
          <div style={S.identity}>
            <span style={S.avatar}>{initial}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              {editing ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={20} style={S.input} autoFocus />
                  <button type="button" onClick={saveName} disabled={saving} style={S.savePill} aria-label={tx('Save', 'Simpan')}>
                    <IconCheck size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div style={S.name}>{name || tx('No name yet', 'Belum ada nama')}</div>
                  <div style={S.email}>{user?.email}</div>
                </>
              )}
              {err && <p style={S.error}>{err}</p>}
            </div>
            {!editing && (
              <button type="button" onClick={() => { setDraft(profile?.username || ''); setEditing(true); }} style={S.editPill}>
                {tx('Edit name', 'Ubah nama')}
              </button>
            )}
          </div>
        </div>

        <div style={S.sectionLabel}>{competition?.label || competitionKey}</div>
        <div style={S.tiles}>
          <Tile value={loading ? '…' : profile?.points ?? 0} label={tx('points', 'poin')} />
          <Tile value={loading ? '…' : profile?.rank ? `#${profile.rank}` : '—'} label={tx('national rank', 'peringkat nasional')} />
          <Tile value={loading ? '…' : profile?.accuracy_pct != null ? `${profile.accuracy_pct}%` : '—'} label={tx('accuracy', 'akurasi')} />
          <Tile value={loading ? '…' : profile?.streak?.current_streak ?? 0} label={tx('streak', 'streak')} />
        </div>

        {profile?.badges?.earned?.length > 0 && (
          <>
            <div style={S.sectionLabel}>{tx('Badges', 'Lencana')}</div>
            <div style={S.badges}>
              {profile.badges.earned.map((b) => (
                <span key={`${b.badge_code}-${b.matchday ?? ''}`} style={S.badge}>
                  {lang === 'id' ? b.name_id : (b.name_en || b.name_id)}
                </span>
              ))}
            </div>
          </>
        )}

        {canInstall && (
          <button type="button" onClick={() => promptInstall()} style={{ ...S.logout, background: 'var(--g4-ink-block)', color: 'var(--g4-paper)', borderColor: 'transparent' }}>
            {tx('Install Gibol on this phone', 'Pasang Gibol di HP ini')}
          </button>
        )}

        <div style={S.sectionLabel}>{tx('Region, Display & Language', 'Wilayah, Tampilan & Bahasa')}</div>
        <div style={{ ...S.card, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>{tx('Language', 'Bahasa')}</span>
            <button type="button" onClick={toggleLang} style={S.editPill}>
              {lang === 'id' ? 'Bahasa Indonesia (ID)' : 'English (EN)'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>
                {tx('Kickoff Timezone', 'Zona Waktu Kickoff')}
              </div>
              <div style={{ font: '500 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 }}>
                {tx(`Showing match times in ${tzLabel}`, `Jam laga tampil dalam ${tzLabel}`)}
              </div>
            </div>
            <select
              aria-label={tx('Kickoff Timezone', 'Zona Waktu Kickoff')}
              value={tzPref}
              onChange={(e) => setTzPref(e.target.value)}
              style={S.selectPill}
            >
              {REGIONAL_TIMEZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.id === 'auto' ? `${z.label[lang] || z.label.id} (${tzLabel})` : (z.label[lang] || z.label.id)}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>
                {tx('Pass Currency', 'Mata Uang Pass')}
              </div>
              <div style={{ font: '500 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 }}>
                {tx('ID · SG · AU · Global grup passes', 'Pass grup ID · SG · AU · Global')}
              </div>
            </div>
            <div style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {SUPPORTED_CURRENCIES.map((curr) => {
                const isOn = currency === curr;
                return (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    style={{
                      ...S.miniPill,
                      background: isOn ? 'var(--g4-accent)' : 'transparent',
                      color: isOn ? '#FFFFFF' : 'var(--g4-text)',
                      borderColor: isOn ? 'var(--g4-accent)' : 'var(--g4-border-strong)',
                    }}
                  >
                    {CURRENCY_META[curr].symbol} {curr}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>{tx('Theme', 'Tema')}</span>
            <button type="button" onClick={flipTheme} style={{ ...S.editPill, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {theme4a === 'dark' ? <IconMoon size={13} /> : <IconSun size={13} />}
              {theme4a === 'dark' ? tx('Floodlight Arena', 'Floodlight Arena') : tx('Daylight Pitch', 'Daylight Pitch')}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>
                {tx('60-min Lock Reminder', 'Pengingat 60 Menit Kunci')}
              </div>
              <div style={{ font: '500 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-text-muted)', marginTop: 2 }}>
                {tx('Web push before Playoff bracket & match locks', 'Notifikasi sebelum kunci bagan & laga Playoff')}
              </div>
            </div>
            <button
              type="button"
              onClick={togglePlayoffPush}
              disabled={pushBusy}
              style={{
                ...S.editPill,
                background: pushOn ? 'var(--g4-win)' : 'transparent',
                color: pushOn ? '#FFFFFF' : 'var(--g4-text)',
                borderColor: pushOn ? 'var(--g4-win)' : 'var(--g4-border-strong)',
              }}
            >
              {pushBusy ? '…' : pushOn ? tx('On', 'Aktif') : tx('Enable', 'Aktifkan')}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ font: '700 13px/1.2 var(--g4-font-ui)' }}>{tx('What’s New in v3.0', 'Apa yang Baru di v3.0')}</span>
            <button type="button" onClick={() => setWhatsNewOpen(true)} style={S.editPill}>
              {tx('Floodlight Tour →', 'Tur Floodlight →')}
            </button>
          </div>
          {pushNote && <div style={{ font: '600 11px/1.3 var(--g4-font-ui)', color: 'var(--g4-scarlet)' }}>{pushNote}</div>}
        </div>

        <button type="button" onClick={logout} style={S.logout}>{tx('Log out', 'Keluar')}</button>

        <KasFooter4a lang={lang} />
      </div>

      <WhatsNewModal4a open={whatsNewOpen} onClose={() => setWhatsNewOpen(false)} lang={lang} />
      <TabBar4a active="main" lang={lang} />
    </div>
  );
}

function Tile({ value, label }) {
  return (
    <div style={S.tile}>
      <div style={S.tileValue}>{value}</div>
      <div style={S.tileLabel}>{label}</div>
    </div>
  );
}

const S = {
  shell: { minHeight: '100dvh', background: 'var(--g4-bg)', color: 'var(--g4-text)', fontFamily: 'var(--g4-font-ui)', maxWidth: 480, margin: '0 auto', paddingBottom: 96, boxSizing: 'border-box' },
  header: { display: 'flex', alignItems: 'center', gap: 10, padding: '18px 0 12px', borderBottom: '1px solid var(--g4-border)', margin: '0 var(--g4-gutter)' },
  back: { appearance: 'none', border: 'none', background: 'transparent', color: 'var(--g4-text)', padding: 4, cursor: 'pointer', display: 'flex' },
  title: { font: '700 22px/1.12 var(--g4-font-display)', letterSpacing: 'var(--g4-track-display)', margin: 0 },
  body: { padding: '14px var(--g4-gutter) 0', display: 'flex', flexDirection: 'column', gap: 12 },
  card: { background: 'var(--g4-surface)', border: '1px solid var(--g4-border)', boxShadow: 'var(--g4-shadow-card)', borderRadius: 'var(--g4-radius-card)', padding: '16px' },
  identity: { display: 'flex', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, background: 'var(--g4-ink-block)', color: 'var(--g4-on-ink)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', font: '700 18px/1 var(--g4-font-display)', flex: 'none' },
  name: { font: '700 17px/1.15 var(--g4-font-display)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  email: { font: '500 12px/1.35 var(--g4-font-ui)', color: 'var(--g4-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  input: { font: '600 15px/1.2 var(--g4-font-ui)', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--g4-border-strong)', background: 'var(--g4-bg)', color: 'var(--g4-text)', flex: 1, minWidth: 0 },
  savePill: { appearance: 'none', border: 'none', background: 'var(--g4-scarlet)', color: '#fff', borderRadius: 'var(--g4-radius-pill)', padding: '0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center' },
  editPill: { appearance: 'none', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-surface-2)', color: 'var(--g4-text)', font: '600 11px/1 var(--g4-font-ui)', padding: '8px 12px', borderRadius: 'var(--g4-radius-pill)', cursor: 'pointer', flex: 'none' },
  selectPill: { appearance: 'none', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-bg)', color: 'var(--g4-text)', font: '600 11px/1.2 var(--g4-font-ui)', padding: '7px 11px', borderRadius: 'var(--g4-radius-pill)', cursor: 'pointer', maxWidth: 205 },
  miniPill: { appearance: 'none', border: '1px solid var(--g4-border-strong)', borderRadius: 'var(--g4-radius-pill)', padding: '6px 9px', font: '600 10px/1 var(--g4-font-ui)', cursor: 'pointer' },
  error: { font: '600 12px/1.3 var(--g4-font-ui)', color: 'var(--g4-scarlet)', margin: '6px 0 0' },
  sectionLabel: { font: '700 10px/1 var(--g4-font-mono)', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--g4-text-muted)', margin: '6px 0 0' },
  tiles: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 },
  tile: { background: 'var(--g4-obsidian)', color: 'var(--g4-obsidian-ink)', border: '1px solid var(--g4-obsidian-line)', borderRadius: 'var(--g4-radius-card)', padding: '14px 16px' },
  tileValue: { font: '700 22px/1 var(--g4-font-mono)' },
  tileLabel: { font: '600 10px/1 var(--g4-font-mono)', color: 'var(--g4-obsidian-muted)', marginTop: 6, textTransform: 'uppercase', letterSpacing: '0.06em' },
  badges: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  badge: { font: '600 11px/1 var(--g4-font-ui)', padding: '8px 11px', borderRadius: 'var(--g4-radius-pill)', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-surface)' },
  logout: { appearance: 'none', border: '1px solid var(--g4-border-strong)', background: 'var(--g4-surface)', color: 'var(--g4-text)', font: '600 13px/1 var(--g4-font-ui)', padding: '13px 16px', borderRadius: 'var(--g4-radius-card)', cursor: 'pointer', marginTop: 6 },
};
