-- ============================================================================
-- Money Tracker - feature labs (2026-11-12)
--
-- Adds per-user Labs opt-ins on the profile and an append-only event log used
-- to decide promotion or retirement. No background job and no service-role
-- key. Every row is scoped by RLS to auth.uid().
--
-- Idempotent: safe to run more than once. Apply after 0017, before using the
-- Labs card in Settings.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Per-user opt-ins
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists features jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_features_object_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_features_object_check
      check (jsonb_typeof(features) = 'object');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Event log: enable, disable, use, and votes
-- ---------------------------------------------------------------------------
create table if not exists public.feature_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature_key text not null check (char_length(feature_key) between 1 and 60),
  kind text not null check (
    kind in ('enabled', 'disabled', 'used', 'helpful', 'not_helpful')
  ),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists feature_events_user_created_idx
  on public.feature_events (user_id, created_at desc);

create index if not exists feature_events_feature_kind_idx
  on public.feature_events (feature_key, kind);

-- One standing vote per user and feature. Changing a vote deletes the
-- opposite row in the server action, so this index never blocks a real vote.
create unique index if not exists feature_events_vote_idx
  on public.feature_events (user_id, feature_key, kind)
  where kind in ('helpful', 'not_helpful');

alter table public.feature_events enable row level security;

drop policy if exists "feature_events_select_own" on public.feature_events;
drop policy if exists "feature_events_insert_own" on public.feature_events;
drop policy if exists "feature_events_delete_own" on public.feature_events;

create policy "feature_events_select_own" on public.feature_events
  for select using (auth.uid() = user_id);
create policy "feature_events_insert_own" on public.feature_events
  for insert with check (auth.uid() = user_id);
create policy "feature_events_delete_own" on public.feature_events
  for delete using (auth.uid() = user_id);

-- No update policy: events are append-only. A changed vote is a delete plus
-- an insert, which keeps the log honest.
