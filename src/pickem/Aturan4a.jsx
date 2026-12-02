/**
 * /aturan — Scoring System & Fair-Play Rules (KAS Arena v2.1).
 *
 * Linked from PickSheet, GrupHome, PapanNasional4a, and WebMasthead4a.
 * Numbers pull directly from SPEC_V1_DEFAULTS & TEMPLATES so rules never drift.
 */
import { useNavigate } from 'react-router-dom';
import { SPEC_V1_DEFAULTS, TEMPLATES } from '../../api/_lib/pickem/scoring-core.js';
import Logo4a from './components/Logo4a.jsx';
import TabBar4a from './components/TabBar4a.jsx';
import KasFooter4a from './components/KasFooter4a.jsx';
import {
  IconChevronLeft,
  IconStar,
  IconTrophy,
  IconBracket,
  IconShield,
  IconSpark,
} from './components/icons4a.jsx';
import { useApp } from '../lib/AppContext.jsx';
import SEO from '../components/SEO.jsx';

export default function Aturan4a() {
  const navigate = useNavigate();
  const { lang } = useApp();
  const tx = (en, id) => (lang === 'id' ? id : en);
  const d = SPEC_V1_DEFAULTS;

  return (
    <div className="g4-shell" style={S.shell}>
      <SEO
        title={tx(
          'Scoring System & Fair-Play Rules | Gibol · KAS Studio',
          'Aturan Main & Sistem Poin Tebak Skor | Gibol · KAS Studio'
        )}
        description={tx(
          'Gibol Pick’em scoring: exact score 5, result + margin 3, result 2, nyaris +1, Jagoan ×2, Underdog ×1.5, Playoff Brackets, and Club Standings Contests. 100% free.',
          'Panduan poin Gibol: skor tepat 5, hasil + selisih 3, hasil 2, nyaris +1, Jagoan ×2, Underdog ×1,5, Bagan Playoff, dan Klasemen Tebakan. 100% gratis demi gengsi.'
        )}
      />
      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label={tx('Back', 'Kembali')}
            className="g4-mobile-only"
            style={S.back}
          >
            <IconChevronLeft size={20} />
          </button>
          <span className="g4-mobile-only" style={{ display: 'inline-flex' }}>
            <Logo4a size={12} />
          </span>
          <div>
            <div style={S.eyebrow}>{tx('SCORING & FAIR PLAY', 'SISTEM POIN & TRANSPARANSI')}</div>
            <h1 style={S.title}>{tx('How Points Work', 'Aturan & Sistem Poin')}</h1>
          </div>
        </div>
        <button type="button" onClick={() => navigate('/simulasi')} style={S.tryBtn}>
          {tx('Try Simulator →', 'Coba Simulator →')}
        </button>
      </header>

      <div className="g4-body" style={S.body}>
        {/* Primary Match Ladder */}
        <section style={S.heroCard}>
          <div style={S.cardHead}>
            <span style={S.iconBadge}>
              <IconTrophy size={15} />
            </span>
            <h2 style={S.h2}>{tx('Tebak Skor — Match Points Ladder', 'Tebak Skor — Tangga Poin Laga')}</h2>
          </div>
          <table style={S.table}>
            <tbody>
              <Row k={tx('Exact final score', 'Skor akhir tepat')} v={`+${d.score_exact}`} highlight />
              <Row k={tx('Correct result + exact goal margin', 'Hasil benar + selisih gol tepat')} v={`+${d.score_result_margin}`} />
              <Row k={tx('Correct match result (Win / Draw)', 'Hasil menang / seri tepat')} v={`+${d.score_result}`} />
              <Row k={tx('Nyaris — missed result, total goals within 1', 'Nyaris — hasil meleset, selisih total gol ≤ 1')} v={`+${d.score_nyaris}`} />
              <Row k={tx('Missed prediction', 'Meleset')} v="0" muted />
            </tbody>
          </table>
          <p style={S.p}>
            {tx(
              'Scored on official play (90’ or 120’). Penalty shootouts never alter the scoreline. Every match locks automatically at kickoff, and group rivals’ picks remain hidden until kickoff.',
              'Dihitung dari skor akhir waktu resmi (90’ atau 120’). Adu penalti tidak mengubah skor. Setiap laga terkunci otomatis saat kick-off, dan tebakan teman segrup baru terbuka setelah kick-off.'
            )}
          </p>
        </section>

        {/* 2-Column Strategic Multipliers & Modes Grid */}
        <div className="g4-rules-grid">
          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={{ ...S.iconBadge, color: 'var(--g4-gold)' }}>
                <IconStar size={15} filled />
              </span>
              <h2 style={S.h2}>{tx('Jagoan Chip (×2)', 'Chip Jagoan (×2)')}</h2>
            </div>
            <p style={S.p}>
              {tx(
                `Designate one high-conviction match per matchweek before kickoff. An accurate starred pick pays ×${d.jagoan_multiplier}. In a Sultan grup, a missed star deducts ${Math.round(TEMPLATES.sultan.jagoan_penalty * 100)}% of the result tier (matchweek floor is always 0).`,
                `Pasang satu chip Jagoan per pekan sebelum kick-off. Tebakan Jagoan yang tepat digandakan ×${d.jagoan_multiplier}. Di template Sultan, Jagoan yang meleset dipotong ${Math.round(TEMPLATES.sultan.jagoan_penalty * 100)}% dari poin hasil (total poin pekan tidak pernah di bawah nol).`
              )}
            </p>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={S.iconBadge}>
                <IconSpark size={15} />
              </span>
              <h2 style={S.h2}>{tx('Underdog Consensus (×1.5)', 'Bonus Underdog (×1,5)')}</h2>
            </div>
            <p style={S.p}>
              {tx(
                `Back a side chosen by fewer than ${Math.round(d.underdog_threshold * 100)}% of pickers at lock and get it right: automatic ×${d.underdog_multiplier} boost. Stacks with Jagoan up to ${d.stack_cap}× base points.`,
                `Pilih tim yang didukung kurang dari ${Math.round(d.underdog_threshold * 100)}% pemain saat kunci laga dan tebakanmu tepat: otomatis dapat pengali ×${d.underdog_multiplier}. Bisa digabung dengan Jagoan hingga batas ${d.stack_cap}× poin dasar.`
              )}
            </p>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={S.iconBadge}>
                <IconTrophy size={15} />
              </span>
              <h2 style={S.h2}>{tx('Topi Pekan — Weekly Crown', 'Topi Pekan — Juara Pekan')}</h2>
            </div>
            <p style={S.p}>
              {tx(
                'Every completed matchweek or playoff round awards a Topi Pekan crown in your grup to that round’s top scorer — keeping mid-season joiners competitive every single week.',
                'Setiap pekan atau babak yang tuntas menganugerahkan lencana Topi Pekan di grupmu bagi peraih poin tertinggi minggu itu — sehingga anggota yang baru bergabung di tengah musim tetap punya panggung juara tiap pekan.'
              )}
            </p>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={S.iconBadge}>
                <IconBracket size={15} />
              </span>
              <h2 style={S.h2}>{tx('Playoff Brackets & Babak Baru', 'Bagan Playoff & Babak Baru')}</h2>
            </div>
            <p style={S.p}>
              {tx(
                'In Forgiving Round mode (default), you earn full round points whenever a team you picked advances in that round — even via a reseeded path. Early bracket busted? Re-enter at Quarterfinals/Semifinals via Babak Baru (0.75× points).',
                'Di mode Fleksibel per Babak (default), kamu tetap meraih poin penuh setiap kali tim pilihanmu lolos di babak tersebut walau jalurnya bergeser. Bagan awal tumbang? Masuk lagi di Perempat Final/Semifinal lewat tiket Babak Baru (poin 0,75×).'
              )}
            </p>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={S.iconBadge}>
                <IconShield size={15} />
              </span>
              <h2 style={S.h2}>{tx('Klasemen Tebakan — Table Contests', 'Klasemen Tebakan — Urutan Musim')}</h2>
            </div>
            <p style={S.p}>
              {tx(
                'Rank all clubs in BRI Super League, Premier League, Singapore Premier League, or AFL on /tools and lock your table into any Grup. Standings score by lowest total rank delta (Σ |predicted − live rank|).',
                'Susun urutan penuh klub BRI Super League, Premier League, Singapore Premier League, atau AFL di halaman /tools lalu kunci ke Grup kamu. Akurasi dihitung dari total selisih posisi terkecil (Σ |prediksi − klasemen aktual|).'
              )}
            </p>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              <span style={S.iconBadge}>
                <IconShield size={15} />
              </span>
              <h2 style={S.h2}>{tx('Grup Templates & Tiebreakers', 'Template Grup & Pembeda Seri')}</h2>
            </div>
            <ul style={S.ul}>
              <li><strong>Santai</strong> — {tx('base points ladder only.', 'tangga poin dasar saja.')}</li>
              <li><strong>Standar</strong> — {tx('ladder + Jagoan + Underdog.', 'tangga poin + Jagoan + Underdog.')}</li>
              <li><strong>Sultan</strong> — {tx(`Standar + star miss deduction + streak bonus (+${TEMPLATES.sultan.streak_bonus} for ${TEMPLATES.sultan.streak_len} in a row).`, `Standar + potongan Jagoan meleset + bonus streak (+${TEMPLATES.sultan.streak_bonus} tiap ${TEMPLATES.sultan.streak_len} tepat beruntun).`)}</li>
              <li><strong>Gugur</strong> — {tx('pick 1 winning club per week without repeating; loss or draw eliminates.', 'pilih 1 tim menang tiap pekan tanpa mengulang tim yang sama; seri atau kalah langsung gugur.')}</li>
            </ul>
            <p style={S.p}>
              {tx(
                'Tiebreak order: total points → bracket points → exact scores → nyaris count → Topi Pekan crowns → closest average margin distance (TDM).',
                'Urutan pembeda bila poin sama: total poin → poin bagan → jumlah skor tepat → jumlah nyaris → koleksi Topi Pekan → selisih skor rata-rata terdekat (TDM).'
              )}
            </p>
          </section>
        </div>

        {/* Fair Play & Zero-Wagering Statement */}
        <section style={S.obsidianCard}>
          <h2 style={{ ...S.h2, color: '#F8FAFC', marginBottom: 6 }}>
            {tx(
              '100% Free Social Sports Arena — Pride Only',
              '100% Arena Hiburan Komunitas — Murni Adu Gengsi'
            )}
          </h2>
          <p style={{ ...S.p, color: 'var(--g4-obsidian-muted)', marginTop: 0 }}>
            {tx(
              'Nothing is wagered and nothing is paid out. Points represent bragging rights in your own friend group or verified community watch-party. Gibol is built and operated by KAS Studio (South Jakarta, Indonesia) and sustained by optional large-grup Commissioner Passes and official brand sponsorships.',
              'Tidak ada uang yang dipertaruhkan dan tidak ada pembayaran hadiah tunai dari prediksi. Poin murni menjadi kebanggaan di grup pertemanan atau acara nobar komunitas resmi. Gibol dikembangkan dan dikelola oleh KAS Studio (Jakarta Selatan) melalui dukungan Pass Komandan opsional untuk grup besar serta sponsor komunitas resmi.'
            )}
          </p>
        </section>

        <KasFooter4a lang={lang} />
      </div>

      <TabBar4a active="aturan" lang={lang} />
    </div>
  );
}

function Row({ k, v, highlight, muted }) {
  return (
    <tr>
      <td style={{ ...S.td, color: muted ? 'var(--g4-text-muted)' : 'var(--g4-text)' }}>{k}</td>
      <td
        style={{
          ...S.td,
          textAlign: 'right',
          font: '700 16px/1 var(--g4-font-mono)',
          color: highlight ? 'var(--g4-scarlet)' : muted ? 'var(--g4-text-muted)' : 'var(--g4-text)',
        }}
      >
        {v}
      </td>
    </tr>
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
    gap: 10,
    padding: '18px 0 12px',
    borderBottom: '1px solid var(--g4-border)',
    margin: '0 var(--g4-gutter)',
  },
  back: {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--g4-text)',
    padding: 4,
    cursor: 'pointer',
    display: 'flex',
  },
  eyebrow: {
    font: '700 10px/1 var(--g4-font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--g4-text-muted)',
    marginBottom: 4,
  },
  title: {
    font: '700 22px/1.12 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
  },
  tryBtn: {
    appearance: 'none',
    border: 'none',
    background: 'var(--g4-scarlet)',
    color: '#FFFFFF',
    borderRadius: 'var(--g4-radius-pill)',
    padding: '8px 14px',
    font: '700 12px/1 var(--g4-font-ui)',
    cursor: 'pointer',
    flex: 'none',
  },
  body: {
    padding: '14px var(--g4-gutter) 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  heroCard: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderTop: '3px solid var(--g4-scarlet)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    padding: '18px 20px',
  },
  card: {
    background: 'var(--g4-surface)',
    border: '1px solid var(--g4-border)',
    borderRadius: 'var(--g4-radius-card)',
    boxShadow: 'var(--g4-shadow-card)',
    padding: '18px',
  },
  obsidianCard: {
    background: 'var(--g4-obsidian)',
    color: 'var(--g4-obsidian-ink)',
    border: '1px solid var(--g4-obsidian-line)',
    borderRadius: 'var(--g4-radius-card)',
    padding: '20px',
  },
  cardHead: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    background: 'var(--g4-surface-2)',
    border: '1px solid var(--g4-border)',
    color: 'var(--g4-scarlet)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  h2: {
    font: '700 16px/1.2 var(--g4-font-display)',
    letterSpacing: 'var(--g4-track-display)',
    margin: 0,
  },
  p: {
    font: '500 13px/1.58 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: '10px 0 0',
  },
  ul: {
    font: '500 13px/1.58 var(--g4-font-ui)',
    color: 'var(--g4-text-muted)',
    margin: 0,
    paddingLeft: 18,
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  td: {
    padding: '9px 0',
    borderBottom: '1px solid var(--g4-border-soft)',
    font: '600 13px/1.35 var(--g4-font-ui)',
  },
};
