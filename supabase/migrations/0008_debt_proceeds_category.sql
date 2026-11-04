-- ============================================================================
-- Money Tracker - tag debt proceeds as Hutang/Tagihan (2026-11-04)
--
-- Loan proceeds are still a `debt` flow, but they now carry the same
-- Hutang/Tagihan category as debt payments so the ledger is consistent.
--
-- Idempotent: safe to run more than once. Apply after 0001-0007.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Backfill existing uncategorized loan proceeds
-- ---------------------------------------------------------------------------
update public.transactions t
set category_id = c.id
from public.categories c
where t.type = 'debt'
  and t.debt_flow = 'proceeds'
  and t.category_id is null
  and c.user_id = t.user_id
  and c.kind = 'expense'
  and lower(c.name) = lower('Hutang/Tagihan');

-- ---------------------------------------------------------------------------
-- 2. record_debt() writes the proceeds into Hutang/Tagihan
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
