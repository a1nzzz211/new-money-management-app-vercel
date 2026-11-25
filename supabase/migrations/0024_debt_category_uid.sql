-- ============================================================================
-- Ainzz's Planner - debt category derives the caller (2026-11-26)
--
-- SEC-07: ensure_debt_category(p_user_id uuid) accepted an arbitrary user id.
-- It is security invoker and RLS blocks cross-tenant reads/writes, so it was
-- not exploitable, but the parameter invited misuse and leaked whether another
-- id owns a debt category. The resolver now derives auth.uid() itself.
--
-- record_debt() and pay_debt() are recreated with the no-argument call, then
-- the uuid overload is dropped. 0017 is never edited.
--
-- Idempotent: safe to run more than once. Apply after 0023.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. One resolver for the debt category, scoped to the session
-- ---------------------------------------------------------------------------
create or replace function public.ensure_debt_category()
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  select id into v_id
  from public.categories
  where user_id = v_uid
    and kind = 'expense'
    and lower(name) in (lower('Hutang/Piutang'), lower('Hutang/Tagihan'))
  order by
    (lower(name) = lower('Hutang/Piutang')) desc,
    is_default desc,
    created_at asc
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  begin
    insert into public.categories (user_id, name, kind, color, is_default)
    values (v_uid, 'Hutang/Piutang', 'expense', '#ef4444', true)
    returning id into v_id;
  exception when unique_violation then
    -- Another session created it between the select and the insert.
    select id into v_id
    from public.categories
    where user_id = v_uid
      and kind = 'expense'
      and lower(name) = lower('Hutang/Piutang')
    limit 1;
  end;

  return v_id;
end;
$$;

revoke all on function public.ensure_debt_category() from public;
revoke all on function public.ensure_debt_category() from anon;
grant execute on function public.ensure_debt_category() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. record_debt() uses the shared resolver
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
  v_category uuid;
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
    raise exception 'Jumlah hutang/tagihan harus lebih dari 0';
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
    v_category := public.ensure_debt_category();

    insert into public.transactions (
      user_id, category_id, type, amount, description, occurred_on,
      debt_flow, request_id
    )
    values (
      v_uid,
      v_category,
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
-- 3. pay_debt() uses the shared resolver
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
  v_flow text;
  v_description text;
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

  v_category := public.ensure_debt_category();

  if v_debt.direction = 'receivable' then
    v_flow := 'proceeds';
    v_description := 'Pembayaran piutang dari ' || v_debt.counterparty;
  else
    v_flow := 'payment';
    v_description := 'Pembayaran hutang/tagihan ke ' || v_debt.counterparty;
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
    v_description,
    coalesce(p_paid_on, current_date),
    v_flow,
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
-- 4. Remove the caller-supplied overload
-- ---------------------------------------------------------------------------
drop function if exists public.ensure_debt_category(uuid);
