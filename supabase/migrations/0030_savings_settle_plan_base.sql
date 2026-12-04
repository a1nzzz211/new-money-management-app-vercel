-- ============================================================================
-- Ainzz's Planner - savings settle plan base (2026-12-04)
--
-- The savings target was sized from received income alone, so a month that
-- received more than the scheduled plan settled more than the plan. The
-- caller now passes the scheduled income total for the month; the target is
-- capped at the smaller of received income and that plan. A null plan base
-- means no schedule applies, so received income is used as before.
--
-- The old six-argument signature is dropped first because adding a parameter
-- would otherwise create an overload and make six-argument calls ambiguous.
--
-- Idempotent: safe to run more than once. Apply after 0029, then reload the
-- app so the settle calls send p_plan_base.
-- ============================================================================

drop function if exists public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
);

create or replace function public.settle_auto_savings(
  p_rule_id uuid,
  p_month date,
  p_occurred_on date,
  p_max_amount numeric,
  p_description text,
  p_manual boolean default false,
  p_plan_base numeric default null
)
returns numeric
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rule public.savings_rules%rowtype;
  v_account public.savings_accounts%rowtype;
  v_month date := date_trunc('month', p_month)::date;
  v_income numeric;
  v_funded numeric;
  v_target numeric;
  v_entry public.savings_rule_settlements%rowtype;
  v_amount numeric;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_occurred_on < v_month
     or p_occurred_on >= (v_month + interval '1 month') then
    raise exception 'Tanggal setoran di luar bulan yang dipilih';
  end if;

  select * into v_rule
  from public.savings_rules
  where id = p_rule_id and user_id = v_uid
  for update;

  if not found
     or not v_rule.is_active
     or (not v_rule.auto_deposit and not p_manual) then
    return 0;
  end if;

  select * into v_account
  from public.savings_accounts
  where id = v_rule.account_id
    and user_id = v_uid
    and not is_archived;

  if not found then
    return 0;
  end if;

  insert into public.savings_rule_settlements (user_id, rule_id, month)
  values (v_uid, p_rule_id, v_month)
  on conflict (user_id, rule_id, month) do nothing;

  select * into v_entry
  from public.savings_rule_settlements
  where user_id = v_uid and rule_id = p_rule_id and month = v_month
  for update;

  select coalesce(sum(amount), 0) into v_income
  from public.transactions
  where user_id = v_uid
    and type = 'income'
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month')
    and occurred_on <= p_occurred_on;

  select coalesce(sum(amount), 0) into v_funded
  from public.transactions
  where user_id = v_uid
    and type = 'savings'
    and category_id = v_account.category_id
    and (savings_flow is null or savings_flow <> 'withdrawal')
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month');

  -- Stored money is IDR, so round to whole rupiah and never create
  -- sub-rupiah gaps that the UI cannot show. Received income above the
  -- scheduled plan does not raise the target.
  v_target := round(
    least(v_income, coalesce(p_plan_base, v_income)) * v_rule.percent / 100
  );

  v_amount := least(
    greatest(v_target - v_funded, 0),
    greatest(coalesce(p_max_amount, 0), 0)
  );

  if v_amount <= 0 then
    update public.savings_rule_settlements
    set target_amount = v_target
    where id = v_entry.id;
    return 0;
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on, savings_flow
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    v_amount,
    coalesce(nullif(trim(p_description), ''), 'Setoran otomatis'),
    p_occurred_on,
    'deposit'
  )
  returning id into v_transaction;

  update public.savings_rule_settlements
  set target_amount = v_target,
      settled_amount = settled_amount + v_amount,
      last_transaction_id = v_transaction
  where id = v_entry.id;

  return v_amount;
end;
$$;

revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean, numeric
) from public;
revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean, numeric
) from anon;
grant execute on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean, numeric
) to authenticated;
