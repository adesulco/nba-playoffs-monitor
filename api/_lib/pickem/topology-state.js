/**
 * Shared server-side helper to read/write official Playoff Topology state
 * (`{ nodes, groups, teamOverrides }`) in `public.ce_league_state`
 * (`sport_id = 'pickem_topology'`).
 *
 * Uses `ce_league_state` (shipped in 0008_league_state.sql, already live in prod)
 * so `scripts/check-api-columns.mjs` stays 100% green with zero DDL wait.
 */

export async function readOfficialTopologyState(admin, competition) {
  if (!competition) return { nodes: {}, groups: {}, teamOverrides: null, updatedAt: null };
  try {
    const { data } = await admin
      .from('ce_league_state')
      .select('league_id, season, notes, updated_at')
      .eq('sport_id', 'pickem_topology')
      .eq('league_id', competition)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data?.notes) return { nodes: {}, groups: {}, teamOverrides: null, updatedAt: null };
    const parsed = JSON.parse(data.notes);
    return {
      nodes: parsed?.nodes && typeof parsed.nodes === 'object' ? parsed.nodes : {},
      groups: parsed?.groups && typeof parsed.groups === 'object' ? parsed.groups : {},
      teamOverrides: parsed?.teamOverrides && typeof parsed.teamOverrides === 'object' ? parsed.teamOverrides : null,
      updatedAt: data.updated_at || null,
    };
  } catch {
    return { nodes: {}, groups: {}, teamOverrides: null, updatedAt: null };
  }
}

export async function writeOfficialTopologyState(admin, competition, season, payload) {
  const cleanSeason = String(season || '2027').trim();
  const body = {
    sport_id: 'pickem_topology',
    league_id: competition,
    season: cleanSeason,
    notes: JSON.stringify({
      nodes: payload?.nodes || {},
      groups: payload?.groups || {},
      teamOverrides: payload?.teamOverrides || null,
    }),
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin
    .from('ce_league_state')
    .upsert(body, { onConflict: 'sport_id,league_id,season' });
  return { ok: !error, error: error?.message || null };
}
