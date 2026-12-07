#!/usr/bin/env node
/**
 * Gibol (KAS-11 · v3.0.0 Floodlight Arena) — Multi-Network HTML5 Playable Ad Compiler
 *
 * Compiles 2 interactive zero-dependency HTML5 Playable Ads (< 45 KB each, 0 external HTTP
 * calls on ad networks, Web Audio procedural SFX, official unmodified Gibol brand mark,
 * IP-clean 2-color club shields, zero wagering vocabulary):
 *   - Concept A (`gibol_play_a_rapid15s`): 15-Second Rapid-Pick Deck + Jagoan x2 Star
 *   - Concept B (`gibol_play_b_m8bracket`): Interactive 4-Team Playoff Bracket Studio
 *
 * Outputs:
 *   1. Meta Ads (< 2 MB single HTML):    `release-out/ua/meta/gibol-playable-{a,b}-*-meta.html`
 *   2. TikTok / Pangle (< 5 MB ZIP):     `release-out/ua/tiktok/gibol-playable-{a,b}-*-tiktok.zip`
 *   3. Google UAC (< 5 MB ZIP):          `release-out/ua/google/gibol-playable-{a,b}-*-google.zip`
 *   4. MRAID 2.0 (AppLovin / Unity):     `release-out/ua/mraid/gibol-playable-{a,b}-*-mraid.html`
 *   5. Live Web Showcase (`gibol.co/play`): `public/play/{index.html,a/index.html,b/index.html}`
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_UA = path.join(ROOT, 'release-out', 'ua');
const WEB_PLAY = path.join(ROOT, 'public', 'play');

const faviconSvg = fs.readFileSync(path.join(ROOT, 'public/brand/gibol-favicon.svg'), 'utf8');
const BRAND_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(faviconSvg, 'utf8').toString('base64')}`;

for (const sub of ['meta', 'tiktok', 'google', 'mraid']) {
  fs.mkdirSync(path.join(OUT_UA, sub), { recursive: true });
}
fs.mkdirSync(path.join(WEB_PLAY, 'a'), { recursive: true });
fs.mkdirSync(path.join(WEB_PLAY, 'b'), { recursive: true });

const SHARED_RUNTIME_JS = `
(function(){
  var actx = null;
  function unlockAudio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume();
  }
  window.__gibolSfx = function(kind) {
    try {
      unlockAudio();
      if (!actx) return;
      var now = actx.currentTime;
      if (kind === 'tap') {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(780, now + 0.055);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        o.connect(g); g.connect(actx.destination); o.start(now); o.stop(now + 0.065);
      } else if (kind === 'star') {
        [659.25, 880, 1174.66].forEach(function(f, i) {
          var o = actx.createOscillator(), g = actx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(f, now + i * 0.045);
          g.gain.setValueAtTime(0.1, now + i * 0.045); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.18);
          o.connect(g); g.connect(actx.destination); o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.19);
        });
      } else if (kind === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach(function(f, i) {
          var o = actx.createOscillator(), g = actx.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(f, now + i * 0.055);
          g.gain.setValueAtTime(0.11, now + i * 0.055); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.34);
          o.connect(g); g.connect(actx.destination); o.start(now + i * 0.055); o.stop(now + i * 0.055 + 0.35);
        });
      }
    } catch (_) {}
  };
  window.__gibolShieldSvg = function(c1, c2, code) {
    return '<svg width="38" height="42" viewBox="0 0 38 42" aria-hidden="true">' +
      '<defs><clipPath id="cp-' + code + '"><path d="M19 2 L35 8 V21 C35 31 27.5 37.5 19 40 C10.5 37.5 3 31 3 21 V8 Z"/></clipPath></defs>' +
      '<g clip-path="url(#cp-' + code + ')">' +
      '<rect x="0" y="0" width="19" height="42" fill="' + c1 + '"/>' +
      '<rect x="19" y="0" width="19" height="42" fill="' + c2 + '"/>' +
      '</g>' +
      '<path d="M19 2 L35 8 V21 C35 31 27.5 37.5 19 40 C10.5 37.5 3 31 3 21 V8 Z" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.8"/>' +
      '</svg>';
  };
  window.__gibolTriggerCta = function() {
    window.__gibolSfx('win');
    var net = window.__AD_NETWORK__;
    if (net === 'meta' && typeof window.__gibolMetaClick === 'function') return window.__gibolMetaClick();
    if (net === 'google' && typeof window.__gibolGoogleClick === 'function') return window.__gibolGoogleClick();
    if (net === 'tiktok' && typeof window.__gibolTikTokClick === 'function') return window.__gibolTikTokClick();
    if (net === 'mraid' && typeof mraid !== 'undefined' && typeof mraid.open === 'function') return mraid.open(window.__AD_STORE_URL__);
    window.open(window.__AD_STORE_URL__, '_top');
  };
})();
`;

const CONCEPT_A_JS = `
(function(){
  var MATCHES = [
    { league: 'SUPER LEAGUE · DERBY KLASIK', home: 'PSJ', hName: 'Persija', hc1: '#F97316', hc2: '#FFFFFF', away: 'PSB', aName: 'Persib', ac1: '#1D4ED8', ac2: '#FACC15', presets: [[2,1],[1,1],[1,2],[3,1]], def: [2,1] },
    { league: 'PREMIER LEAGUE · BIG MATCH', home: 'ARS', hName: 'Arsenal', hc1: '#DC2626', hc2: '#FFFFFF', away: 'CHE', aName: 'Chelsea', ac1: '#1E40AF', ac2: '#E2E8F0', presets: [[2,0],[2,1],[1,1],[1,2]], def: [2,0] },
    { league: 'M8 KNOCKOUT · UPPER FINAL (BO5)', home: 'ONIC', hName: 'ONIC ID', hc1: '#FACC15', hc2: '#18181B', away: 'RRQ', aName: 'RRQ Hoshi', ac1: '#F59E0B', ac2: '#27272A', presets: [[3,1],[3,2],[2,3],[1,3]], def: [3,2] }
  ];
  var idx = 0;
  var picks = MATCHES.map(function(m){ return { h: m.def[0], a: m.def[1] }; });
  var jagoanIdx = 0;
  var done = false;
  var secLeft = 15;
  var root = document.getElementById('app');

  var timer = setInterval(function(){
    if (done) return;
    secLeft = Math.max(1, secLeft - 1);
    var el = document.getElementById('timer-val');
    if (el) el.textContent = secLeft + 'd';
  }, 1000);

  function render() {
    if (done) {
      clearInterval(timer);
      var rowsHtml = MATCHES.map(function(m, i){
        var p = picks[i];
        var isJ = i === jagoanIdx;
        return '<div class="ticket-row">' +
          '<div class="ticket-teams"><span class="code">' + m.home + '</span> <span class="score-pill">' + p.h + ' - ' + p.a + '</span> <span class="code">' + m.away + '</span></div>' +
          '<div class="ticket-pts">' + (isJ ? '<span class="jagoan-chip">★ JAGOAN x2 · +10</span>' : '<span class="pts-chip">TEPAT +5</span>') + '</div>' +
        '</div>';
      }).join('');
      root.innerHTML =
        '<div class="wrap">' +
          '<div class="top-brand"><img src="' + window.__BRAND_URI__ + '" alt="Gibol"/><span>GIBOL · FLOODLIGHT ARENA</span><span class="free-pill">100% GRATIS</span></div>' +
          '<div class="done-card">' +
            '<div class="eyebrow">TIKET PREDIKSI SIAP DIBAGIKAN!</div>' +
            '<h1>3 Laga Terkunci · Potensi +20 Poin</h1>' +
            '<p class="sub">Murni adu akurasi skor bareng teman satu grup WhatsApp &amp; buka kartu pas kick-off!</p>' +
            '<div class="ticket-box">' + rowsHtml + '</div>' +
            '<button class="cta-btn pulse" id="cta-main">Adu di Grup WhatsApp Sekarang →</button>' +
            '<button class="ghost-btn" id="replay-btn">Ubah Skor Prediksi</button>' +
          '</div>' +
        '</div>';
      document.getElementById('cta-main').onclick = window.__gibolTriggerCta;
      document.getElementById('replay-btn').onclick = function(){ idx = 0; done = false; secLeft = 15; window.__gibolSfx('tap'); render(); };
      return;
    }

    var m = MATCHES[idx];
    var p = picks[idx];
    var isJ = jagoanIdx === idx;
    var presetBtns = m.presets.map(function(pr, pi){
      var active = p.h === pr[0] && p.a === pr[1];
      return '<button class="preset ' + (active ? 'active' : '') + '" data-pi="' + pi + '">' + pr[0] + ' - ' + pr[1] + '</button>';
    }).join('');

    root.innerHTML =
      '<div class="wrap">' +
        '<div class="top-brand"><img src="' + window.__BRAND_URI__ + '" alt="Gibol"/><span>MODE CEPAT · LAGA ' + (idx + 1) + '/3</span><span class="timer-pill" id="timer-val">' + secLeft + 'd</span></div>' +
        '<div class="progress"><div class="progress-bar" style="width:' + (((idx + 1) / 3) * 100) + '%"></div></div>' +
        '<div class="arena-card">' +
          '<div class="league-tag">' + m.league + '</div>' +
          '<div class="versus-row">' +
            '<div class="club">' + window.__gibolShieldSvg(m.hc1, m.hc2, m.home) + '<div class="club-code">' + m.home + '</div><div class="club-name">' + m.hName + '</div></div>' +
            '<div class="score-box">' +
              '<div class="stepper"><button class="step" data-d="h+">+</button><div class="num">' + p.h + '</div><button class="step" data-d="h-">-</button></div>' +
              '<div class="colon">:</div>' +
              '<div class="stepper"><button class="step" data-d="a+">+</button><div class="num">' + p.a + '</div><button class="step" data-d="a-">-</button></div>' +
            '</div>' +
            '<div class="club">' + window.__gibolShieldSvg(m.ac1, m.ac2, m.away) + '<div class="club-code">' + m.away + '</div><div class="club-name">' + m.aName + '</div></div>' +
          '</div>' +
          '<div class="presets">' + presetBtns + '</div>' +
          '<button class="jagoan-btn ' + (isJ ? 'on' : '') + '" id="btn-jagoan">★ ' + (isJ ? 'Jagoan x2 Aktif di Laga Ini!' : 'Jadikan Laga Jagoan (Poin x2)') + '</button>' +
          '<button class="cta-btn" id="btn-lock">' + (idx < 2 ? 'Kunci Skor &amp; Lanjut (' + (idx + 1) + '/3) →' : 'Kunci Semua &amp; Lihat Tiket Story →') + '</button>' +
        '</div>' +
        '<div class="foot-hint">Ketuk skor cepat atau +/- lalu kunci prediksimu</div>' +
      '</div>';

    root.querySelectorAll('.step').forEach(function(b){
      b.onclick = function(){
        var d = b.getAttribute('data-d');
        if (d === 'h+') p.h = Math.min(9, p.h + 1);
        if (d === 'h-') p.h = Math.max(0, p.h - 1);
        if (d === 'a+') p.a = Math.min(9, p.a + 1);
        if (d === 'a-') p.a = Math.max(0, p.a - 1);
        window.__gibolSfx('tap');
        render();
      };
    });
    root.querySelectorAll('.preset').forEach(function(b){
      b.onclick = function(){
        var pr = m.presets[Number(b.getAttribute('data-pi'))];
        p.h = pr[0]; p.a = pr[1];
        window.__gibolSfx('tap');
        render();
      };
    });
    document.getElementById('btn-jagoan').onclick = function(){
      jagoanIdx = idx;
      window.__gibolSfx('star');
      render();
    };
    document.getElementById('btn-lock').onclick = function(){
      if (idx < 2) {
        idx += 1;
        window.__gibolSfx('tap');
      } else {
        done = true;
        window.__gibolSfx('win');
      }
      render();
    };
  }
  render();
})();
`;

const CONCEPT_B_JS = `
(function(){
  var TEAMS = {
    ONIC: { code: 'ONIC', name: 'ONIC ID', seed: '#1', c1: '#FACC15', c2: '#18181B' },
    TLID: { code: 'TLID', name: 'Team Liquid ID', seed: '#4', c1: '#0EA5E9', c2: '#0F172A' },
    RRQ:  { code: 'RRQ',  name: 'RRQ Hoshi', seed: '#2', c1: '#F59E0B', c2: '#27272A' },
    SRG:  { code: 'SRG',  name: 'Selangor Red', seed: '#3', c1: '#EF4444', c2: '#FFFFFF' }
  };
  var sf1 = 'ONIC';
  var sf2 = 'RRQ';
  var champ = null;
  var seriesScore = '4-2';
  var root = document.getElementById('app');

  function teamSlot(key, selected, onClickAttr) {
    if (!key) {
      return '<div class="b-slot empty">Pilih pemenang Semifinal</div>';
    }
    var t = TEAMS[key];
    return '<button class="b-slot ' + (selected ? 'picked' : '') + '" ' + onClickAttr + '>' +
      '<span class="seed">' + t.seed + '</span>' +
      '<span class="b-dot" style="background:linear-gradient(135deg,' + t.c1 + ' 50%,' + t.c2 + ' 50%)"></span>' +
      '<span class="b-name">' + t.code + ' <small>' + t.name + '</small></span>' +
      '<span class="b-check">' + (selected ? '✓' : '+') + '</span>' +
    '</button>';
  }

  function render() {
    var readyChamp = champ && (champ === sf1 || champ === sf2);
    if (!readyChamp && champ) champ = null;

    root.innerHTML =
      '<div class="wrap">' +
        '<div class="top-brand"><img src="' + window.__BRAND_URI__ + '" alt="Gibol"/><span>STUDIO BAGAN PLAYOFF v3.0</span><button class="chaos-pill" id="btn-chaos">⚡ Acak Kejutan</button></div>' +
        '<div class="arena-card">' +
          '<div class="league-tag">M8 WORLD CHAMPIONSHIP · KNOCKOUT STUDIO</div>' +
          '<div class="b-section-label">1. KETUK PEMENANG SEMIFINAL (BO5)</div>' +
          '<div class="sf-grid">' +
            '<div class="match-pair">' +
              teamSlot('ONIC', sf1 === 'ONIC', 'data-sf1="ONIC"') +
              teamSlot('TLID', sf1 === 'TLID', 'data-sf1="TLID"') +
            '</div>' +
            '<div class="match-pair">' +
              teamSlot('RRQ', sf2 === 'RRQ', 'data-sf2="RRQ"') +
              teamSlot('SRG', sf2 === 'SRG', 'data-sf2="SRG"') +
            '</div>' +
          '</div>' +
          '<div class="connector-svg">' +
            '<svg viewBox="0 0 300 26" width="100%" height="26"><path d="M75 0 V13 H150 V26 M225 0 V13 H150" fill="none" stroke="#FF5238" stroke-width="2.4"/></svg>' +
          '</div>' +
          '<div class="b-section-label">2. PILIH JUARA GRAND FINAL (BO7)</div>' +
          '<div class="match-pair final-pair">' +
            teamSlot(sf1, champ === sf1, 'data-final="' + sf1 + '"') +
            teamSlot(sf2, champ === sf2, 'data-final="' + sf2 + '"') +
          '</div>' +
          '<div class="presets" style="margin-top:10px">' +
            ['4-1','4-2','4-3'].map(function(s){
              return '<button class="preset ' + (seriesScore === s ? 'active' : '') + '" data-sc="' + s + '">Skor Seri ' + s + '</button>';
            }).join('') +
          '</div>' +
          (champ
            ? '<div class="champ-banner">🏆 Juara Pilihanmu: <strong>' + TEAMS[champ].name + ' (' + seriesScore + ')</strong></div>' +
              '<button class="cta-btn pulse" id="btn-cta">Simpan Bagan 8-Tim Lengkap di Gibol →</button>'
            : '<button class="cta-btn" id="btn-pick-now">Ketuk Juara Grand Final di Atas ↑</button>') +
        '</div>' +
        '<div class="foot-hint">Tersedia untuk M8, UCL, NBA Playoff, BWF &amp; Piala Asia · 100% Gratis</div>' +
      '</div>';

    root.querySelectorAll('[data-sf1]').forEach(function(b){
      b.onclick = function(){ sf1 = b.getAttribute('data-sf1'); if (champ && champ !== sf1 && champ !== sf2) champ = sf1; window.__gibolSfx('tap'); render(); };
    });
    root.querySelectorAll('[data-sf2]').forEach(function(b){
      b.onclick = function(){ sf2 = b.getAttribute('data-sf2'); if (champ && champ !== sf1 && champ !== sf2) champ = sf2; window.__gibolSfx('tap'); render(); };
    });
    root.querySelectorAll('[data-final]').forEach(function(b){
      b.onclick = function(){ champ = b.getAttribute('data-final'); window.__gibolSfx('win'); render(); };
    });
    root.querySelectorAll('[data-sc]').forEach(function(b){
      b.onclick = function(){ seriesScore = b.getAttribute('data-sc'); window.__gibolSfx('tap'); render(); };
    });
    document.getElementById('btn-chaos').onclick = function(){
      sf1 = Math.random() < 0.5 ? 'TLID' : 'ONIC';
      sf2 = Math.random() < 0.5 ? 'SRG' : 'RRQ';
      champ = Math.random() < 0.5 ? sf1 : sf2;
      seriesScore = ['4-1','4-2','4-3'][Math.floor(Math.random() * 3)];
      window.__gibolSfx('star');
      render();
    };
    var cta = document.getElementById('btn-cta');
    if (cta) cta.onclick = window.__gibolTriggerCta;
    var pickNow = document.getElementById('btn-pick-now');
    if (pickNow) pickNow.onclick = function(){ champ = sf1; window.__gibolSfx('win'); render(); };
  }
  render();
})();
`;

const SHARED_CSS = `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#07090E;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
#app{width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 8%,rgba(255,82,56,0.22),transparent 52%),#07090E;padding:14px}
.wrap{width:100%;max-width:400px;display:flex;flex-direction:column;gap:10px}
.top-brand{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:0.07em;color:#CBD5E1}
.top-brand img{width:24px;height:24px;border-radius:6px}
.timer-pill,.free-pill,.chaos-pill{margin-left:auto;background:rgba(255,82,56,0.18);border:1px solid rgba(255,82,56,0.5);color:#FF7A66;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:800}
.chaos-pill{cursor:pointer;color:#FDE047;background:rgba(250,204,21,0.14);border-color:rgba(250,204,21,0.45)}
.progress{height:5px;background:#161B28;border-radius:99px;overflow:hidden}
.progress-bar{height:100%;background:linear-gradient(90deg,#FF5238,#FACC15);transition:width .22s ease}
.arena-card,.done-card{background:#111520;border:1px solid #242C3E;border-radius:18px;padding:16px;box-shadow:0 18px 40px rgba(0,0,0,0.45)}
.league-tag,.eyebrow{font-size:10.5px;font-weight:800;letter-spacing:0.09em;color:#FF5238;text-align:center;margin-bottom:10px}
.versus-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 12px}
.club{display:flex;flex-direction:column;align-items:center;width:82px;text-align:center}
.club-code{font-size:15px;font-weight:900;margin-top:4px;letter-spacing:0.02em}
.club-name{font-size:11px;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:80px}
.score-box{display:flex;align-items:center;gap:8px}
.stepper{display:flex;flex-direction:column;align-items:center;gap:5px;background:#0B0E16;border:1px solid #263044;border-radius:12px;padding:5px 8px}
.step{width:34px;height:26px;border-radius:7px;border:1px solid #2E3A52;background:#182032;color:#F8FAFC;font-size:16px;font-weight:800;cursor:pointer}
.step:active{background:#FF5238;border-color:#FF5238}
.num{font-size:24px;font-weight:900;font-variant-numeric:tabular-nums;min-width:24px;text-align:center}
.colon{font-size:20px;font-weight:900;color:#64748B}
.presets{display:flex;gap:6px;justify-content:center;margin-bottom:10px;flex-wrap:wrap}
.preset{background:#171E2E;border:1px solid #2A354B;color:#CBD5E1;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer}
.preset.active{background:rgba(255,82,56,0.2);border-color:#FF5238;color:#FFFFFF}
.jagoan-btn{width:100%;background:#161C2B;border:1px dashed #475569;color:#E2E8F0;border-radius:10px;padding:9px;font-size:12.5px;font-weight:700;cursor:pointer;margin-bottom:10px}
.jagoan-btn.on{background:rgba(250,204,21,0.15);border:1px solid #FACC15;color:#FDE047}
.cta-btn{width:100%;background:#FF5238;color:#FFFFFF;border:0;border-radius:12px;padding:13px 14px;font-size:14px;font-weight:800;cursor:pointer;letter-spacing:-0.01em}
.pulse{animation:pulseGlow 1.5s infinite}
@keyframes pulseGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,82,56,0.55)}50%{box-shadow:0 0 0 10px rgba(255,82,56,0)}}
.ghost-btn{width:100%;margin-top:8px;background:transparent;border:1px solid #2A354B;color:#94A3B8;border-radius:10px;padding:9px;font-size:12.5px;font-weight:700;cursor:pointer}
.done-card h1{font-size:19px;margin:0 0 6px;text-align:center;letter-spacing:-0.02em}
.sub{font-size:12.5px;color:#94A3B8;text-align:center;margin:0 0 12px;line-height:1.45}
.ticket-box{background:#0B0E16;border:1px solid #232B3E;border-radius:12px;padding:10px 12px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px}
.ticket-row{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:700}
.score-pill{background:#182032;padding:2px 8px;border-radius:6px;margin:0 4px;font-variant-numeric:tabular-nums}
.jagoan-chip{color:#FDE047;font-size:11px;font-weight:800}
.pts-chip{color:#34D399;font-size:11px;font-weight:800}
.foot-hint{text-align:center;font-size:11.5px;color:#64748B}
.b-section-label{font-size:10.5px;font-weight:800;color:#94A3B8;letter-spacing:0.06em;margin-bottom:6px}
.sf-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.match-pair{display:flex;flex-direction:column;gap:5px}
.final-pair{max-width:250px;margin:0 auto}
.b-slot{display:flex;align-items:center;gap:6px;width:100%;background:#0B0E16;border:1px solid #263044;color:#E2E8F0;border-radius:9px;padding:7px 8px;font-size:12px;font-weight:800;cursor:pointer;text-align:left}
.b-slot.picked{background:rgba(255,82,56,0.18);border-color:#FF5238;color:#FFFFFF}
.b-slot.empty{color:#64748B;justify-content:center;font-weight:600;padding:10px}
.seed{font-size:10px;color:#94A3B8;font-family:ui-monospace,monospace}
.b-dot{width:14px;height:14px;border-radius:4px;flex-shrink:0;border:1px solid rgba(255,255,255,0.25)}
.b-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b-name small{display:block;font-size:9.5px;color:#94A3B8;font-weight:600}
.b-check{font-size:12px;color:#FF5238}
.champ-banner{margin:8px 0 10px;padding:8px 10px;border-radius:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.45);color:#A7F3D0;font-size:12.5px;text-align:center}
`;

const CONCEPTS = [
  {
    key: 'a',
    slug: 'rapid15s-deck',
    creativeCode: 'gibol_play_a_rapid15s',
    fromAd: 'rapid15s',
    title: 'Gibol — Kunci 3 Laga Big Match dalam 15 Detik! (Playable)',
    destPath: '/',
    js: CONCEPT_A_JS,
  },
  {
    key: 'b',
    slug: 'm8-bracket-studio',
    creativeCode: 'gibol_play_b_m8bracket',
    fromAd: 'm8bracket',
    title: 'Gibol — Studio Bagan Playoff M8 & UCL (Playable)',
    destPath: '/simulasi/M8-KO-2027',
    js: CONCEPT_B_JS,
  },
];

function buildPlayableHtml({ title, network, conceptKey, creativeCode, fromAd, destPath, js }) {
  const googleHead =
    network === 'google'
      ? '\n<meta name="ad.orientation" content="portrait">\n<meta name="ad.size" content="width=320,height=480">\n<script type="text/javascript" src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>'
      : '';
  const mraidHead = network === 'mraid' ? '\n<script src="mraid.js"></script>' : '';
  const webBeaconHead =
    network === 'web'
      ? `\n<script defer src="https://admin.kasstudio.id/beacon.js" data-brand="gibol" data-creative="${creativeCode}"></script>`
      : '';
  const storeUrl =
    network === 'web'
      ? `https://www.gibol.co${destPath}?from_ad=${fromAd}&utm_source=kas_playable_hub&utm_medium=playable&utm_campaign=gibol_v3_floodlight&utm_content=${creativeCode}`
      : `https://www.gibol.co${destPath}`;

  const networkBootstrap =
    network === 'meta'
      ? 'window.__AD_NETWORK__="meta";window.__gibolMetaClick=function(){if(typeof FbPlayableAd!=="undefined")FbPlayableAd.onCTAClick();};'
      : network === 'google'
        ? 'window.__AD_NETWORK__="google";window.__gibolGoogleClick=function(){if(typeof ExitApi!=="undefined")ExitApi.exit();};'
        : network === 'tiktok'
          ? 'window.__AD_NETWORK__="tiktok";window.__gibolTikTokClick=function(){if(typeof window.openAppStore==="function")window.openAppStore();};'
          : network === 'mraid'
            ? 'window.__AD_NETWORK__="mraid";'
            : 'window.__AD_NETWORK__="web";';

  const safeJs = `${SHARED_RUNTIME_JS}\n${js}`.replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>${title}</title>${googleHead}${mraidHead}${webBeaconHead}
<style>${SHARED_CSS}</style>
</head>
<body>
<div id="app"></div>
<script>
window.__AD_CONCEPT__=${JSON.stringify(conceptKey)};
window.__AD_CREATIVE_CODE__=${JSON.stringify(creativeCode)};
window.__AD_STORE_URL__=${JSON.stringify(storeUrl)};
window.__BRAND_URI__=${JSON.stringify(BRAND_DATA_URI)};
${networkBootstrap}
</script>
<script>${safeJs}</script>
</body>
</html>`;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gibol-playable-'));
const summary = [];

try {
  for (const c of CONCEPTS) {
    // 1. Meta Single-File HTML (< 2 MB, zero external requests)
    const metaName = `gibol-playable-${c.key}-${c.slug}-meta.html`;
    const metaPath = path.join(OUT_UA, 'meta', metaName);
    fs.writeFileSync(metaPath, buildPlayableHtml({ ...c, network: 'meta' }));

    // 2. TikTok / Pangle ZIP (index.html + config.json at root, < 5 MB)
    const ttWork = path.join(tmpDir, `tt-${c.key}`);
    fs.mkdirSync(ttWork, { recursive: true });
    fs.writeFileSync(path.join(ttWork, 'index.html'), buildPlayableHtml({ ...c, network: 'tiktok' }));
    fs.writeFileSync(path.join(ttWork, 'config.json'), JSON.stringify({ playable_orientation: 1 }, null, 2));
    const ttName = `gibol-playable-${c.key}-${c.slug}-tiktok.zip`;
    const ttPath = path.join(OUT_UA, 'tiktok', ttName);
    if (fs.existsSync(ttPath)) fs.unlinkSync(ttPath);
    execFileSync('/usr/bin/zip', ['-q', '-j', ttPath, path.join(ttWork, 'index.html'), path.join(ttWork, 'config.json')]);

    // 3. Google UAC ZIP (index.html at root + exitapi.js + ad.orientation, < 5 MB)
    const ggWork = path.join(tmpDir, `gg-${c.key}`);
    fs.mkdirSync(ggWork, { recursive: true });
    fs.writeFileSync(path.join(ggWork, 'index.html'), buildPlayableHtml({ ...c, network: 'google' }));
    const ggName = `gibol-playable-${c.key}-${c.slug}-google.zip`;
    const ggPath = path.join(OUT_UA, 'google', ggName);
    if (fs.existsSync(ggPath)) fs.unlinkSync(ggPath);
    execFileSync('/usr/bin/zip', ['-q', '-j', ggPath, path.join(ggWork, 'index.html')]);

    // 4. MRAID 2.0 Single-File HTML
    const mraidName = `gibol-playable-${c.key}-${c.slug}-mraid.html`;
    const mraidPath = path.join(OUT_UA, 'mraid', mraidName);
    fs.writeFileSync(mraidPath, buildPlayableHtml({ ...c, network: 'mraid' }));

    // 5. Live Web Showcase (`public/play/{a,b}/index.html`)
    fs.writeFileSync(path.join(WEB_PLAY, c.key, 'index.html'), buildPlayableHtml({ ...c, network: 'web' }));

    summary.push({
      concept: c.key.toUpperCase(),
      creativeCode: c.creativeCode,
      metaKb: `${(fs.statSync(metaPath).size / 1024).toFixed(1)} KB`,
      tiktokZipKb: `${(fs.statSync(ttPath).size / 1024).toFixed(1)} KB`,
      googleZipKb: `${(fs.statSync(ggPath).size / 1024).toFixed(1)} KB`,
      mraidKb: `${(fs.statSync(mraidPath).size / 1024).toFixed(1)} KB`,
    });
  }

  // Build interactive Playable Hub index at `public/play/index.html`
  const hubHtml = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gibol Interactive Playable Previews · KAS Studio</title>
  <meta name="description" content="Coba langsung mini-arena interaktif Gibol v3.0 Floodlight: Mode Cepat 15 Detik & Studio Bagan Playoff M8/UCL." />
  <link rel="icon" type="image/svg+xml" href="/brand/gibol-favicon.svg" />
  <script defer src="https://admin.kasstudio.id/beacon.js" data-brand="gibol" data-creative="gibol_playable_hub"></script>
  <style>
    :root { color-scheme: dark; --bg: #07090e; --card: #111520; --border: #242c3e; --ink: #f8fafc; --dim: #94a3b8; --coral: #ff5238; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: radial-gradient(circle at 50% 0%, rgba(255,82,56,0.16), transparent 45%), var(--bg); color: var(--ink); font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif; min-height: 100vh; padding: 28px 20px 64px; }
    .container { max-width: 980px; margin: 0 auto; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font-weight: 800; font-size: 17px; }
    .brand img { width: 32px; height: 32px; border-radius: 8px; }
    .cta-top { background: var(--coral); color: #fff; text-decoration: none; padding: 9px 16px; border-radius: 10px; font-size: 13.5px; font-weight: 700; }
    h1 { font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.025em; margin-bottom: 6px; }
    .lead { color: var(--dim); font-size: 14.5px; margin-bottom: 22px; }
    .tabs { display: flex; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; }
    .tab { background: var(--card); border: 1px solid var(--border); color: var(--ink); padding: 10px 16px; border-radius: 12px; font-size: 13.5px; font-weight: 700; cursor: pointer; }
    .tab.active { border-color: var(--coral); background: rgba(255,82,56,0.16); }
    .stage { display: grid; grid-template-columns: minmax(300px, 410px) 1fr; gap: 24px; align-items: center; }
    @media (max-width: 780px) { .stage { grid-template-columns: 1fr; } }
    .phone { width: 100%; max-width: 390px; height: 690px; margin: 0 auto; border-radius: 34px; border: 8px solid #1e2638; overflow: hidden; background: #07090e; box-shadow: 0 24px 60px rgba(0,0,0,0.6); }
    iframe { width: 100%; height: 100%; border: 0; display: block; }
    .info { background: var(--card); border: 1px solid var(--border); border-radius: 18px; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
    .kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.1em; color: var(--coral); text-transform: uppercase; }
    .info h2 { font-size: 20px; letter-spacing: -0.02em; }
    .info p, .info li { color: var(--dim); font-size: 14px; line-height: 1.6; }
    .info ul { padding-left: 18px; display: grid; gap: 6px; }
    .links { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }
    .btn { padding: 10px 15px; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none; }
    .btn-primary { background: var(--coral); color: #fff; }
    .btn-ghost { border: 1px solid var(--border); color: var(--ink); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <a class="brand" href="/"><img src="/brand/gibol-favicon.svg" alt="Gibol" /><span>Gibol · Interactive Playables</span></a>
      <a class="cta-top" href="/">Buka Arena Penuh →</a>
    </header>
    <h1>Gibol v3.0 Floodlight — Mini-Arena Interaktif</h1>
    <p class="lead">Coba langsung 2 pengalaman interaktif Gibol dalam 15 detik sebelum masuk ke grup WhatsApp temanmu. 100% gratis, murni adu akurasi skor.</p>
    <div class="tabs">
      <button class="tab active" id="t-a" onclick="pick('a')">Playable A · Mode Cepat 15 Detik</button>
      <button class="tab" id="t-b" onclick="pick('b')">Playable B · Studio Bagan Playoff M8</button>
    </div>
    <div class="stage">
      <div class="phone"><iframe id="frame" src="/play/a/index.html" title="Gibol Playable Preview"></iframe></div>
      <div class="info">
        <div class="kicker">KAS STUDIO · KAS-11 · HTML5 PLAYABLE SPEC</div>
        <h2 id="info-title">Playable A — Kunci 3 Big Match dalam 15 Detik</h2>
        <p id="info-desc">Rasakan cepatnya mengunci 3 skor pertandingan sekaligus dengan bintang Jagoan x2 dan ringkasan Tiket Story siap kirim ke WhatsApp.</p>
        <ul>
          <li>Ukuran paket ultra-ringan (&lt; 20 KB, 0 request eksternal di semua platform)</li>
          <li>Kompatibel penuh dengan Meta Reels/Stories, TikTok/Pangle, Google App Campaigns &amp; MRAID 2.0</li>
          <li>100% hiburan prediksi olahraga sosial · Dikelola oleh KAS Studio (Jakarta Selatan)</li>
        </ul>
        <div class="links">
          <a class="btn btn-primary" id="open-full" href="/play/a/index.html" target="_blank" rel="noopener">Buka Layar Penuh ↗</a>
          <a class="btn btn-ghost" href="/simulasi/M8-KO-2027">Coba Bagan 8-Tim Lengkap →</a>
        </div>
      </div>
    </div>
  </div>
  <script>
    function pick(k) {
      document.getElementById('frame').src = '/play/' + k + '/index.html';
      document.getElementById('open-full').href = '/play/' + k + '/index.html';
      document.getElementById('t-a').className = 'tab' + (k === 'a' ? ' active' : '');
      document.getElementById('t-b').className = 'tab' + (k === 'b' ? ' active' : '');
      document.getElementById('info-title').textContent = k === 'a'
        ? 'Playable A — Kunci 3 Big Match dalam 15 Detik'
        : 'Playable B — Studio Bagan Playoff M8 & UCL';
      document.getElementById('info-desc').textContent = k === 'a'
        ? 'Rasakan cepatnya mengunci 3 skor pertandingan sekaligus dengan bintang Jagoan x2 dan ringkasan Tiket Story siap kirim ke WhatsApp.'
        : 'Ketuk pemenang Semifinal hingga Juara Grand Final dengan konektor bagan menyala otomatis atau tombol Acak Kejutan 1-tap.';
    }
  </script>
</body>
</html>`;
  fs.writeFileSync(path.join(WEB_PLAY, 'index.html'), hubHtml);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.table(summary);
console.log('✅ Built all 8 Gibol multi-network Playable Ad packages + live /play showcase!');
