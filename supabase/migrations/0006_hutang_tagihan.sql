-- ============================================================================
-- Money Tracker - Hutang/Tagihan follow-up (2026-11-03)
--
-- Adds:
--   1. Default expense category "Hutang/Tagihan" for every user.
--   2. Consolidates the legacy "Pembayaran Hutang" and "Tagihan" categories.
--   3. Tagged debt-payment transactions, including historical repayments.
--   4. Signup trigger seeds "Hutang/Tagihan" instead of "Pembayaran Hutang".
--   5. Savings deposits cannot exceed the month's net cash flow.
--   6. pay_debt() now writes the payment into the Hutang/Tagihan category.
--
-- Idempotent: safe to run more than once. Apply after 0001-0005.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Ensure every user has an expense category named "Hutang/Tagihan"
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select p.id as user_id
    from public.profiles p
    where not exists (
      select 1
      from public.categories c
      where c.user_id = p.id
        and c.kind = 'expense'
        and lower(c.name) = lower('Hutang/Tagihan')
    )
  loop
    -- Prefer the debt-specific category created by 0005.
    if exists (
      select 1
      from public.categories c
      where c.user_id = r.user_id
        and c.kind = 'expense'
        and lower(c.name) = lower('Pembayaran Hutang')
    ) then
      update public.categories
      set name = 'Hutang/Tagihan'
      where user_id = r.user_id
        and kind = 'expense'
        and lower(name) = lower('Pembayaran Hutang');
    -- Older accounts only have the general "Tagihan" category.
    elsif exists (
      select 1
      from public.categories c
      where c.user_id = r.user_id
        and c.kind = 'expense'
        and lower(c.name) = lower('Tagihan')
    ) then
      update public.categories
      set name = 'Hutang/Tagihan'
      where user_id = r.user_id
        and kind = 'expense'
        and lower(name) = lower('Tagihan');
    else
      insert into public.categories (user_id, name, kind, color, is_default)
      values (r.user_id, 'Hutang/Tagihan', 'expense', '#ef4444', true);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Merge leftover "Pembayaran Hutang" / "Tagihan" into "Hutang/Tagihan"
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select
      legacy.user_id,
      legacy.id as legacy_id,
      target.id as target_id
    from public.categories legacy
    join public.categories target
      on target.user_id = legacy.user_id
     and target.kind = 'expense'
     and lower(target.name) = lower('Hutang/Tagihan')
    where legacy.kind = 'expense'
      and lower(legacy.name) in (lower('Pembayaran Hutang'), lower('Tagihan'))
  loop
    update public.transactions
    set category_id = r.target_id
    where user_id = r.user_id
      and category_id = r.legacy_id;

    update public.monthly_incomes
    set category_id = r.target_id
    where user_id = r.user_id
      and category_id = r.legacy_id;

    -- A user cannot have two budgets for the same category/month, so drop the
    -- legacy budget when the target already has one for that month.
    delete from public.budgets b
    where b.user_id = r.user_id
      and b.category_id = r.legacy_id
      and exists (
        select 1
        from public.budgets b2
        where b2.user_id = b.user_id
          and b2.category_id = r.target_id
          and b2.month = b.month
      );

    update public.budgets
    set category_id = r.target_id
    where user_id = r.user_id
      and category_id = r.legacy_id;

    delete from public.categories
    where id = r.legacy_id
      and user_id = r.user_id;
  end loop;
end $$;

-- "Hutang/Tagihan" is now a protected default for every account.
update public.categories
set is_default = true
where kind = 'expense'
  and lower(name) = lower('Hutang/Tagihan');

-- ---------------------------------------------------------------------------
-- 3. Backfill the category on historical debt payments
-- ---------------------------------------------------------------------------
update public.transactions t
set category_id = c.id
from public.categories c
where t.type = 'debt'
  and t.debt_flow = 'payment'
  and t.category_id is null
  and c.user_id = t.user_id
  and c.kind = 'expense'
  and lower(c.name) = lower('Hutang/Tagihan');

-- ---------------------------------------------------------------------------
-- 4. Signup trigger seeds "Hutang/Tagihan"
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
    (v_uid, 'Hutang/Tagihan',    'expense', '#ef4444', true),
    (v_uid, 'Hiburan',           'expense', '#8b5cf6', true),
    (v_uid, 'Kesehatan',         'expense', '#22c55e', true),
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
-- 5. record_savings_entry() cannot deposit more than the month's net cash flow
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
  v_available numeric;
  v_month_start date;
  v_month_end date;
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

  if p_flow = 'deposit' then
    v_month_start := date_trunc(
      'month',
      coalesce(p_occurred_on, current_date)
    )::date;
    v_month_end := (v_month_start + interval '1 month')::date;

    select coalesce(sum(
      case
        when t.type = 'income' then t.amount
        when t.type = 'expense' then -t.amount
        when t.type = 'debt' and t.debt_flow = 'proceeds' then t.amount
        when t.type = 'debt' and t.debt_flow = 'payment' then -t.amount
        when t.type = 'savings' and t.savings_flow = 'withdrawal' then t.amount
        when t.type = 'savings' then -t.amount
        else 0
      end
    ), 0)
    into v_available
    from public.transactions t
    where t.user_id = v_uid
      and t.occurred_on >= v_month_start
      and t.occurred_on < v_month_end;

    if p_amount > v_available then
      raise exception
        'Setoran melebihi arus kas bersih bulan ini (tersedia %)',
        v_available;
    end if;
  else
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
-- 6. pay_debt() assigns the payment to "Hutang/Tagihan"
-- ---------------------------------------------------------------------------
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
  v_category uuid;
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
    raise exception 'Hutang/tagihan tidak ditemukan';
  end if;

  v_remaining := v_debt.amount - v_debt.paid_amount;

  if v_remaining <= 0 then
    raise exception 'Hutang/tagihan sudah lunas';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari 0';
  end if;

  if p_amount > v_remaining then
    raise exception 'Nominal pembayaran melebihi sisa hutang/tagihan';
  end if;

  select id into v_category
  from public.categories
  where user_id = v_uid
    and kind = 'expense'
    and lower(name) = lower('Hutang/Tagihan')
  order by is_default desc, created_at asc
  limit 1;

  if v_category is null then
    insert into public.categories (user_id, name, kind, color, is_default)
    values (v_uid, 'Hutang/Tagihan', 'expense', '#ef4444', true)
    returning id into v_category;
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on,
    debt_flow, request_id
  )
  values (
    v_uid,
    v_category,
    'debt',
    p_amount,
    'Pembayaran hutang/tagihan ke ' || v_debt.counterparty,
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
