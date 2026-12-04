-- ============================================================================
-- Standalone bundle for the /pemasukan flow fixes
--
-- Use this file when you apply the change through the Supabase dashboard
-- instead of the migrations folder. It mirrors, in order:
--
--   1. supabase/migrations/0028_recurring_month_guard.sql
--   2. supabase/migrations/0029_recurring_post_anchor.sql
--
-- Run the whole file once in the SQL editor of the preview project, verify the
-- guard, then run it on production before merging the code. Safe to run more
-- than once.
--
-- If another migration is added to this fix, append its full SQL here and
-- update this list.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 0028_recurring_month_guard.sql
-- ----------------------------------------------------------------------------
-- A schedule could post twice in one month after its day_of_month was edited,
-- because transactions_recurring_month_key is (user, schedule, occurred_on).
-- The posting loop now skips a schedule that already has a transaction inside
-- the target month. The unique index stays as the concurrency backstop.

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
    -- One posting per schedule per month, even if day_of_month changed after
    -- the first posting.
    if exists (
      select 1
      from public.transactions
      where user_id = v_uid
        and recurring_income_id = v_schedule.id
        and occurred_on >= v_month
        and occurred_on < (v_month + interval '1 month')::date
    ) then
      continue;
    end if;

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

-- ----------------------------------------------------------------------------
-- 0029_recurring_post_anchor.sql
-- ----------------------------------------------------------------------------
-- The posting RPC used the database's current_date (UTC by default) while the
-- page decides "due" with the app timezone. When the app date was ahead of the
-- database, a manual schedule could be confirmed and then post nothing. The
-- caller now passes the app date, clamped to one day either side of the
-- database date so a direct call cannot post a distant future month.

drop function if exists public.materialize_monthly_incomes(date);
drop function if exists public.materialize_monthly_incomes(date, boolean);
drop function if exists public.materialize_monthly_incomes(date, boolean, date);

create or replace function public.materialize_monthly_incomes(
  p_month date,
  p_include_manual boolean default false,
  p_today date default current_date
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
  v_today date := least(
    greatest(coalesce(p_today, current_date), current_date - 1),
    current_date + 1
  );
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
    -- One posting per schedule per month, even if day_of_month changed after
    -- the first posting.
    if exists (
      select 1
      from public.transactions
      where user_id = v_uid
        and recurring_income_id = v_schedule.id
        and occurred_on >= v_month
        and occurred_on < (v_month + interval '1 month')::date
    ) then
      continue;
    end if;

    v_day := least(v_schedule.day_of_month, v_last_day);
    v_occurred := v_month + (v_day - 1);

    if v_occurred > v_today then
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

commit;
