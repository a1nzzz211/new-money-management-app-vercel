-- ============================================================================
-- Money Tracker - debt direction (2026-11-10)
--
-- The same table now tracks money the user owes (payable / hutang) and money
-- owed to the user (receivable / piutang). Existing rows are payable.
--
-- Idempotent: safe to run more than once. Apply after 0012.
--
-- The old (user_id, status, due_date) index is kept on purpose: it still
-- serves reads until the app queries carry a direction filter. Drop it in the
-- follow-up migration once 3.30.2 has shipped.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Column
-- ---------------------------------------------------------------------------
alter table public.debts
  add column if not exists direction text not null default 'payable';

comment on column public.debts.direction is
  'payable = money the user owes, receivable = money owed to the user';

-- Existing rows predate the column and are all debts the user owes.
update public.debts
   set direction = 'payable'
 where direction is null;

-- ---------------------------------------------------------------------------
-- 2. Allowed values (guarded so re-running is safe)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'debts_direction_check'
       and conrelid = 'public.debts'::regclass
  ) then
    alter table public.debts
      add constraint debts_direction_check
      check (direction in ('payable', 'receivable'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Index for the direction-aware reads
-- ---------------------------------------------------------------------------
create index if not exists debts_user_direction_status_due_idx
  on public.debts (user_id, direction, status, due_date);

-- ---------------------------------------------------------------------------
-- 4. RLS is unchanged: the policies from 0004 already scope by auth.uid().
--    Re-asserted here so a fresh install that applies 0013 alone still fails
--    closed.
-- ---------------------------------------------------------------------------
alter table public.debts enable row level security;

drop policy if exists "debts_select_own" on public.debts;
drop policy if exists "debts_insert_own" on public.debts;
drop policy if exists "debts_update_own" on public.debts;
drop policy if exists "debts_delete_own" on public.debts;

create policy "debts_select_own" on public.debts
  for select using (auth.uid() = user_id);
create policy "debts_insert_own" on public.debts
  for insert with check (auth.uid() = user_id);
create policy "debts_update_own" on public.debts
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "debts_delete_own" on public.debts
  for delete using (auth.uid() = user_id);
