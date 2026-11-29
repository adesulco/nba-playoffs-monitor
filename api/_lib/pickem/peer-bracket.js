/**
 * GET /api/pickem?_action=peer-bracket&code=<invite_code>&user_id=<uuid>
 *
 * Decision P2 — "Intip Bagan Teman" (Peer Bracket X-Ray).
 * Enforces anti-copying privacy: another member's bracket is strictly hidden
 * until `topology.lockAt` has passed (or an official result has been scored).
 * Inspecting your OWN row is always allowed.
 */

import { getSupabaseAdmin, getUserFromAuthHeader } from '../supabaseAdmin.js';
import { getTopology } from '../../../src/pickem/playoffTopology.js';
import { readOfficialTopologyState } from './topology-state.js';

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
  const targetUserId = String(req.query?.user_id || '').trim();
  if (!code || !targetUserId) {
    return res.status(400).json({ error: 'code and user_id required' });
  }

  const admin = getSupabaseAdmin();
  const { data: league } = await admin
    .from('leagues')
    .select('id, name, competition')
    .eq('invite_code', code)
    .maybeSingle();
  if (!league) return res.status(404).json({ error: 'Grup tidak ditemukan' });

  const { data: membership } = await admin
    .from('league_members')
    .select('user_id, status')
    .eq('league_id', league.id)
    .eq('user_id', targetUserId)
    .maybeSingle();
  if (!membership || membership.status === 'removed') {
    return res.status(404).json({ error: 'Anggota tidak ditemukan di grup ini' });
  }

  const official = await readOfficialTopologyState(admin, league.competition);
  const topology = getTopology(league.competition, official.teamOverrides);
  if (!topology) {
    return res.status(400).json({ error: 'Kompetisi ini tidak memakai bagan playoff' });
  }

  const caller = await getUserFromAuthHeader(req.headers.authorization || req.headers.Authorization);
  const isSelf = !!caller && caller.id === targetUserId;
  const hasOfficial =
    Object.keys(official.nodes || {}).length > 0 ||
    Object.keys(official.groups || {}).length > 0;
  const lockPassed = topology.lockAt ? Date.now() >= new Date(topology.lockAt).getTime() : false;

  if (!isSelf && !lockPassed && !hasOfficial) {
    return res.status(403).json({
      error: 'Bagan anggota lain baru terbuka setelah waktu lock agar tidak saling contek.',
      locked_until: topology.lockAt,
    });
  }

  const [{ data: profile }, { data: brackets }] = await Promise.all([
    admin.from('profiles').select('id, nickname').eq('id', targetUserId).maybeSingle(),
    admin
      .from('brackets')
      .select('id, user_id, status, competition, season, points_cache, locked_at, created_at')
      .eq('user_id', targetUserId)
      .eq('competition', league.competition)
      .order('points_cache', { ascending: false })
      .limit(2),
  ]);

  const chosen = (brackets || [])[0] || null;
  let slots = [];
  if (chosen) {
    const { data: rows } = await admin
      .from('picks')
      .select('bracket_id, slot_type, slot_index, picked_team_code, awarded_points')
      .eq('bracket_id', chosen.id)
      .is('series_id', null);
    slots = rows || [];
  }

  return res.status(200).json({
    ok: true,
    display_name: profile?.nickname || `Pemain ${targetUserId.slice(0, 4)}`,
    competition: league.competition,
    bracket: chosen,
    entry_phase: chosen ? phaseFromSeason(chosen.season) : 'full',
    slots,
    official,
  });
}
