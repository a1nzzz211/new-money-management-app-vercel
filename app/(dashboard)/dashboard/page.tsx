import { createClient } from "@/lib/supabase/server";
import {
  listMonthTransactions,
  listRecentTransactions,
  getMonthlySummary,
  listBudgetsForMonth,
  listGoalsWithProgress,
  listSavingsAccounts,
  listDebts,
  listMonthlyIncomes,
  ensureMonthlyIncomePosted,
} from "@/lib/data";
import {
  totalsByMonth,
  totalsFromSummary,
  byCategory,
  budgetStatuses,
  debtRemaining,
  emptyMonthTotals,
  incomeBaseFrom,
  safeToSpend,
  type MonthTotals,
} from "@/lib/analytics";
import { akhirBulan, bulanIni, hariIni, rentangBulan } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { buildCashForecast } from "@/lib/cash-forecast";
import { isFeatureEnabled } from "@/lib/features";
import { scheduleCoversMonth } from "@/lib/income-schedule";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export default async function DashboardPage() {
  const supabase = await createClient();
  const currentMonth = bulanIni();
  const prevMonth = rentangBulan(currentMonth, 2)[0];
  const { locale, profile } = await getDashboardI18n();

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
    unpaidDebts,
    monthlyIncomes,
  ] = await Promise.all([
    listMonthTransactions(supabase, currentMonth),
    listMonthTransactions(supabase, prevMonth),
    listRecentTransactions(supabase, 5),
    getMonthlySummary(supabase, 6),
    listBudgetsForMonth(supabase, currentMonth),
    listGoalsWithProgress(supabase),
    listSavingsAccounts(supabase),
    listDebts(supabase, { status: "unpaid", direction: "payable" }),
    listMonthlyIncomes(supabase),
  ]);

  const income = incomeBaseFrom(
    currentMonthTxs,
    monthlyIncomes,
    currentMonth,
  );
  const curTotals =
    totalsByMonth(currentMonthTxs)[currentMonth] ??
    emptyMonthTotals(currentMonth);
  const prevTotals =
    totalsByMonth(prevMonthTxs)[prevMonth] ?? emptyMonthTotals(prevMonth);
  const categories = byCategory(currentMonthTxs, locale);
  const budgetList = budgetStatuses(
    budgets,
    currentMonthTxs,
    income.base,
    profile?.budget_mode ?? "flexible",
  );

  const monthEnd = akhirBulan(currentMonth);
  const billsDueThisMonth = unpaidDebts.filter(
    (item) => item.due_date <= monthEnd,
  );
  const safe = safeToSpend({
    month: currentMonth,
    income: curTotals.income,
    expense: curTotals.expense,
    savings: curTotals.savings,
    debtIn: curTotals.debtIn,
    debtOut: curTotals.debtOut,
    upcomingDebt: billsDueThisMonth.reduce(
      (sum, item) => sum + debtRemaining(item),
      0,
    ),
    upcomingCount: billsDueThisMonth.length,
  });

  const postedRecurringIds = currentMonthTxs
    .map((tx) => tx.recurring_income_id)
    .filter((id): id is string => Boolean(id));
  const forecast = isFeatureEnabled(profile, "cash_forecast")
    ? buildCashForecast({
        today: hariIni(),
        incomes: monthlyIncomes,
        debts: unpaidDebts,
        postedRecurringIds,
      })
    : null;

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
      debt={unpaidDebts[0] ?? null}
      safeToSpend={safe}
      forecast={forecast}
      monthEnd={monthEnd}
      recentTxs={recentTxs}
      layout={profile?.dashboard_layout ?? {}}
      gettingStarted={{
        dismissed: Boolean(profile?.getting_started_dismissed_at),
        hasIncome: monthlyIncomes.some(
          (schedule) =>
            schedule.kind === "income" &&
            schedule.is_active &&
            scheduleCoversMonth(schedule, currentMonth),
        ),
        hasAccount: savingsAccounts.length > 0,
        hasGoal: goals.length > 0,
        hasBudget: budgets.length > 0,
        hasTransaction:
          currentMonthTxs.length > 0 || recentTxs.length > 0,
      }}
    />
  );
}
