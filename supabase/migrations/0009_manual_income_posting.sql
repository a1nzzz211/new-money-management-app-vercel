-- ============================================================================
-- Money Tracker - manual monthly income posting (2026-11-04)
--
-- The manual "Posting Bulan Ini" action should also post active schedules
-- that have auto_post = false. Automatic dashboard/page posting keeps using
-- the default (auto_post only).
--
-- Idempotent: safe to run more than once. Apply after 0001-0008.
-- ============================================================================

-- The old one-argument signature would become an ambiguous overload once the
-- optional second argument is added, so drop both signatures before recreating.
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
      and (auto_post or p_include_manual)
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
