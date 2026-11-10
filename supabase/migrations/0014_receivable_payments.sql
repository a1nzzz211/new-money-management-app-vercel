-- ============================================================================
-- Money Tracker - receivable payments (2026-11-10)
--
-- pay_debt always wrote an outflow transaction. Money coming back from a
-- receivable is cash in, so the flow depends on debts.direction now:
--   payable    -> debt_flow 'payment'  (cash out, consumes the debt budget)
--   receivable -> debt_flow 'proceeds' (cash in, outside the expense budget)
--
-- Idempotent: safe to run more than once. Apply after 0013.
-- ============================================================================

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
