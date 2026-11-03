-- ============================================================================
-- Money Tracker - atomic debt actions (2026-11-04)
--
-- Replaces the multi-request reopen/delete flows with single RPCs so a
-- partial failure cannot leave payments, transactions, and the debt out of
-- sync.
--
-- Idempotent: safe to run more than once. Apply after 0001-0006.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Reopen a debt: delete all payments + linked transactions, reset the debt
-- ---------------------------------------------------------------------------
create or replace function public.reopen_debt(p_debt_id uuid)
returns boolean
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_debt public.debts%rowtype;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  select * into v_debt
  from public.debts
  where id = p_debt_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Hutang/Tagihan tidak ditemukan';
  end if;

  delete from public.transactions t
  using public.debt_payments p
  where p.debt_id = v_debt.id
    and p.user_id = v_uid
    and t.id = p.transaction_id
    and t.user_id = v_uid;

  delete from public.debt_payments
  where debt_id = v_debt.id and user_id = v_uid;

  update public.debts
  set paid_amount = 0,
      status = 'unpaid',
      paid_at = null
  where id = v_debt.id and user_id = v_uid;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Delete a debt only when it has no payments; remove its source
--    transaction in the same transaction.
-- ---------------------------------------------------------------------------
create or replace function public.delete_debt(p_debt_id uuid)
returns boolean
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_debt public.debts%rowtype;
  v_payment_count integer;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  select * into v_debt
  from public.debts
  where id = p_debt_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Hutang/Tagihan tidak ditemukan';
  end if;

  select count(*) into v_payment_count
  from public.debt_payments
  where debt_id = v_debt.id and user_id = v_uid;

  if v_payment_count > 0 then
    raise exception
      'Hutang/Tagihan sudah memiliki pembayaran. Batalkan pembayaran terlebih dahulu sebelum menghapus hutang/tagihan.';
  end if;

  if v_debt.source_transaction_id is not null then
    delete from public.transactions
    where id = v_debt.source_transaction_id
      and user_id = v_uid;
  end if;

  delete from public.debts
  where id = v_debt.id and user_id = v_uid;

  return true;
end;
$$;
