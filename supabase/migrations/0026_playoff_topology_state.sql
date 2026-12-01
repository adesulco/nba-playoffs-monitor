-- 0026_playoff_topology_state.sql
-- Normalized server-managed official Playoff Topology results & seed overrides
-- (`{ nodes, groups, teamOverrides }`) used by `/ops` (`ops-playoff.js`),
-- `league-detail.js`, `peer-bracket.js`, and automated ESPN bracket sync.
-- Service-role only; anon & authenticated have zero direct table access.

create table if not exists public.playoff_topology_state (
  competition text primary key,
  season      text not null default '2027',
  state       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.playoff_topology_state enable row level security;
revoke all on public.playoff_topology_state from anon, authenticated;
grant select, insert, update, delete on public.playoff_topology_state to service_role;
