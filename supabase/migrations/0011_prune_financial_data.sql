-- ============================================================================
-- Ainzz's Planner - prune all financial data (2026-11-06)
--
-- Deletes the signed-in user's financial ledger and planning data in one
-- transaction. Profile, preferences, avatar, and default categories are kept.
--
-- Idempotent: safe to run more than once. Apply after 0001-0010.
-- ============================================================================

create or replace function public.prune_financial_data()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_debt_payments integer := 0;
  v_debts integer := 0;
  v_contributions integer := 0;
  v_goals integer := 0;
  v_savings_accounts integer := 0;
  v_budgets integer := 0;
  v_transactions integer := 0;
  v_monthly_incomes integer := 0;
  v_categories integer := 0;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  delete from public.debt_payments where user_id = v_uid;
  get diagnostics v_debt_payments = row_count;

  delete from public.debts where user_id = v_uid;
  get diagnostics v_debts = row_count;

  delete from public.goal_contributions where user_id = v_uid;
  get diagnostics v_contributions = row_count;

  delete from public.savings_goals where user_id = v_uid;
  get diagnostics v_goals = row_count;

  delete from public.savings_accounts where user_id = v_uid;
  get diagnostics v_savings_accounts = row_count;

  delete from public.budgets where user_id = v_uid;
  get diagnostics v_budgets = row_count;

  delete from public.transactions where user_id = v_uid;
  get diagnostics v_transactions = row_count;

  delete from public.monthly_incomes where user_id = v_uid;
  get diagnostics v_monthly_incomes = row_count;

  -- Custom categories are user data; the seeded defaults stay so the app
  -- remains usable immediately after a prune.
  delete from public.categories
  where user_id = v_uid and is_default = false;
  get diagnostics v_categories = row_count;

  return jsonb_build_object(
    'transactions', v_transactions,
    'budgets', v_budgets,
    'goals', v_goals,
    'goal_contributions', v_contributions,
    'savings_accounts', v_savings_accounts,
    'monthly_incomes', v_monthly_incomes,
    'debts', v_debts,
    'debt_payments', v_debt_payments,
    'categories', v_categories
  );
end;
$$;

revoke all on function public.prune_financial_data() from public;
revoke all on function public.prune_financial_data() from anon;
grant execute on function public.prune_financial_data() to authenticated;
