-- ============================================================================
-- Money Tracker - dashboard widget shelf (2026-11-12)
--
-- Stores which dashboard widgets a user has hidden. The column is an object so
-- an `order` key can be added later without another migration. Nullable keys
-- mean "default layout".
--
-- Idempotent: safe to run more than once. Apply after 0018, before enabling the
-- widget shelf lab.
-- ============================================================================

alter table public.profiles
  add column if not exists dashboard_layout jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_dashboard_layout_object_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_dashboard_layout_object_check
      check (jsonb_typeof(dashboard_layout) = 'object');
  end if;
end $$;
