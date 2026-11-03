-- ============================================================================
-- Money Tracker - product feedback batch (2026-11-03)
--
-- Adds:
--   1. Savings accounts (bank / deposito / investment / cash / other)
--   2. Savings deposits + withdrawals on the ledger
--   3. Monthly income schedules with idempotent monthly posting
--   4. Percentage budgets + hybrid flexible/strict enforcement
--   5. Progressive debt payments
--   6. Dedicated debt transactions (never counted as income/expense)
--   7. Idempotency request ids on every create path
--   8. Onboarding profile columns
--
-- Idempotent: safe to run more than once. Apply after 0001-0004.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profiles: budget mode + onboarding state
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists budget_mode text not null default 'flexible';
alter table public.profiles
  add column if not exists onboarding_completed_at timestamptz default now();
alter table public.profiles
  alter column onboarding_completed_at drop default;
alter table public.profiles
  add column if not exists getting_started_dismissed_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_budget_mode_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_budget_mode_check
      check (budget_mode in ('flexible', 'strict'));
  end if;
end $$;

-- Existing users received `now()` from the column default above; the default was
-- dropped so new signups still see the first-login guide.

-- ---------------------------------------------------------------------------
-- 2. Monthly income schedules
-- ---------------------------------------------------------------------------
create table if not exists public.monthly_incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  amount numeric(14, 2) not null check (amount > 0),
  category_id uuid references public.categories (id) on delete set null,
  day_of_month smallint not null default 1 check (day_of_month between 1 and 28),
  start_month date not null default (date_trunc('month', current_date)::date),
  end_month date,
  is_active boolean not null default true,
  auto_post boolean not null default true,
  notes text check (notes is null or char_length(notes) <= 500),
  request_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (extract(day from start_month) = 1),
  check (end_month is null or (extract(day from end_month) = 1 and end_month >= start_month))
);

create index if not exists monthly_incomes_user_active_idx
  on public.monthly_incomes (user_id, is_active);

create unique index if not exists monthly_incomes_user_request_key
  on public.monthly_incomes (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 3. Savings accounts (one category per account)
-- ---------------------------------------------------------------------------
create table if not exists public.savings_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 80),
  account_type text not null default 'bank'
    check (account_type in ('bank', 'deposito', 'investment', 'cash', 'other')),
  opening_balance numeric(14, 2) not null default 0,
  color text not null default '#3b82f6',
  notes text check (notes is null or char_length(notes) <= 500),
  is_archived boolean not null default false,
  request_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id)
);

create index if not exists savings_accounts_user_idx
  on public.savings_accounts (user_id, is_archived);

create unique index if not exists savings_accounts_user_request_key
  on public.savings_accounts (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 4. Transactions: savings flow, debt flow, recurring income, idempotency
-- ---------------------------------------------------------------------------
alter table public.transactions
  add column if not exists savings_flow text;
alter table public.transactions
  add column if not exists debt_flow text;
alter table public.transactions
  add column if not exists recurring_income_id uuid
    references public.monthly_incomes (id) on delete set null;
alter table public.transactions
  add column if not exists request_id uuid;

-- Existing savings rows become deposits.
update public.transactions
set savings_flow = 'deposit'
where type = 'savings' and savings_flow is null;

-- Replace the type check so debt flows are allowed.
alter table public.transactions
  drop constraint if exists transactions_type_check;
alter table public.transactions
  add constraint transactions_type_check
  check (type in ('income', 'expense', 'savings', 'debt'));

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'transactions_savings_flow_check'
      and conrelid = 'public.transactions'::regclass
  ) then
    alter table public.transactions
      add constraint transactions_savings_flow_check
      check (
        savings_flow is null
        or (type = 'savings' and savings_flow in ('deposit', 'withdrawal'))
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'transactions_debt_flow_check'
      and conrelid = 'public.transactions'::regclass
  ) then
    alter table public.transactions
      add constraint transactions_debt_flow_check
      check (
        debt_flow is null
        or (type = 'debt' and debt_flow in ('proceeds', 'payment'))
      );
  end if;
end $$;

create unique index if not exists transactions_user_request_key
  on public.transactions (user_id, request_id)
  where request_id is not null;

create unique index if not exists transactions_recurring_month_key
  on public.transactions (user_id, recurring_income_id, occurred_on)
  where recurring_income_id is not null;

create index if not exists transactions_user_debt_idx
  on public.transactions (user_id, type, debt_flow);

-- ---------------------------------------------------------------------------
-- 5. Budgets: fixed or percentage limits + enforcement override
-- ---------------------------------------------------------------------------
alter table public.budgets
  add column if not exists limit_mode text not null default 'fixed';
alter table public.budgets
  add column if not exists limit_percent numeric(5, 2);
alter table public.budgets
  add column if not exists enforcement text;
alter table public.budgets
  add column if not exists request_id uuid;

alter table public.budgets
  alter column limit_amount drop not null;

-- Existing budgets are fixed.
update public.budgets
set limit_mode = 'fixed'
where limit_mode is null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'budgets_limit_mode_check'
      and conrelid = 'public.budgets'::regclass
  ) then
    alter table public.budgets
      add constraint budgets_limit_mode_check
      check (limit_mode in ('fixed', 'percent'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'budgets_enforcement_check'
      and conrelid = 'public.budgets'::regclass
  ) then
    alter table public.budgets
      add constraint budgets_enforcement_check
      check (enforcement is null or enforcement in ('flexible', 'strict'));
  end if;
end $$;

alter table public.budgets
  drop constraint if exists budgets_limit_amount_check;
alter table public.budgets
  drop constraint if exists budgets_limit_value_check;

alter table public.budgets
  add constraint budgets_limit_value_check
  check (
    (limit_mode = 'fixed' and limit_amount is not null and limit_amount > 0)
    or (
      limit_mode = 'percent'
      and limit_percent is not null
      and limit_percent > 0
      and limit_percent <= 100
    )
  );

create unique index if not exists budgets_user_request_key
  on public.budgets (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 6. Goals: funding account + idempotency
-- ---------------------------------------------------------------------------
alter table public.savings_goals
  add column if not exists savings_account_id uuid
    references public.savings_accounts (id) on delete set null;
alter table public.savings_goals
  add column if not exists request_id uuid;

create unique index if not exists savings_goals_user_request_key
  on public.savings_goals (user_id, request_id)
  where request_id is not null;

alter table public.goal_contributions
  add column if not exists savings_account_id uuid
    references public.savings_accounts (id) on delete set null;
alter table public.goal_contributions
  add column if not exists request_id uuid;

create unique index if not exists goal_contributions_user_request_key
  on public.goal_contributions (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 7. Debts: progressive payments + cash-proceeds link
-- ---------------------------------------------------------------------------
alter table public.debts
  add column if not exists paid_amount numeric(14, 2) not null default 0;
alter table public.debts
  add column if not exists source_transaction_id uuid
    references public.transactions (id) on delete set null;
alter table public.debts
  add column if not exists request_id uuid;

-- Existing settled debts are fully paid.
update public.debts
set paid_amount = amount
where status = 'paid' and paid_amount = 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'debts_paid_amount_check'
      and conrelid = 'public.debts'::regclass
  ) then
    alter table public.debts
      add constraint debts_paid_amount_check
      check (paid_amount >= 0 and paid_amount <= amount);
  end if;
end $$;

create unique index if not exists debts_user_request_key
  on public.debts (user_id, request_id)
  where request_id is not null;

create table if not exists public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  paid_on date not null default (current_date),
  notes text check (notes is null or char_length(notes) <= 500),
  transaction_id uuid references public.transactions (id) on delete set null,
  request_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists debt_payments_debt_idx
  on public.debt_payments (debt_id, paid_on desc);

create unique index if not exists debt_payments_user_request_key
  on public.debt_payments (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 8. Category idempotency
-- ---------------------------------------------------------------------------
alter table public.categories
  add column if not exists request_id uuid;

create unique index if not exists categories_user_request_key
  on public.categories (user_id, request_id)
  where request_id is not null;

-- ---------------------------------------------------------------------------
-- 9. Row Level Security for new tables
-- ---------------------------------------------------------------------------
alter table public.monthly_incomes enable row level security;
alter table public.savings_accounts enable row level security;
alter table public.debt_payments enable row level security;

drop policy if exists "incomes_select_own" on public.monthly_incomes;
drop policy if exists "incomes_insert_own" on public.monthly_incomes;
drop policy if exists "incomes_update_own" on public.monthly_incomes;
drop policy if exists "incomes_delete_own" on public.monthly_incomes;

create policy "incomes_select_own" on public.monthly_incomes
  for select using ((select auth.uid()) = user_id);
create policy "incomes_insert_own" on public.monthly_incomes
  for insert with check ((select auth.uid()) = user_id);
create policy "incomes_update_own" on public.monthly_incomes
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "incomes_delete_own" on public.monthly_incomes
  for delete using ((select auth.uid()) = user_id);

drop policy if exists "savings_accounts_select_own" on public.savings_accounts;
drop policy if exists "savings_accounts_insert_own" on public.savings_accounts;
drop policy if exists "savings_accounts_update_own" on public.savings_accounts;
drop policy if exists "savings_accounts_delete_own" on public.savings_accounts;

create policy "savings_accounts_select_own" on public.savings_accounts
  for select using ((select auth.uid()) = user_id);
create policy "savings_accounts_insert_own" on public.savings_accounts
  for insert with check ((select auth.uid()) = user_id);
create policy "savings_accounts_update_own" on public.savings_accounts
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "savings_accounts_delete_own" on public.savings_accounts
  for delete using ((select auth.uid()) = user_id);

drop policy if exists "debt_payments_select_own" on public.debt_payments;
drop policy if exists "debt_payments_insert_own" on public.debt_payments;
drop policy if exists "debt_payments_update_own" on public.debt_payments;
drop policy if exists "debt_payments_delete_own" on public.debt_payments;

create policy "debt_payments_select_own" on public.debt_payments
  for select using ((select auth.uid()) = user_id);
create policy "debt_payments_insert_own" on public.debt_payments
  for insert with check ((select auth.uid()) = user_id);
create policy "debt_payments_update_own" on public.debt_payments
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "debt_payments_delete_own" on public.debt_payments
  for delete using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 10. updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists monthly_incomes_set_updated_at on public.monthly_incomes;
create trigger monthly_incomes_set_updated_at
  before update on public.monthly_incomes
  for each row execute function public.set_updated_at();

drop trigger if exists savings_accounts_set_updated_at on public.savings_accounts;
create trigger savings_accounts_set_updated_at
  before update on public.savings_accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 11. Backfill: one savings account per existing savings category
-- ---------------------------------------------------------------------------
insert into public.savings_accounts (
  user_id, category_id, name, account_type, color, opening_balance
)
select
  c.user_id,
  c.id,
  c.name,
  'bank',
  c.color,
  0
from public.categories c
where c.kind = 'savings'
on conflict (category_id) do nothing;

-- ---------------------------------------------------------------------------
-- 12. Backfill: default "Pembayaran Hutang" expense category
-- ---------------------------------------------------------------------------
insert into public.categories (user_id, name, kind, color, is_default)
select p.id, 'Pembayaran Hutang', 'expense', '#ef4444', true
from public.profiles p
where not exists (
  select 1 from public.categories c
  where c.user_id = p.id
    and c.kind = 'expense'
    and lower(c.name) = lower('Pembayaran Hutang')
);

-- ---------------------------------------------------------------------------
-- 13. Signup trigger: seed savings accounts + debt payment category
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := new.id;
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    v_uid,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name',
             new.raw_user_meta_data ->> 'name',
             split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Makanan & Minuman', 'expense', '#ef4444', true),
    (v_uid, 'Transportasi',      'expense', '#f97316', true),
    (v_uid, 'Belanja',           'expense', '#eab308', true),
    (v_uid, 'Tagihan',           'expense', '#3b82f6', true),
    (v_uid, 'Hiburan',           'expense', '#8b5cf6', true),
    (v_uid, 'Kesehatan',         'expense', '#22c55e', true),
    (v_uid, 'Pembayaran Hutang', 'expense', '#ef4444', true),
    (v_uid, 'Lain-lain',         'expense', '#6b7280', true);

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Gaji',      'income', '#14b8a6', true),
    (v_uid, 'Bonus',     'income', '#0d9488', true),
    (v_uid, 'Investasi', 'income', '#0891b2', true),
    (v_uid, 'Lainnya',   'income', '#6b7280', true);

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Tabungan',     'savings', '#3b82f6', true),
    (v_uid, 'Dana Darurat', 'savings', '#8b5cf6', true);

  insert into public.savings_accounts (
    user_id, category_id, name, account_type, color
  )
  select v_uid, c.id, c.name, 'bank', c.color
  from public.categories c
  where c.user_id = v_uid and c.kind = 'savings';

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 14. Monthly summary view (adds savings/debt flow so withdrawals subtract)
-- ---------------------------------------------------------------------------
drop view if exists public.monthly_summary;
create view public.monthly_summary
with (security_invoker = true) as
select
  t.user_id,
  date_trunc('month', t.occurred_on)::date as month,
  t.type,
  t.savings_flow,
  t.debt_flow,
  sum(t.amount) as total,
  count(*) as count
from public.transactions t
group by
  t.user_id,
  date_trunc('month', t.occurred_on)::date,
  t.type,
  t.savings_flow,
  t.debt_flow;

-- ---------------------------------------------------------------------------
-- 15. RPC: create savings account (category + account atomically)
-- ---------------------------------------------------------------------------
create or replace function public.create_savings_account(
  p_name text,
  p_account_type text,
  p_opening_balance numeric,
  p_color text,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_existing uuid;
  v_category uuid;
  v_account uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.savings_accounts
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  if coalesce(trim(p_name), '') = '' then
    raise exception 'Nama rekening wajib diisi';
  end if;

  insert into public.categories (user_id, name, kind, color, is_default, request_id)
  values (v_uid, trim(p_name), 'savings', coalesce(p_color, '#3b82f6'), false, p_request_id)
  returning id into v_category;

  insert into public.savings_accounts (
    user_id, category_id, name, account_type, opening_balance, color, request_id
  )
  values (
    v_uid,
    v_category,
    trim(p_name),
    coalesce(p_account_type, 'bank'),
    coalesce(p_opening_balance, 0),
    coalesce(p_color, '#3b82f6'),
    p_request_id
  )
  returning id into v_account;

  return v_account;
end;
$$;

-- ---------------------------------------------------------------------------
-- 16. RPC: record a savings deposit or withdrawal
-- ---------------------------------------------------------------------------
create or replace function public.record_savings_entry(
  p_account_id uuid,
  p_amount numeric,
  p_flow text,
  p_occurred_on date,
  p_description text default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_account public.savings_accounts%rowtype;
  v_existing uuid;
  v_balance numeric;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.transactions
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  select * into v_account
  from public.savings_accounts
  where id = p_account_id and user_id = v_uid;

  if not found then
    raise exception 'Rekening tabungan tidak ditemukan';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;

  if p_flow not in ('deposit', 'withdrawal') then
    raise exception 'Jenis transaksi tabungan tidak valid';
  end if;

  if p_flow = 'withdrawal' then
    select
      v_account.opening_balance
      + coalesce(sum(
          case
            when t.savings_flow = 'withdrawal' then -t.amount
            else t.amount
          end
        ), 0)
    into v_balance
    from public.transactions t
    where t.user_id = v_uid
      and t.category_id = v_account.category_id
      and t.type = 'savings';

    if p_amount > v_balance then
      raise exception 'Nominal penarikan melebihi saldo rekening';
    end if;
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on,
    savings_flow, request_id
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    p_amount,
    coalesce(nullif(trim(p_description), ''),
      case when p_flow = 'deposit' then 'Setoran ke ' else 'Penarikan dari ' end
      || v_account.name),
    coalesce(p_occurred_on, current_date),
    p_flow,
    p_request_id
  )
  returning id into v_transaction;

  return v_transaction;
end;
$$;

-- ---------------------------------------------------------------------------
-- 17. RPC: record a debt (with optional cash proceeds)
-- ---------------------------------------------------------------------------
create or replace function public.record_debt(
  p_counterparty text,
  p_amount numeric,
  p_due_date date,
  p_notes text,
  p_cash_in boolean,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_existing uuid;
  v_debt uuid;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.debts
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  if p_amount <= 0 then
    raise exception 'Jumlah hutang harus lebih dari 0';
  end if;

  insert into public.debts (
    user_id, counterparty, amount, due_date, notes, status, paid_amount, request_id
  )
  values (
    v_uid,
    trim(p_counterparty),
    p_amount,
    p_due_date,
    nullif(trim(p_notes), ''),
    'unpaid',
    0,
    p_request_id
  )
  returning id into v_debt;

  if p_cash_in then
    insert into public.transactions (
      user_id, category_id, type, amount, description, occurred_on,
      debt_flow, request_id
    )
    values (
      v_uid,
      null,
      'debt',
      p_amount,
      'Pinjaman dari ' || trim(p_counterparty),
      current_date,
      'proceeds',
      p_request_id
    )
    returning id into v_transaction;

    update public.debts
    set source_transaction_id = v_transaction
    where id = v_debt;
  end if;

  return v_debt;
end;
$$;

-- ---------------------------------------------------------------------------
-- 18. RPC: pay a debt progressively
-- ---------------------------------------------------------------------------
drop function if exists public.pay_debt(uuid, numeric, date, uuid);

create or replace function public.pay_debt(
  p_debt_id uuid,
  p_amount numeric,
  p_paid_on date,
  p_notes text default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_debt public.debts%rowtype;
  v_existing uuid;
  v_remaining numeric;
  v_payment uuid;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.debt_payments
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  select * into v_debt
  from public.debts
  where id = p_debt_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Hutang tidak ditemukan';
  end if;

  v_remaining := v_debt.amount - v_debt.paid_amount;

  if v_remaining <= 0 then
    raise exception 'Hutang sudah lunas';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari 0';
  end if;

  if p_amount > v_remaining then
    raise exception 'Nominal pembayaran melebihi sisa hutang';
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on,
    debt_flow, request_id
  )
  values (
    v_uid,
    null,
    'debt',
    p_amount,
    'Pembayaran hutang ke ' || v_debt.counterparty,
    coalesce(p_paid_on, current_date),
    'payment',
    p_request_id
  )
  returning id into v_transaction;

  insert into public.debt_payments (
    user_id, debt_id, amount, paid_on, notes, transaction_id, request_id
  )
  values (
    v_uid, p_debt_id, p_amount, coalesce(p_paid_on, current_date),
    nullif(trim(p_notes), ''), v_transaction, p_request_id
  )
  returning id into v_payment;

  update public.debts
  set
    paid_amount = v_debt.paid_amount + p_amount,
    status = case
      when v_debt.paid_amount + p_amount >= v_debt.amount then 'paid'
      else 'unpaid'
    end,
    paid_at = case
      when v_debt.paid_amount + p_amount >= v_debt.amount then now()
      else null
    end
  where id = p_debt_id;

  return v_payment;
end;
$$;

-- ---------------------------------------------------------------------------
-- 19. RPC: undo a debt payment
-- ---------------------------------------------------------------------------
create or replace function public.delete_debt_payment(p_payment_id uuid)
returns boolean
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_payment public.debt_payments%rowtype;
  v_remaining numeric;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  select * into v_payment
  from public.debt_payments
  where id = p_payment_id and user_id = v_uid;

  if not found then
    raise exception 'Pembayaran tidak ditemukan';
  end if;

  if v_payment.transaction_id is not null then
    delete from public.transactions
    where id = v_payment.transaction_id and user_id = v_uid;
  end if;

  delete from public.debt_payments
  where id = p_payment_id and user_id = v_uid;

  select greatest(paid_amount - v_payment.amount, 0)
  into v_remaining
  from public.debts
  where id = v_payment.debt_id and user_id = v_uid;

  update public.debts
  set
    paid_amount = v_remaining,
    status = case when v_remaining >= amount then 'paid' else 'unpaid' end,
    paid_at = case when v_remaining >= amount then now() else null end
  where id = v_payment.debt_id and user_id = v_uid;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 20. RPC: contribute to a goal through a savings account
-- ---------------------------------------------------------------------------
drop function if exists public.contribute_to_goal(uuid, numeric, date);

create or replace function public.contribute_to_goal(
  p_goal_id uuid,
  p_amount numeric,
  p_contributed_on date,
  p_account_id uuid default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_goal public.savings_goals%rowtype;
  v_account public.savings_accounts%rowtype;
  v_existing uuid;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.goal_contributions
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  select * into v_goal
  from public.savings_goals
  where id = p_goal_id and user_id = v_uid;

  if not found then
    raise exception 'Goals tidak ditemukan';
  end if;

  if v_goal.status <> 'active' then
    raise exception 'Setoran hanya dapat dilakukan pada Goals yang masih aktif';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;

  if p_account_id is not null then
    select * into v_account
    from public.savings_accounts
    where id = p_account_id and user_id = v_uid and not is_archived;
  elsif v_goal.savings_account_id is not null then
    select * into v_account
    from public.savings_accounts
    where id = v_goal.savings_account_id and user_id = v_uid and not is_archived;
  else
    select * into v_account
    from public.savings_accounts
    where user_id = v_uid and not is_archived
    order by created_at asc
    limit 1;
  end if;

  if not found then
    raise exception 'Buat rekening tabungan terlebih dahulu sebelum mengisi Goals';
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on,
    savings_flow, request_id
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    p_amount,
    'Setoran Goals: ' || v_goal.name,
    coalesce(p_contributed_on, current_date),
    'deposit',
    p_request_id
  )
  returning id into v_transaction;

  insert into public.goal_contributions (
    user_id, goal_id, transaction_id, amount, contributed_on,
    savings_account_id, request_id
  )
  values (
    v_uid, p_goal_id, v_transaction, p_amount,
    coalesce(p_contributed_on, current_date), v_account.id, p_request_id
  );

  update public.savings_goals
  set status = 'achieved'
  where id = p_goal_id
    and status = 'active'
    and (
      select coalesce(sum(amount), 0)
      from public.goal_contributions
      where goal_id = p_goal_id
    ) >= target_amount;

  return v_transaction;
end;
$$;

-- ---------------------------------------------------------------------------
-- 21. RPC: materialize monthly income for a month (idempotent)
-- ---------------------------------------------------------------------------
create or replace function public.materialize_monthly_incomes(p_month date)
returns integer
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_month date := date_trunc('month', p_month)::date;
  v_income public.monthly_incomes%rowtype;
  v_occurred date;
  v_created integer := 0;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  for v_income in
    select *
    from public.monthly_incomes
    where user_id = v_uid
      and is_active
      and auto_post
      and start_month <= v_month
      and (end_month is null or end_month >= v_month)
  loop
    v_occurred := v_month + (v_income.day_of_month - 1);

    if v_occurred > current_date then
      continue;
    end if;

    insert into public.transactions (
      user_id, category_id, type, amount, description, occurred_on,
      recurring_income_id
    )
    values (
      v_uid,
      v_income.category_id,
      'income',
      v_income.amount,
      v_income.name,
      v_occurred,
      v_income.id
    )
    on conflict (user_id, recurring_income_id, occurred_on)
      where recurring_income_id is not null
      do nothing;

    if found then
      v_created := v_created + 1;
    end if;
  end loop;

  return v_created;
end;
$$;

-- ---------------------------------------------------------------------------
-- 22. View: savings account balances
-- ---------------------------------------------------------------------------
drop view if exists public.savings_account_balances;
create view public.savings_account_balances
with (security_invoker = true) as
select
  a.id,
  a.user_id,
  a.category_id,
  a.name,
  a.account_type,
  a.opening_balance,
  a.color,
  a.notes,
  a.is_archived,
  a.created_at,
  a.updated_at,
  a.opening_balance + coalesce(sum(
    case
      when t.type = 'savings' and t.savings_flow = 'withdrawal' then -t.amount
      when t.type = 'savings' then t.amount
      else 0
    end
  ), 0) as balance,
  max(case when t.type = 'savings' then t.occurred_on end) as last_movement_on
from public.savings_accounts a
left join public.transactions t
  on t.user_id = a.user_id and t.category_id = a.category_id
group by a.id;
