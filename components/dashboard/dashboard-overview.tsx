"use client";

import Link from "next/link";
import { useState } from "react";
import { m } from "motion/react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  CalendarClockIcon,
  HandCoinsIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  TargetIcon,
  VaultIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { GettingStartedCard } from "@/components/dashboard/getting-started-card";
import { CashForecastCard } from "@/components/dashboard/cash-forecast-card";
import { CashFlowChart, type MonthPoint } from "@/components/dashboard/cash-flow-chart";
import { ProgressRing } from "@/components/dashboard/progress-ring";
import { EASE_OUT } from "@/components/motion/motion-tokens";
import { SlidingPill } from "@/components/motion/sliding-pill";
import { useCurrency } from "@/components/providers/currency-provider";
import { categoryDisplayName } from "@/lib/category-labels";
import { useFeature } from "@/components/providers/feature-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { toastError } from "@/components/providers/localized-toast";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { updateDashboardWidgets } from "@/lib/actions/profile";
import {
  DASHBOARD_WIDGET_KEYS,
  DASHBOARD_WIDGETS,
  hiddenDashboardWidgets,
  savedHiddenWidgets,
  type DashboardLayout,
  type DashboardWidgetKey,
} from "@/lib/dashboard-widgets";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  debtDueLabel,
  debtRemaining,
  momChange,
  type BudgetStatus,
  type CategorySlice,
  type MonthTotals,
  type SafeToSpend,
} from "@/lib/analytics";
import type {
  GoalWithProgress,
  TransactionWithCategory,
} from "@/lib/data";
import type { CashForecast } from "@/lib/cash-forecast";
import { namaBulan, namaBulanPendek, tanggalPendek } from "@/lib/format";
import { savingsAccountTypeLabel } from "@/lib/savings-labels";
import type { Debt, SavingsAccountBalance } from "@/lib/types";
import { cn } from "@/lib/utils";

const GOAL_COLORS = ["var(--brand)", "var(--info)", "var(--warning)"];

interface DashboardOverviewProps {
  currentMonth: string;
  curTotals: MonthTotals;
  prevTotals: MonthTotals;
  trendData: MonthTotals[];
  categories: CategorySlice[];
  budgetList: BudgetStatus[];
  goals: GoalWithProgress[];
  accounts: SavingsAccountBalance[];
  debt: Debt | null;
  safeToSpend: SafeToSpend;
  forecast: CashForecast | null;
  monthEnd: string;
  recentTxs: TransactionWithCategory[];
  layout: DashboardLayout;
  gettingStarted: {
    dismissed: boolean;
    hasIncome: boolean;
    hasAccount: boolean;
    hasGoal: boolean;
    hasBudget: boolean;
    hasTransaction: boolean;
  };
}

interface OverviewTransaction {
  id: string;
  name: string;
  meta: string;
  amount: number;
  type: "income" | "expense" | "savings" | "debt";
  icon: LucideIcon;
  tone: string;
}

interface OverviewBudget {
  id: string;
  name: string;
  spent: number;
  limit: number;
  usedPct: number;
  status: BudgetStatus["status"];
  color: string;
}

interface OverviewGoal {
  id: string;
  name: string;
  collected: number;
  target: number;
  progress: number;
  color: string;
}

interface OverviewAccount {
  id: string;
  name: string;
  balance: number;
  type: string;
  color: string;
}

interface OverviewDebt {
  id: string;
  name: string;
  amount: number;
  dueLabel: string;
}

interface OverviewCategory {
  id: string;
  name: string;
  amount: number;
  pct: number;
  color: string;
}

const RANGES = [
  { id: "1m", labelKey: "dashRange1" as const },
  { id: "3m", labelKey: "dashRange3" as const },
  { id: "6m", labelKey: "dashRange6" as const },
];

type RangeId = (typeof RANGES)[number]["id"];

function Sparkline({
  values,
  className,
}: {
  values: number[];
  className?: string;
}) {
  const width = 120;
  const height = 40;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = values.length > 1 ? (index / (values.length - 1)) * width : 0;
    const y = height - ((value - min) / range) * height;
    return [x, y] as const;
  });
  const line = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-12 w-32 overflow-visible", className)}
      aria-hidden
    >
      <m.path
        d={area}
        fill="var(--brand-bright)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.14 }}
        transition={{ duration: 0.8 }}
      />
      <m.path
        d={line}
        fill="none"
        stroke="var(--brand-bright)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
      />
    </svg>
  );
}

export function DashboardOverview({
  currentMonth,
  curTotals,
  prevTotals,
  trendData,
  categories,
  budgetList,
  goals,
  accounts,
  debt,
  safeToSpend,
  forecast,
  monthEnd,
  recentTxs,
  layout,
  gettingStarted,
}: DashboardOverviewProps) {
  const { format, formatShort } = useCurrency();
  const { locale, t } = useI18n();
  const [range, setRange] = useState<RangeId>("6m");
  const monthLabel = namaBulan(currentMonth, locale);

  const shelfEnabled = useFeature("widget_shelf");
  const forecastEnabled = useFeature("cash_forecast");
  const [shelfOpen, setShelfOpen] = useState(false);
  const [hiddenWidgets, setHiddenWidgets] = useState<string[]>(() =>
    savedHiddenWidgets(layout),
  );
  const [pendingWidget, setPendingWidget] = useState<DashboardWidgetKey | null>(
    null,
  );
  const hiddenSet = hiddenDashboardWidgets(
    { hidden: hiddenWidgets },
    shelfEnabled,
  );
  const showWidget = (key: DashboardWidgetKey) => !hiddenSet.has(key);

  const toggleWidget = (key: DashboardWidgetKey, visible: boolean) => {
    if (!shelfEnabled) return;

    const previous = hiddenWidgets;
    const next = visible
      ? previous.filter((item) => item !== key)
      : [...previous, key];

    setHiddenWidgets(next);
    setPendingWidget(key);

    void (async () => {
      const result = await updateDashboardWidgets({ hidden: next });
      setPendingWidget(null);

      if (!result.ok) {
        setHiddenWidgets(previous);
        toastError(result.error);
      }
    })();
  };

  const incomeChange = momChange(curTotals.income, prevTotals.income);
  const expenseChange = momChange(curTotals.expense, prevTotals.expense);

  const percent1 = new Intl.NumberFormat(locale === "en" ? "en-US" : "id-ID", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const percent0 = new Intl.NumberFormat(locale === "en" ? "en-US" : "id-ID", {
    style: "percent",
    maximumFractionDigits: 0,
  });

  const totalBudget = budgetList.reduce(
    (sum, item) => sum + (item.limitAvailable ? item.limit : 0),
    0,
  );
  const totalBudgetSpent = budgetList.reduce(
    (sum, item) => sum + (item.limitAvailable ? item.spent : 0),
    0,
  );
  const budgetLeft = budgetList.reduce(
    (sum, item) =>
      sum + Math.max((item.limitAvailable ? item.limit : 0) - item.spent, 0),
    0,
  );
  const budgetUsedPct =
    totalBudget > 0 ? Math.min(totalBudgetSpent / totalBudget, 1) : 0;

  const activeAccounts = accounts.filter((account) => !account.is_archived);
  const activeGoals = goals.filter((goal) => goal.status === "active");

  const trend: MonthPoint[] = trendData.map((point) => ({
    label: namaBulanPendek(point.month, locale),
    income: point.income,
    expense: point.expense,
  }));
  const rangeData =
    range === "1m"
      ? trend.slice(-1)
      : range === "3m"
        ? trend.slice(-3)
        : trend;
  const totalIncome = rangeData.reduce((sum, point) => sum + point.income, 0);
  const totalExpense = rangeData.reduce((sum, point) => sum + point.expense, 0);

  const categoriesView: OverviewCategory[] = categories.map((category) => ({
    id: category.categoryId,
    name: categoryDisplayName(category.name, locale),
    amount: category.total,
    pct: Math.round(category.share * 100),
    color: category.color,
  }));

  const transactionsView: OverviewTransaction[] = recentTxs.map(
    (transaction) => {
      const isIncome = transaction.type === "income";
      const isSavings = transaction.type === "savings";
      const isDebt = transaction.type === "debt";
      const icon = isIncome
        ? ArrowDownLeftIcon
        : isSavings
          ? VaultIcon
          : isDebt
            ? HandCoinsIcon
            : ArrowUpRightIcon;
      const tone = isIncome
        ? "bg-positive/10 text-positive"
        : isSavings
          ? "bg-info/10 text-info"
          : isDebt
            ? "bg-warning/10 text-warning"
            : "bg-negative/10 text-negative";

      return {
        id: transaction.id,
        name:
          transaction.description ||
          (transaction.category
            ? categoryDisplayName(transaction.category.name, locale)
            : t.transactionFallback),
        meta: `${
          transaction.category
            ? categoryDisplayName(transaction.category.name, locale)
            : t.noCategory
        } · ${tanggalPendek(transaction.occurred_on, locale)}`,
        amount: isIncome
          ? Number(transaction.amount)
          : -Number(transaction.amount),
        type: isIncome
          ? "income"
          : isSavings
            ? "savings"
            : isDebt
              ? "debt"
              : "expense",
        icon,
        tone,
      };
    },
  );

  const budgetsView: OverviewBudget[] = budgetList.map((item) => ({
    id: item.budget.id,
    name: item.budget.category
      ? categoryDisplayName(item.budget.category.name, locale)
      : t.noCategory,
    spent: item.spent,
    limit: item.limit,
    usedPct: item.usedPct,
    status: item.status,
    color: item.budget.category?.color ?? "var(--muted-foreground)",
  }));

  const goalsView: OverviewGoal[] = goals
    .filter((goal) => goal.status === "active")
    .map((goal, index) => ({
      id: goal.id,
      name: goal.name,
      collected: goal.saved,
      target: goal.target_amount,
      progress:
        goal.target_amount > 0
          ? Math.min(goal.saved / goal.target_amount, 1)
          : 0,
      color: GOAL_COLORS[index % GOAL_COLORS.length],
    }));

  const accountsView: OverviewAccount[] = activeAccounts
    .slice(0, 4)
    .map((account) => ({
      id: account.id,
      name: account.name,
      balance: account.balance,
      type: savingsAccountTypeLabel(account.account_type, locale),
      color: account.color,
    }));

  const debtView: OverviewDebt | null = debt
    ? {
        id: debt.id,
        name: debt.counterparty,
        amount: debtRemaining(debt),
        dueLabel: debtDueLabel(debt, undefined, locale),
      }
    : null;

  const incomeChangeLabel =
    incomeChange === null
      ? "—"
      : `${incomeChange > 0 ? "+" : ""}${percent1.format(incomeChange)}`;
  const expenseChangeLabel =
    expenseChange === null
      ? "—"
      : `${expenseChange > 0 ? "+" : ""}${percent1.format(expenseChange)}`;

  const showTrend = showWidget("trend");
  const showCategories = showWidget("categories");
  const showRecent = showWidget("recent");
  const showBudgets = showWidget("budgets");
  const showGoals = showWidget("goals");
  const showAccounts = showWidget("accounts");
  const showDebt = showWidget("debt");
  const leftVisible =
    showTrend || showCategories || showRecent || !gettingStarted.dismissed;
  const forecastVisible = Boolean(forecast) && forecastEnabled;
  const rightVisible =
    showBudgets || showGoals || showAccounts || showDebt || forecastVisible;

  return (
    <div className="flex flex-col gap-4">
      <m.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
            {t.dashOverview} · {monthLabel}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            {t.dashSubtitle}{" "}
            <span className="font-semibold text-foreground">{monthLabel}</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {shelfEnabled ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShelfOpen(true)}
              className="gap-1.5"
            >
              <SlidersHorizontalIcon className="size-3.5" />
              {t.customizeWidgets}
            </Button>
          ) : null}
          <Link
            href="/analisis"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <BarChart3Icon className="size-3.5" />
            {t.dashViewReport}
          </Link>
          <Link
            href="/transaksi"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            <PlusIcon className="size-3.5" />
            {t.dashRecord}
          </Link>
        </div>
      </m.div>

      <div className="grid gap-4 lg:grid-cols-3">
        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.05 }}
          className="lg:col-span-2"
        >
          <div className="relative h-full overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground sm:p-6 dark:bg-brand-soft dark:text-foreground">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
            />
            <span aria-hidden className="pointer-events-none absolute inset-0">
              <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
              <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
              <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
              <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
            </span>
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60 dark:text-muted-foreground">
                    {t.safeToSpend} · {t.safeToSpendUntil}{" "}
                    {tanggalPendek(monthEnd, locale)}
                  </p>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-brand-bright dark:bg-brand" />
                </div>
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/10 dark:bg-brand/15 dark:text-brand">
                  <WalletIcon className="size-4" />
                </div>
              </div>

              {safeToSpend.available ? (
                <>
                  <p
                    className={cn(
                      "mt-4 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl",
                      safeToSpend.amount < 0 && "text-negative",
                    )}
                  >
                    {format(safeToSpend.amount)}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary-foreground/70 dark:text-muted-foreground">
                    {safeToSpend.daysLeft > 0 ? (
                      <>
                        <span>
                          ≈ {format(safeToSpend.perDay)}{" "}
                          {t.safeToSpendPerDay}
                        </span>
                        <span aria-hidden>·</span>
                        <span>
                          {safeToSpend.upcomingCount}{" "}
                          {t.safeToSpendBillsDeducted}
                        </span>
                      </>
                    ) : (
                      <span>{t.safeToSpendMonthOver}</span>
                    )}
                  </div>

                  <details className="mt-4">
                    <summary className="w-fit cursor-pointer list-none font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60 transition-colors hover:text-primary-foreground dark:text-muted-foreground dark:hover:text-foreground [&::-webkit-details-marker]:hidden">
                      {t.safeToSpendDetails}
                    </summary>
                    <div className="mt-2 grid gap-1.5 rounded-lg bg-primary-foreground/5 p-3 text-xs dark:bg-muted/50">
                      {[
                        {
                          label: t.safeToSpendIncome,
                          value: safeToSpend.income + safeToSpend.debtIn,
                        },
                        { label: t.totalExpense, value: -safeToSpend.expense },
                        {
                          label: t.safeToSpendDebtPaid,
                          value: -safeToSpend.debtOut,
                        },
                        { label: t.navSavings, value: -safeToSpend.savings },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="text-primary-foreground/70 dark:text-muted-foreground">
                            {row.label}
                          </span>
                          <span
                            className={cn(
                              "font-mono tabular-nums",
                              row.value < 0 ? "text-negative" : "text-positive",
                            )}
                          >
                            {row.value > 0 ? "+" : ""}
                            {format(row.value)}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between gap-3 border-t border-primary-foreground/15 pt-1.5 font-medium dark:border-border">
                        <span>{t.netBalance}</span>
                        <span className="font-mono tabular-nums">
                          {format(safeToSpend.cashFlow)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-primary-foreground/70 dark:text-muted-foreground">
                          {t.safeToSpendBills}
                        </span>
                        <span className="font-mono tabular-nums text-negative">
                          −{format(safeToSpend.upcomingDebt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t border-primary-foreground/15 pt-1.5 font-semibold dark:border-border">
                        <span>{t.safeToSpend}</span>
                        <span className="font-mono tabular-nums">
                          {format(safeToSpend.amount)}
                        </span>
                      </div>
                    </div>
                  </details>
                </>
              ) : (
                <>
                  <p className="mt-4 text-2xl font-semibold tracking-tight">
                    {t.safeToSpendNoIncome}
                  </p>
                  <Link
                    href="/pemasukan"
                    className="mt-2 inline-block text-xs font-medium text-brand-bright hover:underline dark:text-brand"
                  >
                    {t.safeToSpendAddIncome}
                  </Link>
                </>
              )}

              <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                <div className="flex gap-5 text-xs">
                  <div>
                    <p className="text-primary-foreground/60 dark:text-muted-foreground">
                      {t.dashAccounts}
                    </p>
                    <p className="mt-0.5 font-semibold">
                      {activeAccounts.length} {t.active}
                    </p>
                  </div>
                  <div>
                    <p className="text-primary-foreground/60 dark:text-muted-foreground">
                      {t.goals}
                    </p>
                    <p className="mt-0.5 font-semibold">
                      {activeGoals.length} {t.active}
                    </p>
                  </div>
                </div>
                <Sparkline values={trendData.map((point) => point.net)} />
              </div>
            </div>
          </div>
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.1 }}
        >
          <Card className="flex h-full flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-sm font-semibold">
                  {t.dashCashFlow}
                </CardTitle>
                <CardDescription className="text-xs">
                  {monthLabel}
                </CardDescription>
              </div>
              <BarChart3Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-5">
              <div className="flex items-center gap-4">
                <ProgressRing
                  value={curTotals.savingsRate}
                  size={92}
                  stroke={8}
                  color="var(--info)"
                  centerClassName="text-sm"
                />
                <div className="flex-1 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-positive" />
                    <span className="text-muted-foreground">
                      {t.typeIncome}
                    </span>
                    <span className="ml-auto font-mono font-semibold text-positive">
                      {formatShort(curTotals.income)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-negative" />
                    <span className="text-muted-foreground">
                      {t.typeExpense}
                    </span>
                    <span className="ml-auto font-mono font-semibold text-negative">
                      {formatShort(curTotals.expense)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-info" />
                    <span className="text-muted-foreground">
                      {t.navSavings}
                    </span>
                    <span className="ml-auto font-mono font-semibold text-info">
                      {formatShort(curTotals.savings)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{t.remainingBudget}</span>
                  <span className="font-mono text-foreground">
                    {format(budgetLeft)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.round(budgetUsedPct * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  {percent0.format(budgetUsedPct)} {t.usedPercent}
                </p>
              </div>
            </CardContent>
          </Card>
        </m.div>
      </div>

      <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.15 }}
        className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border bg-card shadow-xs lg:grid-cols-4 lg:divide-y-0"
      >
        {[
          {
            label: t.typeIncome,
            value: format(curTotals.income),
            icon: ArrowDownLeftIcon,
            tone: "bg-positive/10 text-positive",
            trend: incomeChangeLabel,
            trendTone:
              incomeChange !== null && incomeChange < 0
                ? "text-negative"
                : "text-positive",
            note: t.vsLastMonth,
          },
          {
            label: t.typeExpense,
            value: format(curTotals.expense),
            icon: ArrowUpRightIcon,
            tone: "bg-negative/10 text-negative",
            trend: expenseChangeLabel,
            trendTone:
              expenseChange !== null && expenseChange > 0
                ? "text-negative"
                : "text-positive",
            note: t.vsLastMonth,
          },
          {
            label: t.navSavings,
            value: format(curTotals.savings),
            icon: VaultIcon,
            tone: "bg-info/10 text-info",
            trend: percent0.format(curTotals.savingsRate),
            trendTone: "text-info",
            note: t.savingsRate,
          },
          {
            label: t.remainingBudget,
            value: format(budgetLeft),
            icon: TargetIcon,
            tone: "bg-warning/10 text-warning",
            trend: percent0.format(budgetUsedPct),
            trendTone: "text-warning",
            note: t.usedPercent,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  {metric.label}
                </span>
                <div
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md",
                    metric.tone,
                  )}
                >
                  <Icon className="size-3.5" />
                </div>
              </div>
              <div>
                <p className="text-lg font-semibold tabular-nums">
                  {metric.value}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span
                    className={cn("font-mono font-medium", metric.trendTone)}
                  >
                    {metric.trend}
                  </span>
                  <span>{metric.note}</span>
                </div>
              </div>
            </div>
          );
        })}
      </m.div>

      <div
        className={cn(
          "grid grid-cols-1 gap-4",
          leftVisible && rightVisible && "xl:grid-cols-[1.55fr_1fr]",
          !leftVisible && !rightVisible && "hidden",
        )}
      >
        <div className={cn("flex flex-col gap-4", !leftVisible && "hidden")}>
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.2 }}
            className={showTrend ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.dashCashFlowTrend}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t.trendDesc}
                  </CardDescription>
                </div>
                <div className="flex self-start rounded-lg bg-muted p-0.5">
                  {RANGES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={range === item.id}
                      onClick={() => setRange(item.id)}
                      className={cn(
                        "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                        range === item.id
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {range === item.id ? (
                        <SlidingPill
                          layoutId="dashboard-range-pill"
                          className="bg-card shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10">{t[item.labelKey]}</span>
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <CashFlowChart
                  key={range}
                  data={rangeData}
                  formatValue={format}
                  formatShort={formatShort}
                />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground">
                  <span>
                    {t.typeIncome}:{" "}
                    <span className="font-mono text-positive">
                      {formatShort(totalIncome)}
                    </span>
                  </span>
                  <span>
                    {t.typeExpense}:{" "}
                    <span className="font-mono text-negative">
                      {formatShort(totalExpense)}
                    </span>
                  </span>
                </div>
              </CardContent>
            </Card>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.25 }}
            className={showCategories ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.expenseCategories}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t.monthPrefix} {monthLabel}
                  </CardDescription>
                </div>
                <Link
                  href="/analisis"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t.dashViewReport}
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {categoriesView.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    {t.dashNoCategories}
                  </p>
                ) : (
                  categoriesView.map((category) => (
                    <div key={category.id}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="size-1.5 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {format(category.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${category.pct}%`,
                            backgroundColor: category.color,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.3 }}
            className={showRecent ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.recentTransactions}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t.recentDesc}
                  </CardDescription>
                </div>
                <Link
                  href="/transaksi"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t.viewAll}
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {transactionsView.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">
                    {t.noTransactionsTitle}
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {transactionsView.map((transaction) => {
                      const Icon = transaction.icon;
                      return (
                        <div
                          key={transaction.id}
                          className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                        >
                          <div
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-lg",
                              transaction.tone,
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {transaction.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {transaction.meta}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 font-mono text-sm font-semibold tabular-nums",
                              transaction.type === "savings"
                                ? "text-info"
                                : transaction.type === "debt"
                                  ? "text-warning"
                                  : transaction.amount > 0
                                    ? "text-positive"
                                    : "text-negative",
                            )}
                          >
                            {transaction.amount > 0 ? "+" : ""}
                            {format(transaction.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </m.div>

          {!gettingStarted.dismissed && (
            <GettingStartedCard
              hasIncome={gettingStarted.hasIncome}
              hasAccount={gettingStarted.hasAccount}
              hasGoal={gettingStarted.hasGoal}
              hasBudget={gettingStarted.hasBudget}
              hasTransaction={gettingStarted.hasTransaction}
            />
          )}
        </div>

        <div className={cn("flex flex-col gap-4", !rightVisible && "hidden")}>
          {forecast && forecastEnabled ? (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.2 }}
            >
              <CashForecastCard forecast={forecast} />
            </m.div>
          ) : null}

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.22 }}
            className={showBudgets ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.navBudgets}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {monthLabel}
                  </CardDescription>
                </div>
                <Link
                  href="/anggaran"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t.manage}
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {budgetsView.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    {t.dashNoBudgets}
                  </p>
                ) : (
                  budgetsView.map((budget) => {
                    const unavailable = budget.status === "unavailable";
                    const pct = Math.min(
                      100,
                      Math.round(budget.usedPct * 100),
                    );
                    return (
                      <div key={budget.id}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: budget.color }}
                            />
                            {budget.name}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {formatShort(budget.spent)} /{" "}
                            {unavailable
                              ? t.noLimitValue
                              : formatShort(budget.limit)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              budget.status === "over"
                                ? "bg-negative"
                                : budget.status === "warning"
                                  ? "bg-warning"
                                  : unavailable
                                    ? "bg-muted-foreground"
                                    : "bg-positive",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>
                            {unavailable ? (
                              "—"
                            ) : (
                              <>
                                {pct}% {t.usedPercent}
                              </>
                            )}
                          </span>
                          <span
                            className={cn(
                              budget.status === "over"
                                ? "text-negative"
                                : budget.status === "warning"
                                  ? "text-warning"
                                  : unavailable
                                    ? "text-muted-foreground"
                                    : "text-positive",
                            )}
                          >
                            {budget.status === "over"
                              ? t.budgetOver
                              : budget.status === "warning"
                                ? t.budgetWarning
                                : unavailable
                                  ? t.budgetUnavailable
                                  : t.budgetSafe}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div className="flex items-center justify-between border-t pt-3 text-[11px]">
                  <span className="text-muted-foreground">
                    {t.remainingBudget}
                  </span>
                  <span className="font-mono font-semibold">
                    {format(budgetLeft)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.27 }}
            className={showGoals ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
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
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t.manage}
                </Link>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                {goalsView.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground sm:col-span-3 xl:col-span-1">
                    {t.dashNoGoals}
                  </p>
                ) : (
                  goalsView.map((goal) => (
                    <div
                      key={goal.id}
                      className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3"
                    >
                      <ProgressRing
                        value={goal.progress}
                        size={52}
                        stroke={5}
                        color={goal.color}
                        centerClassName="text-[9px]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {goal.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatShort(goal.collected)} /{" "}
                          {formatShort(goal.target)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.29 }}
            className={showAccounts ? undefined : "hidden"}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t.dashAccounts}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {activeAccounts.length} {t.accountsActiveCount}
                  </CardDescription>
                </div>
                <Link
                  href="/tabungan"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t.manage}
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {accountsView.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    {t.noSavingsAccounts}
                  </p>
                ) : (
                  accountsView.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center gap-3 rounded-lg border bg-muted/20 px-3 py-2"
                    >
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: account.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">
                          {account.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {account.type}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {format(account.balance)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.32 }}
            className={showDebt ? undefined : "hidden"}
          >
            {debtView ? (
              <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-warning/10 text-warning">
                    <CalendarClockIcon className="size-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-warning">
                      {t.dashNextBill}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {debtView.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {debtView.dueLabel}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-warning">
                    {format(debtView.amount)}
                  </span>
                </div>
                <Link
                  href="/hutang"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-3 w-full",
                  )}
                >
                  {t.payDebt}
                </Link>
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-4 text-xs text-muted-foreground">
                {t.dashNoBill}
              </div>
            )}
          </m.div>
        </div>
      </div>

      {shelfEnabled ? (
        <Dialog open={shelfOpen} onOpenChange={setShelfOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t.customizeWidgetsTitle}</DialogTitle>
              <DialogDescription>{t.customizeWidgetsDesc}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col divide-y">
              {DASHBOARD_WIDGET_KEYS.map((key) => {
                const label = t[DASHBOARD_WIDGETS[key].labelKey];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-sm text-foreground">{label}</span>
                    <Switch
                      checked={!hiddenSet.has(key)}
                      onCheckedChange={(next) => toggleWidget(key, next)}
                      disabled={pendingWidget === key}
                      aria-label={label}
                    />
                  </div>
                );
              })}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShelfOpen(false)}
              >
                {t.customizeWidgetsDone}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
