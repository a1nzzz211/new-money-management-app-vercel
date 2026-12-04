-- ============================================================================
-- Money Tracker - bounded posting month window (2026-12-04)
--
-- The posting RPC accepted any month, so an authenticated client could call it
-- directly in a loop for distant past months and bypass the income-post rate
-- limit. Only the previous, current, and next month are accepted; the existing
-- day clamp, today clamp, and month-level exists guard still decide what posts.
--
-- Idempotent: safe to run more than once. Apply after 0032.
-- ============================================================================

create or replace function public.materialize_monthly_incomes(
  p_month date,
  p_include_manual boolean default false,
  p_today date default current_date
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_month date := date_trunc('month', p_month)::date;
  v_current_month date := date_trunc('month', current_date)::date;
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

  if v_month < (v_current_month - interval '1 month')::date
    or v_month > (v_current_month + interval '1 month')::date then
    raise exception 'Bulan posting di luar rentang yang diizinkan';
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

revoke all on function public.materialize_monthly_incomes(
  date, boolean, date
) from public;
revoke all on function public.materialize_monthly_incomes(
  date, boolean, date
) from anon;
grant execute on function public.materialize_monthly_incomes(
  date, boolean, date
) to authenticated;
