/**
 * GET /api/pickem?_action=league-detail&code=<invite_code>
 * GET /api/pickem?_action=league-detail&id=<league_id>
 */
import { getSupabaseAdmin, getUserFromAuthHeader } from '../supabaseAdmin.js';
import {
  getTopology,
  decodeSlotsToTopology,
  summarizeTopologyState,
  computeMaxAlivePoints,
} from '../../../src/pickem/playoffTopology.js';
import { readOfficialTopologyState } from './topology-state.js';
import { computeGrupRoundAwards, compareGrupMembers } from './superbru-awards.js';
import { computeFixtureConsensus } from './fixture-consensus.js';
import { COMPETITIONS } from '../../../src/pickem/competitions.js';

function phaseFromSeason(seasonStr) {
  const s = String(seasonStr || '');
  const idx = s.indexOf('#');
  return idx === -1 ? 'full' : s.slice(idx + 1) || 'full';
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const code = String(req.query?.code || '').trim();
  const id = String(req.query?.id || '').trim();
  const slug = String(req.query?.slug || '').trim().toLowerCase();
  if (!code && !id && !slug) return res.status(400).json({ error: 'code, id, or slug required' });

  const admin = getSupabaseAdmin();
  const selectCols = 'id, name, invite_code, competition, late_join_policy, scoring_config, max_members, tier, owner_id, description, enabled_modes';
  let league = null;
  if (slug) {
    const { data: bySponsor } = await admin
      .from('leagues')
      .select(selectCols)
      .filter('scoring_config->sponsor->>slug', 'eq', slug)
      .maybeSingle();
    league = bySponsor || null;
    if (!league) {
      const { data: byCode } = await admin
        .from('leagues')
        .select(selectCols)
        .eq('invite_code', String(req.query?.slug || '').trim())
        .maybeSingle();
      league = byCode || null;
    }
  } else {
    let q = admin.from('leagues').select(selectCols);
    q = code ? q.eq('invite_code', code) : q.eq('id', id);
    const { data } = await q.maybeSingle();
    league = data || null;
  }
  if (!league) return res.status(404).json({ error: 'League not found' });

  const official = await readOfficialTopologyState(admin, league.competition);
  const topology = getTopology(league.competition, official.teamOverrides);
  const hasOfficialResults =
    Object.keys(official.nodes || {}).length > 0 ||
    Object.keys(official.groups || {}).length > 0;
  const lockPassed = topology?.lockAt ? Date.now() >= new Date(topology.lockAt).getTime() : false;
  const canRevealBrackets = !!topology && (lockPassed || hasOfficialResults);

  let currentMatchday = null;
  const pickedSet = new Set();
  if (league.competition) {
    const { data: openFx } = await admin
      .from('fixtures')
      .select('matchday')
      .eq('league', league.competition)
      .gt('lock_at', new Date().toISOString())
      .order('matchday', { ascending: true })
      .limit(1);
    currentMatchday = openFx?.[0]?.matchday ?? null;
    if (currentMatchday != null) {
      const { data: picks } = await admin
        .from('predictions')
        .select('user_id')
        .eq('league', league.competition)
        .eq('matchday', currentMatchday);
      for (const p of picks || []) pickedSet.add(p.user_id);
    }
  }

  const { data: members, error } = await admin
    .from('league_members')
    .select('user_id, points_cache, exact_count_cache, status, managed_by')
    .eq('league_id', league.id);
  if (error) return res.status(400).json({ error: error.message });

  const activeMemberIds = (members || []).filter((m) => m.status !== 'removed' && m.status !== 'pending').map((m) => m.user_id);
  const memberIds = (members || []).map((m) => m.user_id);
  const nicknameById = new Map();
  const nyarisById = new Map();
  const bestBracketByUser = new Map();
  let roundAwards = { byUser: new Map(), round_history: [], latest_round_cap: null };
  let finalizedFixturesAll = [];
  let memberPredictionsAll = [];

  if (memberIds.length) {
    const queries = [
      admin.from('profiles').select('id, nickname').in('id', memberIds),
      admin.from('leaderboard_league').select('user_id, nyaris_count').eq('league_id', league.id),
      league.competition
        ? admin
            .from('brackets')
            .select('id, user_id, status, competition, season, points_cache, locked_at, created_at')
            .eq('competition', league.competition)
            .in('user_id', memberIds)
            .order('points_cache', { ascending: false })
        : Promise.resolve({ data: [] }),
      league.competition
        ? admin
            .from('fixtures')
            .select('id, matchday, status, home_team, away_team, home_score, away_score, outcome')
            .eq('league', league.competition)
            .limit(1000)
        : Promise.resolve({ data: [] }),
      league.competition
        ? admin
            .from('predictions')
            .select('user_id, fixture_id, matchday, picked_outcome, picked_home, picked_away, awarded_points, created_at')
            .eq('league', league.competition)
            .in('user_id', memberIds)
            .limit(5000)
        : Promise.resolve({ data: [] }),
    ];
    const [{ data: profs }, { data: boardRows }, { data: bracketRows }, { data: compFixtures }, { data: compPredictions }] = await Promise.all(queries);
    for (const p of profs || []) nicknameById.set(p.id, p.nickname);
    for (const r of boardRows || []) nyarisById.set(r.user_id, Number(r.nyaris_count) || 0);

    roundAwards = computeGrupRoundAwards(compPredictions || [], compFixtures || [], activeMemberIds);
    finalizedFixturesAll = (compFixtures || []).filter((f) => f && f.status === 'final' && f.outcome);
    memberPredictionsAll = compPredictions || [];

    const bList = bracketRows || [];
    if (bList.length) {
      const bIds = bList.map((b) => b.id);
      const { data: slotRows } = await admin
        .from('picks')
        .select('bracket_id, slot_type, slot_index, picked_team_code, awarded_points')
        .in('bracket_id', bIds)
        .is('series_id', null);
      const slotsByBracket = new Map();
      for (const s of slotRows || []) {
        if (!slotsByBracket.has(s.bracket_id)) slotsByBracket.set(s.bracket_id, []);
        slotsByBracket.get(s.bracket_id).push(s);
      }
      for (const b of bList) {
        const slots = slotsByBracket.get(b.id) || [];
        const prev = bestBracketByUser.get(b.user_id);
        if (
          !prev ||
          (b.points_cache ?? 0) > (prev.bracket.points_cache ?? 0) ||
          (b.status === 'locked' && prev.bracket.status !== 'locked' && (b.points_cache ?? 0) >= (prev.bracket.points_cache ?? 0))
        ) {
          bestBracketByUser.set(b.user_id, {
            bracket: b,
            slots,
            phase: phaseFromSeason(b.season),
          });
        }
      }
    }
  }

  const bracketNudgeMode = currentMatchday == null && !!topology && !lockPassed;
  const bracketScoringMode =
    league.scoring_config?.bracket_scoring_mode === 'strict_slot' ? 'strict_slot' : 'forgiving_round';
  const consensusCounts = new Map();

  const rows = (members || [])
    .filter((m) => m.status !== 'removed')
    .map((m) => {
      const matchPts = m.points_cache ?? 0;
      const bEntry = bestBracketByUser.get(m.user_id) || null;
      const hasBracket = !!(bEntry && (bEntry.bracket.status === 'locked' || bEntry.slots.length > 0));
      const bracketLocked = bEntry?.bracket?.status === 'locked';
      const awardMeta = roundAwards.byUser.get(m.user_id) || {
        round_caps: 0,
        margin_distance_avg: null,
        margin_picks_count: 0,
      };

      let bracketPts = bEntry?.bracket?.points_cache ?? 0;
      let championPick = null;
      let maxAliveBracketPts = bracketPts;

      if (topology && bEntry && bEntry.slots.length > 0) {
        const decoded = decodeSlotsToTopology(topology, bEntry.slots);
        const sum = summarizeTopologyState(topology, decoded, bEntry.phase);
        const alive = computeMaxAlivePoints(topology, decoded, official, bEntry.phase, {
          mode: bracketScoringMode,
        });
        if (hasOfficialResults) {
          bracketPts = alive.earnedPoints;
        }
        maxAliveBracketPts = alive.maxAlivePoints;
        if (canRevealBrackets && sum.champion) {
          championPick = { code: sum.champion.code, name: sum.champion.name };
          const cur = consensusCounts.get(sum.champion.code) || {
            code: sum.champion.code,
            name: sum.champion.name,
            count: 0,
          };
          cur.count += 1;
          consensusCounts.set(sum.champion.code, cur);
        }
      }

      const totalPts = matchPts + bracketPts;
      return {
        user_id: m.user_id,
        display_name: nicknameById.get(m.user_id) || `Pemain ${String(m.user_id).slice(0, 4)}`,
        points: totalPts,
        match_points: matchPts,
        bracket_points: bracketPts,
        max_alive_points: canRevealBrackets ? matchPts + maxAliveBracketPts : null,
        champion_pick: championPick,
        has_bracket: hasBracket,
        bracket_locked: !!bracketLocked,
        exact_count: m.exact_count_cache ?? 0,
        nyaris_count: nyarisById.get(m.user_id) ?? 0,
        round_caps: awardMeta.round_caps ?? 0,
        margin_distance_avg: awardMeta.margin_distance_avg ?? null,
        status: m.status || 'active',
        is_owner: m.user_id === league.owner_id,
        is_managed: !!m.managed_by,
        picked_current_matchday: bracketNudgeMode ? hasBracket : pickedSet.has(m.user_id),
      };
    })
    .sort(compareGrupMembers);

  const memberCount = rows.filter((r) => r.status === 'active').length;
  const pendingCount = rows.filter((r) => r.status === 'pending').length;
  const championConsensus = [...consensusCounts.values()].sort((a, b) => b.count - a.count);
  const trophies = Array.isArray(league.scoring_config?.trophies) ? league.scoring_config.trophies : [];
  const sponsor = league.scoring_config?.sponsor?.slug ? league.scoring_config.sponsor : null;
  const latestRoundCap = roundAwards.latest_round_cap
    ? {
        ...roundAwards.latest_round_cap,
        winner_names: roundAwards.latest_round_cap.user_ids.map(
          (uid) => nicknameById.get(uid) || `Pemain ${String(uid).slice(0, 4)}`,
        ),
      }
    : null;

  // Wave A5: Sharpest TDM margin predictor + `< 25%` `⚡ ×1.5` Underdog hits for Rekap Pekan WA.
  const activeRows = rows.filter((r) => r.status === 'active');
  const tdmCandidates = activeRows
    .filter((r) => r.margin_distance_avg != null)
    .sort((a, b) => a.margin_distance_avg - b.margin_distance_avg || b.points - a.points);
  const sharpestTdm = tdmCandidates[0]
    ? {
        user_id: tdmCandidates[0].user_id,
        display_name: tdmCandidates[0].display_name,
        margin_distance_avg: tdmCandidates[0].margin_distance_avg,
      }
    : null;

  const recapMatchday =
    latestRoundCap?.matchday ??
    (finalizedFixturesAll.length > 0
      ? Math.max(...finalizedFixturesAll.map((f) => Number(f.matchday) || 0))
      : null);

  const underdogHits = [];
  if (recapMatchday != null && finalizedFixturesAll.length > 0 && activeMemberIds.length > 0) {
    const targetFinals = finalizedFixturesAll.filter(
      (f) => Number(f.matchday) === Number(recapMatchday)
    );
    const targetIds = targetFinals.map((f) => f.id);
    if (targetIds.length > 0) {
      const { data: crowdPreds } = await admin
        .from('predictions')
        .select('fixture_id, picked_outcome')
        .in('fixture_id', targetIds)
        .limit(5000);
      const predsByFx = new Map();
      for (const cp of crowdPreds || []) {
        if (!predsByFx.has(cp.fixture_id)) predsByFx.set(cp.fixture_id, []);
        predsByFx.get(cp.fixture_id).push(cp);
      }
      const compMeta = COMPETITIONS[league.competition];
      const allowDraw = !compMeta || compMeta.sport === 'football';
      const activeSet = new Set(activeMemberIds);

      for (const fx of targetFinals) {
        const cons = computeFixtureConsensus(predsByFx.get(fx.id) || [], { allowDraw });
        const winOut = cons.outcomes?.[fx.outcome];
        if (!winOut?.is_underdog) continue;
        const pickedTeam =
          fx.outcome === 'H' ? fx.home_team : fx.outcome === 'A' ? fx.away_team : 'SERI';
        for (const mp of memberPredictionsAll) {
          if (mp.fixture_id === fx.id && mp.picked_outcome === fx.outcome && activeSet.has(mp.user_id)) {
            underdogHits.push({
              user_id: mp.user_id,
              display_name: nicknameById.get(mp.user_id) || `Pemain ${String(mp.user_id).slice(0, 4)}`,
              fixture_id: fx.id,
              match_label: `${fx.home_team} vs ${fx.away_team}`,
              picked_team: pickedTeam,
              pct: winOut.pct,
            });
          }
        }
      }
    }
  }

  const weeklyRecap = {
    matchday: recapMatchday,
    topi_pekan: latestRoundCap,
    sharpest_tdm: sharpestTdm,
    underdog_hits: underdogHits,
  };

  let exposeCode = !!code || !!slug;
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!exposeCode && authHeader) {
    const caller = await getUserFromAuthHeader(authHeader);
    if (caller && (caller.id === league.owner_id || rows.some((r) => r.user_id === caller.id && r.status === 'active'))) {
      exposeCode = true;
    }
  }
  if (!exposeCode) delete league.invite_code;

  res.setHeader('Cache-Control', authHeader ? 'private, no-store' : 'public, max-age=15, s-maxage=30');
  return res.status(200).json({
    ok: true,
    league: {
      ...league,
      member_count: memberCount,
      pending_count: pendingCount,
      current_matchday: currentMatchday,
      bracket_nudge_mode: bracketNudgeMode,
      bracket_scoring_mode: bracketScoringMode,
      can_reveal_brackets: canRevealBrackets,
      bracket_lock_at: topology?.lockAt || null,
      champion_consensus: championConsensus,
      latest_round_cap: latestRoundCap,
      weekly_recap: weeklyRecap,
      trophies,
      sponsor,
    },
    members: rows,
  });
}
