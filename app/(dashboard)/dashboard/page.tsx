import { createClient } from "@/lib/supabase/server";
import {
  listMonthTransactions,
  listRecentTransactions,
  getMonthlySummary,
  listBudgetsForMonth,
  listGoalsWithProgress,
  listSavingsAccounts,
  getClosestUnpaidDebt,
  getMonthIncomeBase,
  getProfile,
  listMonthlyIncomes,
  ensureMonthlyIncomePosted,
} from "@/lib/data";
import {
  totalsByMonth,
  totalsFromSummary,
  byCategory,
  budgetStatuses,
  emptyMonthTotals,
  type MonthTotals,
} from "@/lib/analytics";
import { bulanIni, rentangBulan } from "@/lib/format";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export default async function DashboardPage() {
  const supabase = await createClient();
  const currentMonth = bulanIni();
  const prevMonth = rentangBulan(currentMonth, 2)[0];

  // Idempotent monthly posting; safe to run on every dashboard visit.
  await ensureMonthlyIncomePosted(supabase, currentMonth);

  const [
    currentMonthTxs,
    prevMonthTxs,
    recentTxs,
    summaryRows,
    budgets,
    goals,
    savingsAccounts,
    closestDebt,
    incomeBase,
    profile,
    monthlyIncomes,
  ] = await Promise.all([
    listMonthTransactions(supabase, currentMonth),
    listMonthTransactions(supabase, prevMonth),
    listRecentTransactions(supabase, 5),
    getMonthlySummary(supabase, 6),
    listBudgetsForMonth(supabase, currentMonth),
    listGoalsWithProgress(supabase),
    listSavingsAccounts(supabase),
    getClosestUnpaidDebt(supabase),
    getMonthIncomeBase(supabase, currentMonth),
    getProfile(supabase),
    listMonthlyIncomes(supabase),
  ]);

  const locale = profile?.locale ?? "id";
  const curTotals =
    totalsByMonth(currentMonthTxs)[currentMonth] ??
    emptyMonthTotals(currentMonth);
  const prevTotals =
    totalsByMonth(prevMonthTxs)[prevMonth] ?? emptyMonthTotals(prevMonth);
  const categories = byCategory(currentMonthTxs, locale);
  const budgetList = budgetStatuses(
    budgets,
    currentMonthTxs,
    incomeBase.base,
    profile?.budget_mode ?? "flexible",
  );

  const summaryMap = totalsFromSummary(summaryRows);
  const last6Months = rentangBulan(currentMonth, 6);
  const trendData: MonthTotals[] = last6Months.map(
    (month) => summaryMap[month] ?? emptyMonthTotals(month),
  );

  return (
    <DashboardOverview
      currentMonth={currentMonth}
      curTotals={curTotals}
      prevTotals={prevTotals}
      trendData={trendData}
      categories={categories}
      budgetList={budgetList}
      goals={goals}
      accounts={savingsAccounts}
      debt={closestDebt}
      recentTxs={recentTxs}
      gettingStarted={{
        dismissed: Boolean(profile?.getting_started_dismissed_at),
        hasIncome: monthlyIncomes.length > 0 || curTotals.income > 0,
        hasAccount: savingsAccounts.length > 0,
        hasGoal: goals.length > 0,
        hasBudget: budgets.length > 0,
        hasTransaction:
          currentMonthTxs.length > 0 || recentTxs.length > 0,
      }}
    />
  );
}
