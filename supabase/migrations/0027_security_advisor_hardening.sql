-- 0027_security_advisor_hardening.sql
-- Clears Supabase Security Advisor warnings:
--   1. lint 0028: revokes anon/public RPC execute on SECURITY DEFINER helper
--      `public.is_league_member(uuid, uuid)` while preserving `authenticated`
--      + `service_role` (required by co-member RLS policies on `league_members`
--      and `survivor_entries`).
--   2. lint 0011: pins `search_path = public` on the 4 helper functions so
--      they cannot be shadowed by role-mutable search paths.

revoke execute on function public.is_league_member(uuid, uuid) from public, anon;
grant execute on function public.is_league_member(uuid, uuid) to authenticated, service_role;

alter function public.fixtures_set_updated_at() set search_path = public;
alter function public.pickem_template_config(text) set search_path = public;
alter function public.pickem_tier(text, integer, integer, integer, integer) set search_path = public;
alter function public.pickem_points_for(text, boolean, numeric, jsonb) set search_path = public;
