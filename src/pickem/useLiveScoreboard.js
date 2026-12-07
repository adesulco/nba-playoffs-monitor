/**
 * useLiveScoreboard.js — Real-Time 25s Edge-Cached Live & Today Scoreboard Hook.
 *
 * Polls Gibol's Vercel CDN-cached ESPN scoreboard proxy (`/api/proxy/espn/...`, `s-maxage=20`)
 * across active global & regional leagues so `/` (Home Ticker) and `/skor` (Live Scores)
 * reflect live game clocks (`67'`, `HT`, `Q4 2:14`), real-time score changes, and today's
 * kickoffs without waiting for background Supabase cron intervals.
 */

import { useEffect, useMemo, useState } from 'react';

const POLL_INTERVAL_MS = 25_000;

export const LIVE_SCORE_FEEDS = [
  {
    id: 'ucl',
    leagueKey: 'UCL-LEAGUE-2026-27',
    sportKey: 'bola',
    label: { en: 'Champions League', id: 'Liga Champions' },
    shortLabel: 'UCL',
    path: '/api/proxy/espn/soccer/uefa.champions/scoreboard',
    maxAgeDays: 10,
  },
  {
    id: 'epl',
    leagueKey: 'EPL-2026-27',
    sportKey: 'bola',
    label: { en: 'Premier League', id: 'Liga Inggris' },
    shortLabel: 'EPL',
    path: '/api/proxy/espn/soccer/eng.1/scoreboard',
    maxAgeDays: 10,
  },
  {
    id: 'nba',
    leagueKey: 'NBA-2026-27',
    sportKey: 'basket',
    label: { en: 'NBA', id: 'NBA' },
    shortLabel: 'NBA',
    path: '/api/proxy/espn/basketball/nba/scoreboard',
    maxAgeDays: 5,
  },
  {
    id: 'liga1',
    leagueKey: 'LIGA1-2026-27',
    sportKey: 'bola',
    label: { en: 'Super League', id: 'Super League' },
    shortLabel: 'SL',
    path: '/api/proxy/espn/soccer/idn.1/scoreboard',
    maxAgeDays: 14,
  },
];

const NBA_TRICODE_NORM = {
  SA: 'SAS',
  NY: 'NYK',
  NO: 'NOP',
  GS: 'GSW',
  WSH: 'WAS',
  UTAH: 'UTA',
};

function normTricode(raw, sportKey) {
  const up = String(raw || 'TBD').trim().toUpperCase();
  if (sportKey === 'basket' && NBA_TRICODE_NORM[up]) return NBA_TRICODE_NORM[up];
  return up.slice(0, 4);
}

export function normalizeEspnEvents(payload, feed, nowMs = Date.now()) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  const maxPastMs = (feed.maxAgeDays || 10) * 86_400_000;
  const maxFutureMs = 14 * 86_400_000;
  const out = [];

  for (const ev of events) {
    const comp = ev?.competitions?.[0];
    const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
    const home = competitors.find((c) => c.homeAway === 'home') || competitors[0];
    const away = competitors.find((c) => c.homeAway === 'away') || competitors[1];
    if (!home || !away) continue;

    const kickoffIso = comp?.date || ev?.date;
    const kickoffMs = kickoffIso ? new Date(kickoffIso).getTime() : NaN;
    if (!Number.isFinite(kickoffMs)) continue;

    const stateRaw = ev?.status?.type?.state || comp?.status?.type?.state || 'pre';
    const state = stateRaw === 'in' ? 'live' : stateRaw === 'post' ? 'final' : 'scheduled';

    // Filter out stale off-season archive scoreboards (e.g. finished May 2026 Super League games)
    if (state === 'final' && nowMs - kickoffMs > maxPastMs) continue;
    if (state === 'scheduled' && kickoffMs - nowMs > maxFutureMs) continue;

    const homeCode = normTricode(home.team?.abbreviation, feed.sportKey);
    const awayCode = normTricode(away.team?.abbreviation, feed.sportKey);
    const homeName = home.team?.shortDisplayName || home.team?.displayName || homeCode;
    const awayName = away.team?.shortDisplayName || away.team?.displayName || awayCode;

    const parsedHomeScore = Number.parseInt(String(home.score ?? ''), 10);
    const parsedAwayScore = Number.parseInt(String(away.score ?? ''), 10);
    const hasScores = state !== 'scheduled' && Number.isFinite(parsedHomeScore) && Number.isFinite(parsedAwayScore);

    const shortDetail =
      ev?.status?.type?.shortDetail ||
      comp?.status?.type?.shortDetail ||
      (state === 'live' ? 'LIVE' : state === 'final' ? 'FT' : '');

    out.push({
      id: `${feed.id}:${ev.id}`,
      espnId: String(ev.id || ''),
      leagueKey: feed.leagueKey,
      leagueShort: feed.shortLabel,
      leagueLabel: feed.label,
      sportKey: feed.sportKey,
      state,
      clockLabel: shortDetail,
      kickoffAt: kickoffIso,
      kickoffMs,
      homeCode,
      homeName,
      awayCode,
      awayName,
      homeScore: hasScores ? parsedHomeScore : null,
      awayScore: hasScores ? parsedAwayScore : null,
    });
  }

  return out;
}

export function sortTickerGames(games, nowMs = Date.now()) {
  return [...games].sort((a, b) => {
    const rank = (g) => (g.state === 'live' ? 0 : g.state === 'scheduled' ? 1 : 2);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (a.state === 'scheduled') return a.kickoffMs - b.kickoffMs;
    if (a.state === 'final') return b.kickoffMs - a.kickoffMs;
    return Math.abs(a.kickoffMs - nowMs) - Math.abs(b.kickoffMs - nowMs);
  });
}

export default function useLiveScoreboard({ enabled = true } = {}) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    let cancelled = false;

    async function fetchAll() {
      try {
        const nowMs = Date.now();
        const settled = await Promise.allSettled(
          LIVE_SCORE_FEEDS.map(async (feed) => {
            const res = await fetch(feed.path, { headers: { accept: 'application/json' } });
            if (!res.ok) return [];
            const json = await res.json();
            return normalizeEspnEvents(json, feed, nowMs);
          })
        );
        if (cancelled) return;
        const merged = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
        setGames(sortTickerGames(merged, nowMs));
        setUpdatedAt(new Date().toISOString());
      } catch {
        // Keep last good snapshot on transient network hiccup
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchAll();
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchAll();
      }
    }, POLL_INTERVAL_MS);

    const onVis = () => {
      if (!document.hidden) fetchAll();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [enabled]);

  // Lookup map by `HOME:AWAY:YYYY-MM-DD` so SkorTab can overlay real-time clocks & scores onto DB fixtures.
  const overlayByMatchKey = useMemo(() => {
    const map = new Map();
    for (const g of games) {
      const day = String(g.kickoffAt || '').slice(0, 10);
      if (day) {
        map.set(`${g.homeCode}:${g.awayCode}:${day}`, g);
        map.set(`${g.homeName.toLowerCase()}:${g.awayName.toLowerCase()}:${day}`, g);
      }
    }
    return map;
  }, [games]);

  const liveCount = useMemo(() => games.filter((g) => g.state === 'live').length, [games]);

  return { games, liveCount, loading, updatedAt, overlayByMatchKey };
}
