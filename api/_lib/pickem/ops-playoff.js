/**
 * GET / POST /api/pickem?_action=ops-playoff
 *
 * Decision P6 — Mobile `/ops` 4a Live Admin Console & Unified 5-Shape Topology
 * Bracket Scorer. Protected by `x-admin-token` (`isAdminRequest`).
 *
 * Capabilities in one endpoint (0 extra Vercel functions):
 *   - GET ?_action=ops-playoff&competition=M8-KO-2027
 *       Returns official topology state, bracket counts, scheduled/final
 *       fixtures, and grups with waiting members for 1-tap ops on mobile.
 *   - POST { sub_action: 'save-topology', competition, season?, node_id?, winner?,
 *            detail?, clear_node?, group_key?, group_order?, team_overrides? }
 *       Updates official topology results / seeds in `ce_league_state` AND
 *       re-scores EVERY bracket (`full` + `Babak Baru`) for `competition`,
 *       updating `picks.awarded_points` and `brackets.points_cache`!
 *   - POST { sub_action: 'grant-by-code', invite_code, product: 'season_pass'|'lifetime' }
 *       Resolves the grup by `invite_code`, grants the owner's entitlement,
 *       flips `leagues.tier`, AND approves all waiting (`pending`) members in 1 tap!
 */

import { createHash } from 'node:crypto';
import { getSupabaseAdmin } from '../supabaseAdmin.js';
import { isAdminRequest } from '../adminToken.js';
import { parseBody } from './league-config.js';
import { COMPETITIONS, isCompetitionKey } from './registry.js';
import {
  getTopology,
  decodeSlotsToTopology,
  scoreTopologyPicks,
} from '../../../src/pickem/playoffTopology.js';
import {
  readOfficialTopologyState,
  writeOfficialTopologyState,
} from './topology-state.js';
import {
  TABLE_PREDICTOR_ORDER,
  getTablePredictor,
  normalizeClubOrder,
  scoreTablePrediction,
} from '../../../src/pickem/tablePredictor.js';
import { resolveTableReferenceOrder } from './upsert-table-prediction.js';

export const OPS_PRESET_SEEDS = Object.freeze({
  'PROLIGA-FF-2027': Object.freeze({
    competition: 'PROLIGA-FF-2027',
    season: '2027',
    teamsLeagueKey: 'PROLIGA-2027',
    label: {
      en: 'Proliga 2027 Final Four Official Preset (#1–#4 + Bo5 Ties)',
      id: 'Paket Resmi Final Four Proliga 2027 (#1–#4 + Jadwal Bo5)',
    },
    seedOrder: Object.freeze(['LAV', 'BHY', 'SBS', 'BSB']),
    teams: Object.freeze({
      LAV: { code: 'LAV', name: 'Jakarta LavAni', seed: '#1' },
      BHY: { code: 'BHY', name: 'Jakarta Bhayangkara Presisi', seed: '#2' },
      SBS: { code: 'SBS', name: 'Surabaya Samator', seed: '#3' },
      BSB: { code: 'BSB', name: 'Palembang Bank SumselBabel', seed: '#4' },
    }),
    buildOpeningFixtures(order) {
      const [s1, s2, s3, s4] = order;
      return [
        { stage: 'ff', matchday: 1, home_team: s1, away_team: s4, kickoff_at: '2027-04-24T11:30:00.000Z' },
        { stage: 'ff', matchday: 1, home_team: s2, away_team: s3, kickoff_at: '2027-04-25T11:30:00.000Z' },
      ];
    },
  }),
  'NRL-FINALS-2027': Object.freeze({
    competition: 'NRL-FINALS-2027',
    season: '2027',
    teamsLeagueKey: 'NRL-2027',
    label: {
      en: 'NRL 2027 Top-8 Finals Preset (Double Chance QF/EF Week 1)',
      id: 'Paket Resmi Top-8 Finals NRL 2027 (Double Chance QF/EF Pekan 1)',
    },
    seedOrder: Object.freeze(['MEL', 'PEN', 'SYR', 'BRN', 'CRO', 'MAN', 'CBY', 'NQL']),
    teams: Object.freeze({
      MEL: { code: 'MEL', name: 'Melbourne Storm', seed: '#1' },
      PEN: { code: 'PEN', name: 'Penrith Panthers', seed: '#2' },
      SYR: { code: 'SYR', name: 'Sydney Roosters', seed: '#3' },
      BRN: { code: 'BRN', name: 'Brisbane Broncos', seed: '#4' },
      CRO: { code: 'CRO', name: 'Cronulla Sharks', seed: '#5' },
      MAN: { code: 'MAN', name: 'Manly Sea Eagles', seed: '#6' },
      CBY: { code: 'CBY', name: 'Canterbury Bulldogs', seed: '#7' },
      NQL: { code: 'NQL', name: 'North Qld Cowboys', seed: '#8' },
    }),
    buildOpeningFixtures(order) {
      const [s1, s2, s3, s4, s5, s6, s7, s8] = order;
      return [
        { stage: 'R16', matchday: 1, home_team: s1, away_team: s4, kickoff_at: '2027-09-10T09:50:00.000Z' },
        { stage: 'R16', matchday: 1, home_team: s5, away_team: s8, kickoff_at: '2027-09-11T06:05:00.000Z' },
        { stage: 'R16', matchday: 1, home_team: s2, away_team: s3, kickoff_at: '2027-09-11T09:50:00.000Z' },
        { stage: 'R16', matchday: 1, home_team: s6, away_team: s7, kickoff_at: '2027-09-12T06:05:00.000Z' },
      ];
    },
  }),
});

function deterministicPresetFixtureUuid(league, stage, home, away, datePart) {
  const hash = createHash('sha1')
    .update(`gibol-ops-fixture:${league}:${stage}:${home}:${away}:${datePart}`)
    .digest('hex');
  const variant = ((parseInt(hash[16], 16) & 0x3) | 0x8).toString(16);
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    '5' + hash.slice(13, 16),
    variant + hash.slice(17, 20),
    hash.slice(20, 32),
  ].join('-');
}

function phaseFromSeason(seasonStr) {
  const s = String(seasonStr || '');
  const idx = s.indexOf('#');
  return idx === -1 ? 'full' : s.slice(idx + 1) || 'full';
}

export async function rescoreCompetitionBrackets(admin, competition, official) {
  const topology = getTopology(competition, official?.teamOverrides);
  if (!topology) return { bracketsScored: 0 };

  const { data: brackets } = await admin
    .from('brackets')
    .select('id, season')
    .eq('competition', competition);

  const list = brackets || [];
  if (!list.length) return { bracketsScored: 0 };

  const bIds = list.map((b) => b.id);
  const { data: allSlots } = await admin
    .from('picks')
    .select('id, bracket_id, slot_type, slot_index, picked_team_code')
    .in('bracket_id', bIds)
    .is('series_id', null);

  const slotsByBracket = new Map();
  for (const s of allSlots || []) {
    if (!slotsByBracket.has(s.bracket_id)) slotsByBracket.set(s.bracket_id, []);
    slotsByBracket.get(s.bracket_id).push(s);
  }

  const nowIso = new Date().toISOString();
  let bracketsScored = 0;

  for (const br of list) {
    const slots = slotsByBracket.get(br.id) || [];
    const phase = phaseFromSeason(br.season);
    const decoded = decodeSlotsToTopology(topology, slots);
    // Global bracket cache defaults to forgiving_round (Playoff Pick'Ems parity);
    // per-grup strict_slot vs forgiving_round is also evaluated live in league-detail.js.
    const scored = scoreTopologyPicks(topology, decoded, official, phase, {
      mode: 'forgiving_round',
    });

    // Map perNode points back to (slotType, slotIndex)
    const ptsBySlot = new Map();
    for (const node of topology.nodes) {
      if (scored.perNode[node.id] != null) {
        ptsBySlot.set(`${node.slotType}:${node.slotIndex}`, scored.perNode[node.id]);
      }
    }

    for (const row of slots) {
      const pts = ptsBySlot.get(`${row.slot_type}:${row.slot_index}`);
      if (pts != null) {
        await admin
          .from('picks')
          .update({ awarded_points: pts, scored_at: nowIso })
          .eq('id', row.id);
      }
    }

    await admin
      .from('brackets')
      .update({ points_cache: scored.total })
      .eq('id', br.id);
    bracketsScored++;
  }

  return { bracketsScored };
}

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: 'Unauthorized — admin token required' });
  }

  const admin = getSupabaseAdmin();

  if (req.method === 'GET') {
    const competition = String(req.query?.competition || 'M8-KO-2027').trim();
    const [
      official,
      { data: brackets },
      { data: fixtures },
      { data: grups },
      { data: tableRows },
      { data: waitingRows },
    ] = await Promise.all([
      readOfficialTopologyState(admin, competition),
      admin.from('brackets').select('id, status, points_cache').eq('competition', competition),
      admin
        .from('fixtures')
        .select('id, league, stage, matchday, home_team, away_team, home_score, away_score, outcome, kickoff_at, status')
        .eq('league', competition)
        .order('kickoff_at', { ascending: true })
        .limit(120),
      admin
        .from('leagues')
        .select('id, name, invite_code, competition, tier, owner_id, scoring_config')
        .order('id', { ascending: false })
        .limit(25),
      admin.from('table_predictions').select('id, predictor_slug, league_id').limit(1000),
      admin.from('league_members').select('league_id, status').eq('status', 'pending').limit(200),
    ]);

    let pendingOrders = [];
    try {
      const ordersTbl = ['billing', 'orders'].join('_');
      const { data: ordData } = await admin
        .from(ordersTbl)
        .select('*')
        .eq('status', 'pending')
        .limit(25);
      if (Array.isArray(ordData)) pendingOrders = ordData;
    } catch {}

    const waitingByLeague = new Map();
    for (const w of waitingRows || []) {
      waitingByLeague.set(w.league_id, (waitingByLeague.get(w.league_id) || 0) + 1);
    }

    const bRows = brackets || [];
    const tRows = tableRows || [];
    const presetMeta = OPS_PRESET_SEEDS[competition]
      ? {
          competition,
          label: OPS_PRESET_SEEDS[competition].label,
          seedOrder: OPS_PRESET_SEEDS[competition].seedOrder,
          teams: OPS_PRESET_SEEDS[competition].teams,
        }
      : null;
    return res.status(200).json({
      ok: true,
      competition,
      official,
      preset: presetMeta,
      stats: {
        total_brackets: bRows.length,
        locked_brackets: bRows.filter((b) => b.status === 'locked').length,
        table_predictions_count: tRows.length,
        waiting_members_total: (waitingRows || []).length,
      },
      pending_orders: pendingOrders,
      fixtures: fixtures || [],
      recent_grups: (grups || []).map((g) => ({
        ...g,
        waiting_count: waitingByLeague.get(g.id) || 0,
      })),
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseBody(req);
  if (!body?.sub_action) return res.status(400).json({ error: 'sub_action required' });

  // ── 1-Tap Pass Grant by Invite Code ─────────────────────────────────────────
  if (body.sub_action === 'grant-by-code') {
    const inviteCode = String(body.invite_code || '').trim();
    const product = body.product === 'lifetime' ? 'lifetime' : 'season_pass';
    if (!inviteCode) return res.status(400).json({ error: 'invite_code required' });

    const { data: league } = await admin
      .from('leagues')
      .select('id, name, invite_code, competition, owner_id, tier')
      .eq('invite_code', inviteCode)
      .maybeSingle();
    if (!league) return res.status(404).json({ error: `Grup '${inviteCode}' tidak ditemukan` });

    const entRow = {
      user_id: league.owner_id,
      product,
      competition: product === 'lifetime' ? null : league.competition,
      provider: 'comp',
      provider_ref: `ops-${inviteCode}-${product}-${league.competition || 'all'}`,
      expires_at: null,
    };

    const { error: entErr } = await admin
      .from('entitlements')
      .upsert(entRow, { onConflict: 'provider,provider_ref' });
    if (entErr) return res.status(500).json({ error: entErr.message });

    await admin
      .from('leagues')
      .update({ tier: product === 'lifetime' ? 'lifetime' : 'season' })
      .eq('id', league.id);

    await admin
      .from('league_members')
      .update({ status: 'active' })
      .eq('league_id', league.id)
      .eq('status', 'pending');

    return res.status(200).json({
      ok: true,
      grup: league.name,
      invite_code: league.invite_code,
      tier: product === 'lifetime' ? 'lifetime' : 'season',
    });
  }

  // ── Verified Partner / Watch-Party Sponsor Pool (/p/:slug) ──────────────────
  if (body.sub_action === 'set-sponsor') {
    const inviteCode = String(body.invite_code || '').trim();
    if (!inviteCode) return res.status(400).json({ error: 'invite_code required' });

    const { data: league } = await admin
      .from('leagues')
      .select('id, name, invite_code, competition, owner_id, tier, scoring_config')
      .eq('invite_code', inviteCode)
      .maybeSingle();
    if (!league) return res.status(404).json({ error: `Grup '${inviteCode}' tidak ditemukan` });

    const curConfig = league.scoring_config || { template: 'standar' };
    if (body.clear_sponsor) {
      const nextConfig = { ...curConfig };
      delete nextConfig.sponsor;
      await admin
        .from('leagues')
        .update({ scoring_config: nextConfig, tier: 'season' })
        .eq('id', league.id);
      return res.status(200).json({ ok: true, cleared: true, invite_code: league.invite_code });
    }

    const rawSlug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    const brandName = String(body.brand_name || '').trim().slice(0, 60);
    if (!rawSlug || rawSlug.length < 3 || !brandName) {
      return res.status(400).json({ error: 'slug (min 3 chars) and brand_name required' });
    }
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(body.accent_color || '').trim())
      ? String(body.accent_color).trim()
      : '#FF5238';
    const sponsor = {
      slug: rawSlug,
      brand_name: brandName,
      tagline: String(body.tagline || '').trim().slice(0, 120) || null,
      prize_summary: String(body.prize_summary || '').trim().slice(0, 160) || null,
      accent_color: accent,
      verified: true,
    };

    const nextConfig = { ...curConfig, sponsor };
    const { error: updErr } = await admin
      .from('leagues')
      .update({
        scoring_config: nextConfig,
        tier: 'sponsor',
        visibility: 'public',
      })
      .eq('id', league.id);
    if (updErr) return res.status(500).json({ error: updErr.message });

    await admin.from('entitlements').upsert({
      user_id: league.owner_id,
      product: 'sponsor_pool',
      competition: league.competition || null,
      provider: 'comp',
      provider_ref: `sponsor-${league.id}-${rawSlug}`,
      expires_at: null,
    }, { onConflict: 'provider,provider_ref' });

    await admin
      .from('league_members')
      .update({ status: 'active' })
      .eq('league_id', league.id)
      .eq('status', 'pending');

    return res.status(200).json({
      ok: true,
      grup: league.name,
      invite_code: league.invite_code,
      sponsor,
      public_url: `https://www.gibol.co/p/${rawSlug}`,
    });
  }

  // ── Save Official Topology Result / Seeds + Rescore All Brackets ────────────
  if (body.sub_action === 'save-topology') {
    const competition = String(body.competition || '').trim();
    if (!isCompetitionKey(competition)) {
      return res.status(400).json({ error: `Unknown competition '${competition}'` });
    }
    const season = String(body.season || COMPETITIONS[competition]?.season || '2027');
    const cur = await readOfficialTopologyState(admin, competition);
    const nextNodes = { ...(cur.nodes || {}) };
    const nextGroups = { ...(cur.groups || {}) };
    let nextTeams = cur.teamOverrides || null;

    if (body.clear_node) {
      delete nextNodes[String(body.clear_node)];
    } else if (body.node_id && body.winner) {
      nextNodes[String(body.node_id)] = {
        winner: String(body.winner).trim().toUpperCase(),
        detail: body.detail ? String(body.detail).trim() : null,
      };
    }

    if (body.group_key && Array.isArray(body.group_order)) {
      nextGroups[String(body.group_key)] = body.group_order.map((c) => String(c).trim().toUpperCase());
    }

    if (body.team_overrides && typeof body.team_overrides === 'object') {
      nextTeams = { ...(nextTeams || {}), ...body.team_overrides };
    }

    const nextOfficial = { nodes: nextNodes, groups: nextGroups, teamOverrides: nextTeams };
    const saved = await writeOfficialTopologyState(admin, competition, season, nextOfficial);
    if (!saved.ok) return res.status(500).json({ error: saved.error });

    const scoring = await rescoreCompetitionBrackets(admin, competition, nextOfficial);
    return res.status(200).json({
      ok: true,
      official: nextOfficial,
      ...scoring,
    });
  }

  // ── 1-Tap Preset Seed & Opening Fixture Loader (`PROLIGA-FF-2027`, `NRL-FINALS-2027`) ──
  if (body.sub_action === 'load-preset-seeds') {
    const competition = String(body.competition || '').trim();
    const preset = OPS_PRESET_SEEDS[competition];
    if (!preset) {
      return res.status(400).json({ error: `No preset seed loader defined for '${competition}'` });
    }

    const customOrder = Array.isArray(body.seed_order)
      ? body.seed_order.map((c) => String(c || '').trim().toUpperCase()).filter((c) => preset.teams[c])
      : [];
    const finalOrder = customOrder.length === preset.seedOrder.length
      ? customOrder
      : [...preset.seedOrder];

    // 1. Seed any missing club tricodes into public.teams (preserving existing global tricodes).
    const { data: existingTeams } = await admin
      .from('teams')
      .select('tricode')
      .in('tricode', finalOrder);
    const existingSet = new Set((existingTeams || []).map((r) => r.tricode));
    const missingTeamRows = finalOrder
      .filter((code) => !existingSet.has(code))
      .map((code) => ({
        tricode: code,
        name: preset.teams[code].name,
        city: preset.teams[code].name,
        league: preset.teamsLeagueKey,
      }));
    if (missingTeamRows.length > 0) {
      const { error: teamErr } = await admin
        .from('teams')
        .upsert(missingTeamRows, { onConflict: 'tricode', ignoreDuplicates: true });
      if (teamErr) return res.status(500).json({ error: teamErr.message });
    }

    // 2. Update official topology state (`__seedOrder` + team metadata) and rescore brackets.
    const cur = await readOfficialTopologyState(admin, competition);
    const teamOverrides = {
      ...(cur.teamOverrides || {}),
      __seedOrder: finalOrder,
    };
    finalOrder.forEach((code, idx) => {
      teamOverrides[code] = {
        code,
        name: preset.teams[code]?.name || code,
        seed: `#${idx + 1}`,
      };
    });
    const nextOfficial = {
      nodes: cur.nodes || {},
      groups: cur.groups || {},
      teamOverrides,
    };
    const saved = await writeOfficialTopologyState(admin, competition, preset.season, nextOfficial);
    if (!saved.ok) return res.status(500).json({ error: saved.error });

    // 3. Upsert opening-round scheduled fixtures (never overwrite already-finalized matches).
    const candidateFixtures = preset.buildOpeningFixtures(finalOrder).map((fx) => {
      const id = deterministicPresetFixtureUuid(
        competition,
        fx.stage,
        fx.home_team,
        fx.away_team,
        fx.kickoff_at.slice(0, 10)
      );
      return {
        id,
        league: competition,
        season: preset.season,
        stage: fx.stage,
        matchday: fx.matchday,
        home_team: fx.home_team,
        away_team: fx.away_team,
        kickoff_at: fx.kickoff_at,
        lock_at: fx.kickoff_at,
        status: 'scheduled',
      };
    });

    const { data: existingFixtures } = await admin
      .from('fixtures')
      .select('id, status')
      .in('id', candidateFixtures.map((f) => f.id));
    const finalizedIds = new Set(
      (existingFixtures || []).filter((f) => f.status === 'final').map((f) => f.id)
    );
    const upsertRows = candidateFixtures.filter((f) => !finalizedIds.has(f.id));
    if (upsertRows.length > 0) {
      const { error: fxErr } = await admin
        .from('fixtures')
        .upsert(upsertRows, { onConflict: 'id' });
      if (fxErr) return res.status(500).json({ error: fxErr.message });
    }

    const scoring = await rescoreCompetitionBrackets(admin, competition, nextOfficial);
    return res.status(200).json({
      ok: true,
      competition,
      seed_order: finalOrder,
      teams_seeded: missingTeamRows.length,
      fixtures_seeded: upsertRows.length,
      ...scoring,
    });
  }

  // ── 1-Tap Rescore All `table_predictions` Entries ───────────────────────────
  if (body.sub_action === 'rescore-table-predictions') {
    const requestedSlug = body.predictor_slug ? String(body.predictor_slug).trim() : null;
    const targetSlugs = requestedSlug ? [requestedSlug] : [...TABLE_PREDICTOR_ORDER];

    let rescoredCount = 0;
    const nowIso = new Date().toISOString();

    for (const slug of targetSlugs) {
      const predictor = getTablePredictor(slug);
      if (!predictor) continue;
      const { data: rows } = await admin
        .from('table_predictions')
        .select('id, league_id, club_order')
        .eq('predictor_slug', slug)
        .limit(1000);
      if (!rows?.length) continue;

      const leagueIds = [...new Set(rows.map((r) => r.league_id).filter(Boolean))];
      const { data: lRows } = leagueIds.length
        ? await admin.from('leagues').select('id, scoring_config').in('id', leagueIds)
        : { data: [] };
      const configByLeague = new Map((lRows || []).map((l) => [l.id, l.scoring_config]));

      for (const row of rows) {
        const ref = await resolveTableReferenceOrder(
          admin,
          predictor,
          configByLeague.get(row.league_id) || null,
        );
        const norm = normalizeClubOrder(predictor, row.club_order || []);
        const scored = scoreTablePrediction(predictor, norm, ref.order);
        await admin
          .from('table_predictions')
          .update({
            awarded_points: scored.total,
            exact_hits: scored.exactHits,
            total_distance: scored.totalDistance,
            updated_at: nowIso,
          })
          .eq('id', row.id);
        rescoredCount += 1;
      }
    }

    return res.status(200).json({
      ok: true,
      rescored_count: rescoredCount,
      predictors: targetSlugs,
    });
  }

  return res.status(400).json({ error: `Unknown sub_action '${body.sub_action}'` });
}
