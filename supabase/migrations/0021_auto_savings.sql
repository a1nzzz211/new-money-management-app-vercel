-- ============================================================================
-- Ainzz's Planner - standing savings rules (2026-11-25)
--
-- One percentage rule per savings account, settled from received income.
-- The settlement table records the target and amount per rule per month so
-- retries and concurrent renders cannot double-post.
--
-- Idempotent: safe to run more than once. Apply after 0020.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Savings rules: one percentage per savings account
-- ---------------------------------------------------------------------------
create table if not exists public.savings_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null
    references public.savings_accounts (id) on delete cascade,
  percent numeric(5,2) not null check (percent > 0 and percent <= 100),
  is_active boolean not null default true,
  auto_deposit boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, account_id)
);

create index if not exists savings_rules_user_active_idx
  on public.savings_rules (user_id, is_active);

-- ---------------------------------------------------------------------------
-- 2. Settlement ledger: one row per rule per month
-- ---------------------------------------------------------------------------
create table if not exists public.savings_rule_settlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  rule_id uuid not null
    references public.savings_rules (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  target_amount numeric(14,2) not null default 0,
  settled_amount numeric(14,2) not null default 0,
  last_transaction_id uuid
    references public.transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, rule_id, month)
);

create index if not exists savings_rule_settlements_user_month_idx
  on public.savings_rule_settlements (user_id, month);

-- ---------------------------------------------------------------------------
-- 3. RLS
-- ---------------------------------------------------------------------------
alter table public.savings_rules enable row level security;
alter table public.savings_rule_settlements enable row level security;

drop policy if exists "savings_rules_select_own" on public.savings_rules;
drop policy if exists "savings_rules_insert_own" on public.savings_rules;
drop policy if exists "savings_rules_update_own" on public.savings_rules;
drop policy if exists "savings_rules_delete_own" on public.savings_rules;
drop policy if exists "savings_rule_settlements_select_own"
  on public.savings_rule_settlements;
drop policy if exists "savings_rule_settlements_insert_own"
  on public.savings_rule_settlements;
drop policy if exists "savings_rule_settlements_update_own"
  on public.savings_rule_settlements;
drop policy if exists "savings_rule_settlements_delete_own"
  on public.savings_rule_settlements;

create policy "savings_rules_select_own" on public.savings_rules
  for select using (auth.uid() = user_id);
create policy "savings_rules_insert_own" on public.savings_rules
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.savings_accounts a
      where a.id = account_id and a.user_id = auth.uid()
    )
  );
create policy "savings_rules_update_own" on public.savings_rules
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.savings_accounts a
      where a.id = account_id and a.user_id = auth.uid()
    )
  );
create policy "savings_rules_delete_own" on public.savings_rules
  for delete using (auth.uid() = user_id);

create policy "savings_rule_settlements_select_own"
  on public.savings_rule_settlements
  for select using (auth.uid() = user_id);
create policy "savings_rule_settlements_insert_own"
  on public.savings_rule_settlements
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.savings_rules r
      where r.id = rule_id and r.user_id = auth.uid()
    )
  );
create policy "savings_rule_settlements_update_own"
  on public.savings_rule_settlements
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.savings_rules r
      where r.id = rule_id and r.user_id = auth.uid()
    )
  );
create policy "savings_rule_settlements_delete_own"
  on public.savings_rule_settlements
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists savings_rules_set_updated_at
  on public.savings_rules;
create trigger savings_rules_set_updated_at
  before update on public.savings_rules
  for each row execute function public.set_updated_at();

drop trigger if exists savings_rule_settlements_set_updated_at
  on public.savings_rule_settlements;
create trigger savings_rule_settlements_set_updated_at
  before update on public.savings_rule_settlements
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Settle one rule for one month
--
-- The rule row is locked first, then the settlement row, so concurrent
-- renders serialize. The optional manual flag lets an active rule with
-- automatic deposits off use the button. It never bypasses is_active.
-- The current-month rule is enforced by the server action because the
-- database does not know the app timezone.
-- ---------------------------------------------------------------------------
create or replace function public.settle_auto_savings(
  p_rule_id uuid,
  p_month date,
  p_occurred_on date,
  p_max_amount numeric,
  p_description text,
  p_manual boolean default false
)
returns numeric
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rule public.savings_rules%rowtype;
  v_account public.savings_accounts%rowtype;
  v_month date := date_trunc('month', p_month)::date;
  v_income numeric;
  v_funded numeric;
  v_target numeric;
  v_entry public.savings_rule_settlements%rowtype;
  v_amount numeric;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_occurred_on < v_month
     or p_occurred_on >= (v_month + interval '1 month') then
    raise exception 'Tanggal setoran di luar bulan yang dipilih';
  end if;

  select * into v_rule
  from public.savings_rules
  where id = p_rule_id and user_id = v_uid
  for update;

  if not found
     or not v_rule.is_active
     or (not v_rule.auto_deposit and not p_manual) then
    return 0;
  end if;

  select * into v_account
  from public.savings_accounts
  where id = v_rule.account_id
    and user_id = v_uid
    and not is_archived;

  if not found then
    return 0;
  end if;

  insert into public.savings_rule_settlements (user_id, rule_id, month)
  values (v_uid, p_rule_id, v_month)
  on conflict (user_id, rule_id, month) do nothing;

  select * into v_entry
  from public.savings_rule_settlements
  where user_id = v_uid and rule_id = p_rule_id and month = v_month
  for update;

  select coalesce(sum(amount), 0) into v_income
  from public.transactions
  where user_id = v_uid
    and type = 'income'
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month')
    and occurred_on <= p_occurred_on;

  select coalesce(sum(amount), 0) into v_funded
  from public.transactions
  where user_id = v_uid
    and type = 'savings'
    and category_id = v_account.category_id
    and (savings_flow is null or savings_flow <> 'withdrawal')
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month');

  -- Stored money is IDR, so round to whole rupiah and never create
  -- sub-rupiah gaps that the UI cannot show.
  v_target := round(v_income * v_rule.percent / 100);

  v_amount := least(
    greatest(v_target - v_funded, 0),
    greatest(coalesce(p_max_amount, 0), 0)
  );

  if v_amount <= 0 then
    update public.savings_rule_settlements
    set target_amount = v_target
    where id = v_entry.id;
    return 0;
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on, savings_flow
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    v_amount,
    coalesce(nullif(trim(p_description), ''), 'Setoran otomatis'),
    p_occurred_on,
    'deposit'
  )
  returning id into v_transaction;

  update public.savings_rule_settlements
  set target_amount = v_target,
      settled_amount = settled_amount + v_amount,
      last_transaction_id = v_transaction
  where id = v_entry.id;

  return v_amount;
end;
$$;

revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) from public;
revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) from anon;
grant execute on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) to authenticated;
