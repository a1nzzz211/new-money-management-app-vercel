-- ============================================================================
-- Money Tracker - profile column grants (2026-11-26)
--
-- RLS restricts which profile rows a user can change; these grants restrict
-- which columns. Table-wide UPDATE is revoked from `authenticated`, then only
-- the columns the server actions write are granted back one by one.
--
-- A direct PostgREST client can no longer write profile columns the app never
-- exposes, such as `email` or `created_at`. Every new profile column needs an
-- entry in the grant list below, or the matching settings action will fail
-- with 42501.
--
-- Apply after 0025.
-- ============================================================================

revoke update on public.profiles from authenticated;

grant update (
  display_name,
  avatar_url,
  locale,
  theme,
  currency,
  budget_mode,
  onboarding_completed_at,
  getting_started_dismissed_at,
  features,
  dashboard_layout
) on public.profiles to authenticated;
