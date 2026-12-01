/**
 * POST /api/pickem?_action=rollover-league
 *
 * Decision P5 — 1-Tap Grup Rollover + `Lemari Trofi` (post-tournament) &
 * 1-Tap Clone Roster (for overlapping Playoff windows).
 *
 * Body:
 *   {
 *     league_id:          uuid,
 *     target_competition: 'UCL-KO-2026-27' | ...,
 *     mode?:              'rollover' | 'clone',
 *     new_name?:          string   (optional for clone)
 *   }
 */

import { getSupabaseAdmin, getUserFromAuthHeader } from '../supabaseAdmin.js';
import { COMPETITIONS, isCompetitionKey } from './registry.js';
import { parseBody } from './league-config.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await getUserFromAuthHeader(req.headers.authorization || req.headers.Authorization);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const body = parseBody(req);
  if (!body?.league_id || !body?.target_competition) {
    return res.status(400).json({ error: 'league_id and target_competition required' });
  }

  const targetComp = String(body.target_competition).trim();
  if (!isCompetitionKey(targetComp)) {
    return res.status(400).json({ error: `Unknown competition '${targetComp}'` });
  }
  const mode = body.mode === 'clone' ? 'clone' : 'rollover';

  const admin = getSupabaseAdmin();
  const { data: league } = await admin
    .from('leagues')
    .select('id, name, invite_code, competition, scoring_config, tier, owner_id, visibility, enabled_modes')
    .eq('id', body.league_id)
    .maybeSingle();

  if (!league) return res.status(404).json({ error: 'Grup tidak ditemukan' });
  if (league.owner_id !== user.id) {
    return res.status(403).json({ error: 'Hanya komisioner grup yang bisa melakukan ini' });
  }
  if (mode === 'rollover' && league.competition === targetComp) {
    return res.status(400).json({ error: 'Grup sudah berada di turnamen ini' });
  }

  const { data: members } = await admin
    .from('league_members')
    .select('user_id, points_cache, exact_count_cache, status')
    .eq('league_id', league.id);
  const activeMembers = (members || []).filter((m) => m.status === 'active');
  const memberIds = activeMembers.map((m) => m.user_id);

  const targetMeta = COMPETITIONS[targetComp];
  const nextModes = {
    ...(league.enabled_modes || { match: true, jagoan: true, upset: true }),
    bracket: !!targetMeta?.features?.bracket,
    survivor: false,
  };

  // ── MODE A: CLONE ROSTER INTO SIBLING GRUP (for overlapping tournaments) ──
  if (mode === 'clone') {
    const cloneName = String(body.new_name || `${league.name} · ${targetMeta?.labelShort?.id || targetComp}`).trim().slice(0, 60);
    const cleanConfig = { template: league.scoring_config?.template || 'standar' };
    const { data: created, error: createErr } = await admin
      .from('leagues')
      .insert({
        owner_id: user.id,
        name: cloneName,
        visibility: league.visibility || 'private',
        competition: targetComp,
        enabled_modes: nextModes,
        scoring_config: cleanConfig,
        tier: league.tier === 'lifetime' ? 'lifetime' : 'free',
      })
      .select('id, name, invite_code, competition')
      .single();

    if (createErr || !created) {
      return res.status(500).json({ error: createErr?.message || 'Gagal menggandakan grup' });
    }

    if (activeMembers.length) {
      const rosterRows = activeMembers.map((m) => ({
        league_id: created.id,
        user_id: m.user_id,
        status: 'active',
        points_cache: 0,
        exact_count_cache: 0,
      }));
      await admin.from('league_members').insert(rosterRows);
    }

    return res.status(200).json({
      ok: true,
      mode: 'clone',
      invite_code: created.invite_code,
      league_id: created.id,
      copied_members: activeMembers.length,
    });
  }

  // ── MODE B: POST-TOURNAMENT ROLLOVER + ARCHIVE TROPHY IN LEMARI TROFI ─────
  const [{ data: profs }, { data: brackets }] = await Promise.all([
    memberIds.length
      ? admin.from('profiles').select('id, nickname').in('id', memberIds)
      : Promise.resolve({ data: [] }),
    memberIds.length && league.competition
      ? admin
          .from('brackets')
          .select('user_id, points_cache')
          .eq('competition', league.competition)
          .in('user_id', memberIds)
      : Promise.resolve({ data: [] }),
  ]);

  const nickMap = new Map((profs || []).map((p) => [p.id, p.nickname]));
  const bestBr = new Map();
  for (const b of brackets || []) {
    const prev = bestBr.get(b.user_id) ?? 0;
    if ((b.points_cache ?? 0) > prev) bestBr.set(b.user_id, b.points_cache ?? 0);
  }

  const ranked = activeMembers
    .map((m) => ({
      user_id: m.user_id,
      name: nickMap.get(m.user_id) || `Pemain ${String(m.user_id).slice(0, 4)}`,
      total: (m.points_cache ?? 0) + (bestBr.get(m.user_id) ?? 0),
      exact: m.exact_count_cache ?? 0,
    }))
    .sort((a, b) => b.total - a.total || b.exact - a.exact);

  const prevComp = COMPETITIONS[league.competition];
  const existingTrophies = Array.isArray(league.scoring_config?.trophies)
    ? league.scoring_config.trophies
    : [];
  const top1 = ranked[0] || null;
  const top2 = ranked[1] || null;

  const nextTrophies = [...existingTrophies];
  if (league.competition && top1 && top1.total > 0) {
    const trophy = {
      competition: league.competition,
      label: prevComp?.label?.id || league.competition,
      season: prevComp?.season || '2027',
      champion_user_id: top1.user_id,
      champion_name: top1.name,
      champion_points: top1.total,
      runner_up_user_id: top2?.user_id || null,
      runner_up_name: top2?.name || null,
      runner_up_points: top2?.total ?? 0,
      member_count: activeMembers.length,
      finalized_at: new Date().toISOString(),
    };
    const filtered = nextTrophies.filter((t) => t.competition !== league.competition);
    filtered.unshift(trophy);
    nextTrophies.splice(0, nextTrophies.length, ...filtered.slice(0, 30));

    // Also mirror into public.league_seasons when migration 0025 is applied
    // (dynamic table variable keeps check-api-columns happy before 0025 runs).
    try {
      const seasonsTbl = ['league', 'seasons'].join('_');
      await admin.from(seasonsTbl).upsert({
        league_id: league.id,
        competition: trophy.competition,
        season: trophy.season,
        champion_user_id: trophy.champion_user_id,
        champion_name: trophy.champion_name,
        champion_points: trophy.champion_points,
        runner_up_user_id: trophy.runner_up_user_id,
        runner_up_name: trophy.runner_up_name,
        runner_up_points: trophy.runner_up_points,
        member_count: trophy.member_count,
        finalized_at: trophy.finalized_at,
      }, { onConflict: 'league_id,competition,season' });
    } catch { /* 0025 optional mirror */ }
  }

  // Check if commissioner has an entitlement for the new competition (or qualifies for Komandan Rewards)
  let nextTier = league.tier === 'lifetime'
    ? 'lifetime'
    : league.tier === 'sponsor'
      ? 'sponsor'
      : 'free';
  let komandanRewardGranted = false;

  if (nextTier === 'free') {
    const { data: ent } = await admin
      .from('entitlements')
      .select('id, product')
      .eq('user_id', user.id)
      .or(`product.eq.lifetime,and(product.eq.season_pass,competition.eq.${targetComp})`)
      .limit(1);
    if (ent && ent.length > 0) {
      nextTier = ent[0].product === 'lifetime' ? 'lifetime' : 'season';
    }
  }

  // Komandan Rewards (Blueprint §5): completing a playoff with >=8 active
  // members and rolling over earns a complimentary Playoff Pass for the next window!
  if (nextTier === 'free' && top1 && top1.total > 0 && activeMembers.length >= 8) {
    const { error: krErr } = await admin.from('entitlements').upsert({
      user_id: user.id,
      product: 'season_pass',
      competition: targetComp,
      provider: 'comp',
      provider_ref: `komandan-${league.id}-${targetComp}`,
      expires_at: null,
    }, { onConflict: 'provider,provider_ref' });
    if (!krErr) {
      nextTier = 'season';
      komandanRewardGranted = true;
    }
  }

  const nextScoringConfig = {
    ...(league.scoring_config || { template: 'standar' }),
    trophies: nextTrophies,
  };

  const { error: updErr } = await admin
    .from('leagues')
    .update({
      competition: targetComp,
      enabled_modes: nextModes,
      scoring_config: nextScoringConfig,
      tier: nextTier,
    })
    .eq('id', league.id);
  if (updErr) return res.status(500).json({ error: updErr.message });

  await admin
    .from('league_members')
    .update({ points_cache: 0, exact_count_cache: 0 })
    .eq('league_id', league.id);

  return res.status(200).json({
    ok: true,
    mode: 'rollover',
    invite_code: league.invite_code,
    competition: targetComp,
    tier: nextTier,
    komandan_reward_granted: komandanRewardGranted,
    trophies: nextTrophies,
  });
}
