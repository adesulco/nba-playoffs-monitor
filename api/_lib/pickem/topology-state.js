/**
 * Shared server-side helper to read/write official Playoff Topology state
 * (`{ nodes, groups, teamOverrides }`) in `public.playoff_topology_state`
 * (migration 0026_playoff_topology_state.sql, service-role only).
 */

export async function readOfficialTopologyState(admin, competition) {
  if (!competition) return { nodes: {}, groups: {}, teamOverrides: null, updatedAt: null };
  try {
    const { data } = await admin
      .from('playoff_topology_state')
      .select('competition, season, state, updated_at')
      .eq('competition', competition)
      .maybeSingle();
    if (!data?.state) return { nodes: {}, groups: {}, teamOverrides: null, updatedAt: null };
    const parsed = typeof data.state === 'string' ? JSON.parse(data.state) : data.state;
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
    competition,
    season: cleanSeason,
    state: {
      nodes: payload?.nodes || {},
      groups: payload?.groups || {},
      teamOverrides: payload?.teamOverrides || null,
    },
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin
    .from('playoff_topology_state')
    .upsert(body, { onConflict: 'competition' });
  return { ok: !error, error: error?.message || null };
}
