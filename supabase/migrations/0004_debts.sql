-- ============================================================================
-- Money Tracker - debts (hutang)
--
-- Tracks money the user owes: who it is owed to, how much, when it is due,
-- and whether it has been settled.
--
-- Idempotent: safe to run more than once. Apply via the Supabase SQL Editor
-- (or `supabase db push`).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------------
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  counterparty text not null
    check (char_length(counterparty) between 1 and 120),
  amount numeric(14, 2) not null check (amount > 0),
  due_date date not null,
  notes text check (notes is null or char_length(notes) <= 500),
  status text not null default 'unpaid'
    check (status in ('unpaid', 'paid')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Paid debts must record when they were settled; unpaid debts must not.
  constraint debts_paid_at_consistency_check check (
    (status = 'paid' and paid_at is not null)
    or (status = 'unpaid' and paid_at is null)
  )
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------
create index if not exists debts_user_status_due_idx
  on public.debts (user_id, status, due_date);
create index if not exists debts_user_created_idx
  on public.debts (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_debts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists debts_set_updated_at on public.debts;
create trigger debts_set_updated_at
  before update on public.debts
  for each row execute function public.set_debts_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security - per-user isolation
-- ---------------------------------------------------------------------------
alter table public.debts enable row level security;

drop policy if exists "debts_select_own" on public.debts;
drop policy if exists "debts_insert_own" on public.debts;
drop policy if exists "debts_update_own" on public.debts;
drop policy if exists "debts_delete_own" on public.debts;

create policy "debts_select_own" on public.debts
  for select using ((select auth.uid()) = user_id);
create policy "debts_insert_own" on public.debts
  for insert with check ((select auth.uid()) = user_id);
create policy "debts_update_own" on public.debts
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "debts_delete_own" on public.debts
  for delete using ((select auth.uid()) = user_id);
