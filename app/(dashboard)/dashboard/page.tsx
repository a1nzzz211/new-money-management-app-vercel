import Link from "next/link";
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
  momChange,
  emptyMonthTotals,
  type MonthTotals,
} from "@/lib/analytics";
import { bulanIni, namaBulan, rentangBulan } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { Money } from "@/components/shared/money";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { BudgetSummaryWidget } from "@/components/dashboard/budget-summary-widget";
import { GoalsSummaryWidget } from "@/components/dashboard/goals-summary-widget";
import { SavingsSummaryWidget } from "@/components/dashboard/savings-summary-widget";
import { ClosestDebtWidget } from "@/components/dashboard/closest-debt-widget";
import { GettingStartedCard } from "@/components/dashboard/getting-started-card";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  PiggyBankIcon,
  PlusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  WalletMinimalIcon,
} from "lucide-react";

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

  // Aggregations
  const locale = profile?.locale ?? "id";
  const t = getDictionary(locale);
  const percent1 = new Intl.NumberFormat(locale === "en" ? "en-US" : "id-ID", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const percent0 = new Intl.NumberFormat(locale === "en" ? "en-US" : "id-ID", {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const curTotals =
    totalsByMonth(currentMonthTxs)[currentMonth] ??
    emptyMonthTotals(currentMonth);

  const prevTotals =
    totalsByMonth(prevMonthTxs)[prevMonth] ?? emptyMonthTotals(prevMonth);

  const expenseMoM = momChange(curTotals.expense, prevTotals.expense);
  const categories = byCategory(currentMonthTxs, locale);
  const budgetList = budgetStatuses(
    budgets,
    currentMonthTxs,
    incomeBase.base,
    profile?.budget_mode ?? "flexible",
  );

  // 6-month trend data
  const summaryMap = totalsFromSummary(summaryRows);
  const last6Months = rentangBulan(currentMonth, 6);
  const trendData: MonthTotals[] = last6Months.map(
    (m) => summaryMap[m] ?? emptyMonthTotals(m),
  );

  const incomeTxCount = currentMonthTxs.filter(
    (t) => t.type === "income",
  ).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Welcome / Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" data-tour="dashboard-header">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.dashSubtitle}{" "}
            <span className="font-semibold text-foreground">
              {namaBulan(currentMonth, locale)}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-tour="dashboard-actions">
          <Link
            href="/analisis"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <BarChart3Icon className="size-4" />
            {t.dashViewReport}
          </Link>
          <Link
            href="/transaksi"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            <PlusIcon className="size-4" />
            {t.dashRecord}
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5" data-tour="dashboard-metrics">
        {/* Focal: Net balance */}
        <Card className="relative overflow-hidden rounded-2xl border-0 bg-primary text-primary-foreground ring-0 sm:col-span-3 lg:col-span-2 dark:bg-brand-soft dark:text-foreground dark:ring-1 dark:ring-brand/20">
          <CardHeader className="flex flex-row items-start justify-between pb-2">
            <div>
              <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-primary-foreground/70 dark:text-muted-foreground">
                {t.netBalance}
              </CardTitle>
              <div
                aria-hidden
                className="mt-2 h-0.5 w-7 rounded-full bg-brand-bright dark:bg-brand"
              />
            </div>
            <div className="flex size-8 items-center justify-center rounded-md bg-primary-foreground/10 text-primary-foreground dark:bg-primary/10 dark:text-primary">
              <WalletMinimalIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tracking-tight sm:text-4xl">
              <Money value={curTotals.net} />
            </div>
            <p className="mt-1 text-xs text-primary-foreground/70 dark:text-muted-foreground">
              {curTotals.net >= 0 ? t.cashSurplus : t.cashDeficit}
            </p>
          </CardContent>
        </Card>

        {/* Pemasukan */}
        <Card className="sm:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {t.totalIncome}
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-md bg-positive/10 text-positive">
              <ArrowDownLeftIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight text-positive">
              <Money value={curTotals.income} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {incomeTxCount} {t.incomeTxSuffix}
            </p>
          </CardContent>
        </Card>

        {/* Pengeluaran */}
        <Card className="sm:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {t.totalExpense}
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-md bg-negative/10 text-negative">
              <ArrowUpRightIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight text-negative">
              <Money value={curTotals.expense} />
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              {expenseMoM !== null ? (
                <>
                  <span
                    className={`inline-flex items-center font-medium ${
                      expenseMoM > 0
                        ? "text-negative"
                        : expenseMoM < 0
                          ? "text-positive"
                          : "text-muted-foreground"
                    }`}
                  >
                    {expenseMoM > 0 ? (
                      <TrendingUpIcon className="mr-0.5 inline size-3.5" />
                    ) : expenseMoM < 0 ? (
                      <TrendingDownIcon className="mr-0.5 inline size-3.5" />
                    ) : null}
                    {expenseMoM > 0 ? "+" : ""}
                    {percent1.format(expenseMoM)}
                  </span>
                  <span>{t.vsLastMonth}</span>
                </>
              ) : (
                <span>{t.noLastMonth}</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabungan */}
        <Card className="sm:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {t.savingsInvestments}
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-md bg-info/10 text-info">
              <PiggyBankIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight text-info">
              <Money value={curTotals.savings} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.savingsRate}{" "}
              <span className="font-semibold text-foreground">
                {percent0.format(curTotals.savingsRate)}
              </span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Trend Chart + Category Breakdown */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Trend Chart (4 cols on lg) */}
        <Card className="lg:col-span-4" data-tour="dashboard-trend">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">
              {t.trendTitle}
            </CardTitle>
            <CardDescription className="text-xs">
              {t.trendDesc}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={trendData} />
          </CardContent>
        </Card>

        {/* Category Breakdown (3 cols on lg) */}
        <Card className="lg:col-span-3" data-tour="dashboard-categories">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">
                {t.expenseCategories}
              </CardTitle>
              <CardDescription className="text-xs">{t.monthPrefix} {namaBulan(currentMonth, locale)}</CardDescription>
            </div>
            <Link
              href="/analisis"
              className="text-xs font-medium text-brand hover:underline"
            >
              {t.dashViewReport} &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            <CategoryBreakdown categories={categories} locale={locale} />
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Recent Transactions + Budget/Goals widgets */}
      <div className="grid items-start gap-6 lg:grid-cols-7">
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Recent Transactions */}
          <Card data-tour="dashboard-recent">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">
                  {t.recentTransactions}
                </CardTitle>
                <CardDescription className="text-xs">{t.recentDesc}</CardDescription>
              </div>
              <Link
                href="/transaksi"
                className="text-xs font-medium text-brand hover:underline"
              >
                {t.viewAll} &rarr;
              </Link>
            </CardHeader>
            <CardContent>
              <RecentTransactions transactions={recentTxs} locale={locale} />
            </CardContent>
          </Card>

          {!profile?.getting_started_dismissed_at && (
            <div data-tour="dashboard-getting-started">
              <GettingStartedCard
                hasIncome={monthlyIncomes.length > 0 || curTotals.income > 0}
                hasAccount={savingsAccounts.length > 0}
                hasGoal={goals.length > 0}
                hasBudget={budgets.length > 0}
                hasTransaction={currentMonthTxs.length > 0 || recentTxs.length > 0}
              />
            </div>
          )}
        </div>

        {/* Quick Side Widgets (3 cols on lg) */}
        <div className="flex flex-col gap-4 lg:col-span-3 lg:content-start">
          {/* Budget + Goals */}
          <Card data-tour="dashboard-budget">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold">
                  {t.budgetStatus}
                </CardTitle>
                <CardDescription className="text-xs">
                  {namaBulan(currentMonth, locale)}
                </CardDescription>
              </div>
              <Link
                href="/anggaran"
                className="text-xs font-medium text-brand hover:underline"
              >
                {t.manage}
              </Link>
            </CardHeader>
            <CardContent>
              <BudgetSummaryWidget budgets={budgetList} locale={locale} />
            </CardContent>

            <div data-tour="dashboard-goals" className="border-t px-4 py-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.goals}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t.goalsProgressDesc}
                  </CardDescription>
                </div>
                <Link
                  href="/goals"
                  className="shrink-0 text-xs font-medium text-brand hover:underline"
                >
                  {t.manage}
                </Link>
              </div>
              <GoalsSummaryWidget goals={goals} locale={locale} />
            </div>
          </Card>

          {/* Debt + Savings */}
          <Card data-tour="dashboard-debt">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold">
                  {t.debtReminder}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t.debtReminderDesc}
                </CardDescription>
              </div>
              <Link
                href="/hutang"
                className="text-xs font-medium text-brand hover:underline"
              >
                {t.manage}
              </Link>
            </CardHeader>
            <CardContent>
              <ClosestDebtWidget debt={closestDebt} locale={locale} />
            </CardContent>

            <div data-tour="dashboard-savings" className="border-t px-4 py-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.savingsBalance}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t.savingsBalanceDesc}
                  </CardDescription>
                </div>
                <Link
                  href="/tabungan"
                  className="shrink-0 text-xs font-medium text-brand hover:underline"
                >
                  {t.manage}
                </Link>
              </div>
              <SavingsSummaryWidget accounts={savingsAccounts} locale={locale} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
