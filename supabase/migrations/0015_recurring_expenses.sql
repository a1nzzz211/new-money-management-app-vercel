-- ============================================================================
-- Money Tracker - recurring expenses (2026-11-11)
--
-- monthly_incomes now also holds recurring expenses (rent, subscriptions,
-- installments). A schedule's kind decides the transaction type when it posts.
--
-- Idempotent: safe to run more than once. Apply after 0014.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Kind column
-- ---------------------------------------------------------------------------
alter table public.monthly_incomes
  add column if not exists kind text not null default 'income';

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'monthly_incomes_kind_check'
       and conrelid = 'public.monthly_incomes'::regclass
  ) then
    alter table public.monthly_incomes
      add constraint monthly_incomes_kind_check
      check (kind in ('income', 'expense'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Posting engine uses the schedule's kind as the transaction type
-- ---------------------------------------------------------------------------
drop function if exists public.materialize_monthly_incomes(date);
drop function if exists public.materialize_monthly_incomes(date, boolean);

create or replace function public.materialize_monthly_incomes(
  p_month date,
  p_include_manual boolean default false
)
returns integer
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_month date := date_trunc('month', p_month)::date;
  v_schedule public.monthly_incomes%rowtype;
  v_occurred date;
  v_created integer := 0;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  for v_schedule in
    select *
    from public.monthly_incomes
    where user_id = v_uid
      and is_active
      and (auto_post or p_include_manual)
      and start_month <= v_month
      and (end_month is null or end_month >= v_month)
  loop
    v_occurred := v_month + (v_schedule.day_of_month - 1);

    if v_occurred > current_date then
      continue;
    end if;

    insert into public.transactions (
      user_id, category_id, type, amount, description, occurred_on,
      recurring_income_id
    )
    values (
      v_uid,
      v_schedule.category_id,
      v_schedule.kind,
      v_schedule.amount,
      v_schedule.name,
      v_occurred,
      v_schedule.id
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
