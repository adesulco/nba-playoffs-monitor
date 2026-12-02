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
    const [official, { data: brackets }, { data: fixtures }, { data: grups }] = await Promise.all([
      readOfficialTopologyState(admin, competition),
      admin.from('brackets').select('id, status, points_cache').eq('competition', competition),
      admin
        .from('fixtures')
        .select('id, league, stage, matchday, home_team, away_team, home_score, away_score, outcome, kickoff_at, status')
        .eq('league', competition)
        .order('kickoff_at', { ascending: true })
        .limit(100),
      admin
        .from('leagues')
        .select('id, name, invite_code, competition, tier, owner_id')
        .order('id', { ascending: false })
        .limit(25),
    ]);

    const bRows = brackets || [];
    return res.status(200).json({
      ok: true,
      competition,
      official,
      stats: {
        total_brackets: bRows.length,
        locked_brackets: bRows.filter((b) => b.status === 'locked').length,
      },
      fixtures: fixtures || [],
      recent_grups: grups || [],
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
      : '#D92D1C';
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

  return res.status(400).json({ error: `Unknown sub_action '${body.sub_action}'` });
}
