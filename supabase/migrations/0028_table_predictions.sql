-- 0028_table_predictions.sql
-- Wave A4: Grup Season Table Contests (`/tools` connected to Grup).
--
-- Creates `public.table_predictions` so signed-in Grup members can lock their
-- `/tools/:leagueSlug` standings/ladder prediction (`super-league`,
-- `premier-league`, `spl`, `afl`) into any Grup they belong to and compete on
-- the `Klasemen Tebakan` leaderboard using `scoreTablePrediction` proximity
-- points + `total_distance` tiebreaker.
--
-- Security posture (matches 0022, 0025 & 0027):
--   - RLS enabled.
--   - `anon` and `public` have zero privileges.
--   - `authenticated` has `SELECT` only (own rows or active co-member Grups via
--     `public.is_league_member(league_id, auth.uid())`); all writes go through
--     server seam `/api/pickem?_action=upsert-table-prediction` (`service_role`).

begin;

create table if not exists public.table_predictions (
  id              uuid primary key default gen_random_uuid(),
  league_id       uuid not null references public.leagues(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  predictor_slug  text not null check (predictor_slug in ('super-league', 'premier-league', 'spl', 'afl')),
  season          text not null,
  club_order      jsonb not null,
  champion_code   text not null,
  awarded_points  int not null default 0,
  exact_hits      int not null default 0,
  total_distance  int not null default 0,
  locked_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (league_id, user_id, predictor_slug, season)
);

create index if not exists table_predictions_league_slug_idx
  on public.table_predictions (league_id, predictor_slug, season);

create index if not exists table_predictions_user_idx
  on public.table_predictions (user_id, predictor_slug);

alter table public.table_predictions enable row level security;

drop policy if exists table_predictions_member_read on public.table_predictions;
create policy table_predictions_member_read on public.table_predictions
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_league_member(league_id, auth.uid())
  );

revoke all on public.table_predictions from public, anon;
revoke insert, update, delete on public.table_predictions from authenticated;
grant select on public.table_predictions to authenticated, service_role;
grant insert, update, delete on public.table_predictions to service_role;

commit;
