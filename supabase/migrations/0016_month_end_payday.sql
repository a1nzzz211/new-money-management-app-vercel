-- ============================================================================
-- Money Tracker - month-end paydays (2026-11-11)
--
-- Indonesian salaries often land on the 30th or 31st. The schedule constraint
-- stopped at 28, and the posting math assumed the day always exists. Both are
-- fixed here: day_of_month accepts 1..31, and a day that the month does not
-- have posts on the month's last day (31 -> 30 in November, 28/29 in February).
--
-- Idempotent: safe to run more than once. Apply after 0015.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Allow 29..31
-- ---------------------------------------------------------------------------
alter table public.monthly_incomes
  drop constraint if exists monthly_incomes_day_of_month_check;

alter table public.monthly_incomes
  add constraint monthly_incomes_day_of_month_check
  check (day_of_month between 1 and 31);

-- ---------------------------------------------------------------------------
-- 2. Clamp the posting date to the month's last day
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
  v_last_day integer;
  v_day integer;
  v_created integer := 0;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  v_last_day := extract(
    day from (date_trunc('month', v_month) + interval '1 month - 1 day')
  )::integer;

  for v_schedule in
    select *
    from public.monthly_incomes
    where user_id = v_uid
      and is_active
      and (auto_post or p_include_manual)
      and start_month <= v_month
      and (end_month is null or end_month >= v_month)
  loop
    v_day := least(v_schedule.day_of_month, v_last_day);
    v_occurred := v_month + (v_day - 1);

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
