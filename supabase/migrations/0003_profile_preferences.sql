-- ============================================================================
-- Money Tracker - profile preferences + avatar storage
--
-- Adds profile locale/theme preferences, constrains the existing currency
-- column to the supported ISO codes, and provisions the private avatars bucket
-- with per-user storage RLS.
--
-- Idempotent: safe to run more than once. Apply via the Supabase SQL Editor
-- (or `supabase db push`).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profile preference columns
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists locale text not null default 'id';

alter table public.profiles
  add column if not exists theme text not null default 'system';

-- ---------------------------------------------------------------------------
-- 2. Guarded value checks (only added when missing, so re-runs are safe)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_locale_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_locale_check check (locale in ('id', 'en'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_theme_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_theme_check
      check (theme in ('system', 'light', 'dark'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Currency constraint (existing rows are IDR by default)
-- ---------------------------------------------------------------------------
alter table public.profiles
  drop constraint if exists profiles_currency_check;

alter table public.profiles
  add constraint profiles_currency_check
  check (currency in ('IDR', 'MYR', 'USD', 'EUR', 'JPY', 'CNY'));

-- ---------------------------------------------------------------------------
-- 4. Private avatars bucket (2 MB limit, image-only)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 5. Storage RLS: a user only touches objects under their own uid folder
-- ---------------------------------------------------------------------------
drop policy if exists "avatars_select_own" on storage.objects;
drop policy if exists "avatars_insert_own" on storage.objects;
drop policy if exists "avatars_update_own" on storage.objects;
drop policy if exists "avatars_delete_own" on storage.objects;

create policy "avatars_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
