-- ============================================================================
-- Money Tracker - savings-funded expenses (2026-11-17)
--
-- A new expense can be paid from a savings account. The ledger keeps two rows:
-- the expense (budget and analytics) and a withdrawal on the account, linked by
-- linked_transaction_id so one expense has at most one withdrawal. Deleting the
-- expense cascades the withdrawal and restores the account balance.
--
-- Idempotent: safe to run more than once. Apply after 0019, before enabling the
-- savings_funded_expense lab.
-- ============================================================================

alter table public.transactions
  add column if not exists linked_transaction_id uuid
    references public.transactions (id) on delete cascade;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'transactions_linked_not_self_check'
      and conrelid = 'public.transactions'::regclass
  ) then
    alter table public.transactions
      add constraint transactions_linked_not_self_check
      check (
        linked_transaction_id is null
        or linked_transaction_id <> id
      );
  end if;
end $$;

create unique index if not exists transactions_linked_unique
  on public.transactions (linked_transaction_id)
  where linked_transaction_id is not null;

create index if not exists transactions_user_linked_idx
  on public.transactions (user_id, linked_transaction_id)
  where linked_transaction_id is not null;

-- ---------------------------------------------------------------------------
-- record_savings_funded_expense()
-- Inserts the expense and its linked withdrawal in one transaction. The budget
-- guard stays in the server action, which runs before this call.
-- ---------------------------------------------------------------------------
create or replace function public.record_savings_funded_expense(
  p_category_id uuid,
  p_savings_category_id uuid,
  p_amount numeric,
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
  v_existing uuid;
  v_account public.savings_accounts%rowtype;
  v_category_kind text;
  v_balance numeric;
  v_expense uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.transactions
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  select kind into v_category_kind
  from public.categories
  where id = p_category_id and user_id = v_uid;

  if not found or v_category_kind <> 'expense' then
    raise exception 'Kategori tidak sesuai dengan jenis yang dipilih';
  end if;

  select * into v_account
  from public.savings_accounts
  where user_id = v_uid
    and category_id = p_savings_category_id
    and not is_archived
  for update;

  if not found then
    raise exception 'Rekening tabungan tidak ditemukan';
  end if;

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
    raise exception 'Nominal penarikan melebihi saldo rekening tabungan';
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on, request_id
  )
  values (
    v_uid,
    p_category_id,
    'expense',
    p_amount,
    nullif(trim(p_description), ''),
    coalesce(p_occurred_on, current_date),
    p_request_id
  )
  returning id into v_expense;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on,
    savings_flow, linked_transaction_id
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    p_amount,
    nullif(trim(p_description), ''),
    coalesce(p_occurred_on, current_date),
    'withdrawal',
    v_expense
  );

  return v_expense;
end;
$$;
