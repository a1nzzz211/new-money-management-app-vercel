import { differenceInCalendarDays, endOfMonth, parseISO } from "date-fns";
import type { MonthlySummaryRow, TransactionWithCategory } from "@/lib/data";
import type { BudgetWithCategory } from "@/lib/data";
import type { BudgetMode, Debt, MonthlyIncome } from "@/lib/types";
import type { AppLocale } from "@/lib/types";
import {
  awalBulan,
  hariDalamBulan,
  hariIni,
  rentangBulan,
} from "@/lib/format";

export const ANALYTICS_RANGES = [1, 3, 6, 12] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];
export const DEFAULT_ANALYTICS_RANGE: AnalyticsRange = 6;

/** Normalize a `range` URL param, falling back to the default range. */
export function parseAnalyticsRange(
  value: string | null | undefined,
): AnalyticsRange {
  const numeric = Number(value);
  return (ANALYTICS_RANGES as readonly number[]).includes(numeric)
    ? (numeric as AnalyticsRange)
    : DEFAULT_ANALYTICS_RANGE;
}

export interface MonthTotals {
  month: string; // yyyy-MM
  income: number;
  expense: number;
  savings: number; // net: deposits - withdrawals
  savingsIn: number;
  savingsOut: number;
  debtIn: number;
  debtOut: number;
  net: number; // cash flow
  savingsRate: number; // savings / income (0 when income === 0)
  netMargin: number; // net / income (0 when income === 0)
}

export function emptyMonthTotals(month: string): MonthTotals {
  return {
    month,
    income: 0,
    expense: 0,
    savings: 0,
    savingsIn: 0,
    savingsOut: 0,
    debtIn: 0,
    debtOut: 0,
    net: 0,
    savingsRate: 0,
    netMargin: 0,
  };
}

/** Shared finalization so totalsByMonth/totalsFromSummary cannot drift. */
function finalizeTotals(
  acc: Record<string, MonthTotals>,
): Record<string, MonthTotals> {
  for (const m of Object.values(acc)) {
    m.savings = m.savingsIn - m.savingsOut;
    m.net = m.income + m.debtIn - m.expense - m.debtOut - m.savings;
    m.savingsRate = m.income > 0 ? m.savings / m.income : 0;
    m.netMargin = m.income > 0 ? m.net / m.income : 0;
  }
  return acc;
}

function accumulateTransaction(
  m: MonthTotals,
  tx: Pick<TransactionWithCategory, "type" | "amount" | "savings_flow" | "debt_flow">,
): void {
  const value = Number(tx.amount);
  if (tx.type === "income") {
    m.income += value;
  } else if (tx.type === "expense") {
    m.expense += value;
  } else if (tx.type === "savings") {
    if (tx.savings_flow === "withdrawal") m.savingsOut += value;
    else m.savingsIn += value;
  } else if (tx.type === "debt") {
    if (tx.debt_flow === "payment") m.debtOut += value;
    else m.debtIn += value;
  }
}

/** Aggregate raw transactions into per-month totals. */
export function totalsByMonth(
  txs: TransactionWithCategory[],
): Record<string, MonthTotals> {
  const acc: Record<string, MonthTotals> = {};
  for (const t of txs) {
    const key = t.occurred_on.slice(0, 7);
    const m = (acc[key] ??= emptyMonthTotals(key));
    accumulateTransaction(m, t);
  }
  return finalizeTotals(acc);
}

/** Aggregate raw transactions into per-day totals keyed by yyyy-MM-dd. */
export function totalsByDay(
  txs: TransactionWithCategory[],
): Record<string, MonthTotals> {
  const acc: Record<string, MonthTotals> = {};
  for (const t of txs) {
    const key = t.occurred_on.slice(0, 10);
    const m = (acc[key] ??= emptyMonthTotals(key));
    accumulateTransaction(m, t);
  }
  return finalizeTotals(acc);
}

/** Aggregate the monthly_summary view rows into MonthTotals keyed by yyyy-MM. */
export function totalsFromSummary(
  rows: MonthlySummaryRow[],
): Record<string, MonthTotals> {
  const acc: Record<string, MonthTotals> = {};
  for (const r of rows) {
    const key = r.month.slice(0, 7);
    const m = (acc[key] ??= emptyMonthTotals(key));
    const value = Number(r.total);
    if (r.type === "income") {
      m.income += value;
    } else if (r.type === "expense") {
      m.expense += value;
    } else if (r.type === "savings") {
      if (r.savings_flow === "withdrawal") m.savingsOut += value;
      else m.savingsIn += value;
    } else if (r.type === "debt") {
      if (r.debt_flow === "payment") m.debtOut += value;
      else m.debtIn += value;
    }
  }
  return finalizeTotals(acc);
}

export interface CategorySlice {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  share: number; // fraction of the whole
  count: number;
}

/** Break an expense set down by category, sorted desc. */
export function byCategory(
  txs: TransactionWithCategory[],
  locale: AppLocale = "id",
): CategorySlice[] {
  const acc: Record<string, CategorySlice> = {};
  let grand = 0;
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const id = t.category_id ?? "none";
    const slice = (acc[id] ??= {
      categoryId: id,
      name:
        t.category?.name ??
        (locale === "en" ? "Uncategorized" : "Tanpa kategori"),
      color: t.category?.color ?? "#6b7280",
      total: 0,
      share: 0,
      count: 0,
    });
    slice.total += Number(t.amount);
    slice.count += 1;
    grand += Number(t.amount);
  }
  const list = Object.values(acc);
  for (const s of list) s.share = grand > 0 ? s.total / grand : 0;
  return list.sort((a, b) => b.total - a.total);
}

/** Month-over-month percentage change of expense between two keys. */
export function momChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

/** Average daily spend across a period, given its total number of days. */
export function dailyAverage(expense: number, days: number): number {
  return days > 0 ? expense / days : 0;
}

/** Number of calendar days in an inclusive `yyyy-MM` month range. */
export function daysInRange(fromMonth: string, toMonth: string): number {
  const start = parseISO(`${fromMonth}-01`);
  const end = endOfMonth(parseISO(`${toMonth}-01`));
  return differenceInCalendarDays(end, start) + 1;
}

export type BudgetHealth = "safe" | "warning" | "over" | "unavailable";

export interface BudgetStatus {
  budget: BudgetWithCategory;
  /** Effective limit after applying fixed/percent mode. */
  limit: number;
  /** False when a percentage budget has no income base to calculate from. */
  limitAvailable: boolean;
  spent: number;
  remaining: number;
  usedPct: number; // 0..n (can exceed 1)
  over: boolean;
  status: BudgetHealth;
  /** Effective enforcement: budget override or profile default. */
  enforcement: BudgetMode;
}

/** Effective nominal limit for a budget, given the month's income base. */
export function effectiveBudgetLimit(
  budget: Pick<BudgetWithCategory, "limit_mode" | "limit_amount" | "limit_percent">,
  incomeBase: number,
): number {
  if (budget.limit_mode === "percent") {
    return (Number(budget.limit_percent ?? 0) / 100) * incomeBase;
  }
  return Number(budget.limit_amount ?? 0);
}

/**
 * Cash left after income, expenses, debt payments, and savings movements.
 * This is the same "Arus Kas Bersih" shown on `/transaksi`.
 */
export function netCashFlow(totals: {
  income: number;
  expense: number;
  savings: number;
  debtIn: number;
  debtOut: number;
}): number {
  return (
    totals.income +
    totals.debtIn -
    totals.expense -
    totals.debtOut -
    totals.savings
  );
}

/** The part of a budget a transaction form needs to preview. */
export interface BudgetPreview {
  limit: number;
  spent: number;
  remaining: number;
  usedPct: number;
  enforcement: BudgetMode;
  limitAvailable: boolean;
}

export interface BudgetProjection {
  remainingAfter: number;
  usedPctAfter: number;
  overAfter: boolean;
}

/** Budget position after adding `amount` to a category's spending. */
export function projectBudget(
  preview: Pick<BudgetPreview, "limit" | "spent">,
  amount: number,
): BudgetProjection {
  const spentAfter = preview.spent + Math.max(amount, 0);
  return {
    remainingAfter: preview.limit - spentAfter,
    usedPctAfter: preview.limit > 0 ? spentAfter / preview.limit : 0,
    overAfter: preview.limit > 0 && spentAfter > preview.limit,
  };
}

export interface SafeToSpendInput {
  month: string; // yyyy-MM
  income: number; // received income only
  expense: number;
  savings: number; // net: deposits - withdrawals
  debtIn: number;
  debtOut: number;
  upcomingDebt: number; // unpaid bills due on or before the end of `month`
  upcomingCount: number;
}

export interface SafeToSpend extends SafeToSpendInput {
  available: boolean;
  amount: number;
  cashFlow: number;
  daysLeft: number;
  perDay: number;
}

/**
 * Cash left for the rest of the month after bills that are already known.
 * Uses received income, not the planned income base: counting salary that has
 * not arrived would suggest spending money the account does not hold yet.
 * A negative result is returned as-is instead of clamped, so over-commitment
 * stays visible.
 */
export function safeToSpend(
  input: SafeToSpendInput,
  today: string = hariIni(),
): SafeToSpend {
  const cashFlow = netCashFlow(input);
  const amount = cashFlow - input.upcomingDebt;
  const monthKey = today.slice(0, 7);
  const daysLeft =
    input.month < monthKey
      ? 0
      : input.month === monthKey
        ? hariDalamBulan(monthKey).filter((day) => day >= today).length
        : hariDalamBulan(input.month).length;

  return {
    ...input,
    available: input.income > 0 || input.debtIn > 0,
    amount,
    cashFlow,
    daysLeft,
    perDay: daysLeft > 0 ? amount / daysLeft : 0,
  };
}

export interface IncomeScheduleInput {
  id: string;
  amount: number;
  start_month: string;
  end_month: string | null;
  is_active: boolean;
  kind: "income" | "expense";
}

/**
 * Income base for a month from rows already in hand. Actual income plus
 * active recurring income that has not been posted yet, so a small manual
 * entry cannot hide a scheduled salary that lands later.
 */
export function incomeBaseFrom(
  txs: Array<
    Pick<TransactionWithCategory, "type" | "amount" | "recurring_income_id">
  >,
  incomes: IncomeScheduleInput[],
  month: string,
): { actual: number; planned: number; base: number } {
  const incomeTxs = txs.filter((tx) => tx.type === "income");
  const actual = incomeTxs.reduce(
    (sum, tx) => sum + Number(tx.amount),
    0,
  );
  const monthStart = `${month}-01`;
  const plannedIncomes = incomes.filter(
    (income) =>
      income.is_active &&
      income.kind === "income" &&
      income.start_month <= monthStart &&
      (!income.end_month || income.end_month >= monthStart),
  );
  const planned = plannedIncomes.reduce(
    (sum, income) => sum + Number(income.amount),
    0,
  );
  const postedRecurringIds = new Set(
    incomeTxs
      .map((tx) => tx.recurring_income_id)
      .filter((id): id is string => Boolean(id)),
  );
  const outstandingPlanned = plannedIncomes
    .filter((income) => !postedRecurringIds.has(income.id))
    .reduce((sum, income) => sum + Number(income.amount), 0);

  return { actual, planned, base: actual + outstandingPlanned };
}

export interface BudgetAllocation {
  incomeBase: number;
  allocated: number;
  remaining: number;
  usedPct: number;
}

/**
 * How much of the month's income is already assigned to budget limits.
 * Pass `excludeBudgetId` while editing so the current budget can grow.
 */
export function budgetAllocation(
  budgets: BudgetWithCategory[],
  incomeBase: number,
  excludeBudgetId?: string,
  savingsAmount = 0,
): BudgetAllocation {
  const allocated =
    budgets.reduce(
      (sum, budget) =>
        budget.id === excludeBudgetId
          ? sum
          : sum + effectiveBudgetLimit(budget, incomeBase),
      0,
    ) + Math.max(Number(savingsAmount), 0);

  return {
    incomeBase,
    allocated,
    remaining: incomeBase - allocated,
    usedPct: incomeBase > 0 ? allocated / incomeBase : 0,
  };
}

/** Whole-rupiah savings target for a percentage of income. */
export function savingsTarget(percent: number, income: number): number {
  return Math.round((Number(percent) / 100) * Math.max(Number(income), 0));
}

/** True when expense limits plus savings rules would exceed the income base. */
export function savingsAllocationExceeds(
  expenseAmount: number,
  savingsPercent: number,
  incomeBase: number,
): boolean {
  return (
    Math.max(Number(expenseAmount), 0) +
      savingsTarget(savingsPercent, incomeBase) >
    Math.max(Number(incomeBase), 0) + 0.01
  );
}

/** Income dated on or before `asOf`, the basis for an actionable deposit. */
export function receivedIncomeForMonth(
  txs: Array<
    Pick<TransactionWithCategory, "type" | "amount" | "occurred_on">
  >,
  asOf: string,
): number {
  return txs
    .filter((tx) => tx.type === "income" && tx.occurred_on <= asOf)
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
}

export interface SavingsRulePercentInput {
  id?: string;
  percent: number;
  is_active: boolean;
  account_archived: boolean;
}

/** Active rule percentage on non-archived accounts, for the 100% cap. */
export function savingsRulePercentTotal(
  rules: SavingsRulePercentInput[],
  excludeId?: string,
): number {
  return rules
    .filter(
      (rule) =>
        rule.is_active &&
        !rule.account_archived &&
        rule.id !== excludeId,
    )
    .reduce((sum, rule) => sum + Number(rule.percent), 0);
}

/** Amount still missing before a savings target is funded. */
export function savingsGap(target: number, funded: number): number {
  return Math.max(Math.round(Number(target) - Number(funded)), 0);
}

/** Deposits per savings category for a month, ignoring withdrawals. */
export function savingsFundedByCategory(
  txs: Array<
    Pick<
      TransactionWithCategory,
      "type" | "savings_flow" | "category_id" | "amount"
    >
  >,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const tx of txs) {
    if (tx.type !== "savings" || !tx.category_id) continue;
    if (tx.savings_flow === "withdrawal") continue;
    totals[tx.category_id] =
      (totals[tx.category_id] ?? 0) + Number(tx.amount);
  }
  return totals;
}

export interface SavingsRuleAllocationInput {
  percent: number;
  is_active: boolean;
  account_archived: boolean;
}

export interface SavingsSettlementAllocationInput {
  month: string; // YYYY-MM
  target_amount: number;
}

export interface SavingsAllocationMonthInput {
  month: string; // YYYY-MM
  currentMonth: string; // YYYY-MM
  incomeBase: number;
  rules: SavingsRuleAllocationInput[];
  settlements: SavingsSettlementAllocationInput[];
}

/**
 * Savings allocation for a month. Current and future months use the active
 * rules against the income base. Past months use the targets that were
 * actually settled, so today's percentages cannot rewrite history.
 */
export function savingsAllocationForMonth(
  input: SavingsAllocationMonthInput,
): number {
  if (input.month < input.currentMonth) {
    return input.settlements
      .filter((item) => item.month.slice(0, 7) === input.month)
      .reduce((sum, item) => sum + Number(item.target_amount), 0);
  }

  return input.rules
    .filter((rule) => rule.is_active && !rule.account_archived)
    .reduce(
      (sum, rule) => sum + savingsTarget(rule.percent, input.incomeBase),
      0,
    );
}

/** Resolve a per-budget override against the global profile mode. */
export function effectiveBudgetMode(
  budget: Pick<BudgetWithCategory, "enforcement">,
  globalMode: BudgetMode,
): BudgetMode {
  return budget.enforcement ?? globalMode;
}

/**
 * Transactions that consume a category budget. Debt payments are tracked in
 * the Hutang/Piutang budget, but they stay a separate ledger type so they do
 * not distort income/expense analytics.
 */
function consumesBudget(
  tx: Pick<TransactionWithCategory, "type" | "debt_flow">,
): boolean {
  return (
    tx.type === "expense" ||
    (tx.type === "debt" && tx.debt_flow === "payment")
  );
}

/** Compute spent/remaining per budget against a month's transactions. */
export function budgetStatuses(
  budgets: BudgetWithCategory[],
  monthTxs: TransactionWithCategory[],
  incomeBase = 0,
  globalMode: BudgetMode = "flexible",
): BudgetStatus[] {
  const spentByCat: Record<string, number> = {};
  for (const t of monthTxs) {
    if (!consumesBudget(t) || !t.category_id) continue;
    spentByCat[t.category_id] =
      (spentByCat[t.category_id] ?? 0) + Number(t.amount);
  }
  return budgets.map((b) => {
    const spent = spentByCat[b.category_id] ?? 0;
    const limit = effectiveBudgetLimit(b, incomeBase);
    const limitAvailable = limit > 0;
    const usedPct = limitAvailable ? spent / limit : 0;
    const over = limitAvailable && spent > limit;
    const status: BudgetHealth = !limitAvailable
      ? "unavailable"
      : over
        ? "over"
        : usedPct >= 0.8
          ? "warning"
          : "safe";

    return {
      budget: b,
      limit,
      limitAvailable,
      spent,
      remaining: limitAvailable ? limit - spent : 0,
      usedPct,
      over,
      status,
      enforcement: effectiveBudgetMode(b, globalMode),
    };
  });
}

export interface BudgetAdherence {
  budgetCount: number;
  totalLimit: number;
  totalSpent: number;
  remaining: number;
  usedPct: number; // 0..n (can exceed 1)
  overCount: number;
}

/**
 * Aggregate budget adherence across an inclusive month range.
 * Only expense transactions are counted, matched per budget month + category.
 */
export function budgetAdherence(
  budgets: BudgetWithCategory[],
  txs: TransactionWithCategory[],
  incomeByMonth: Record<string, number> = {},
): BudgetAdherence {
  const spentByMonthCategory: Record<string, number> = {};
  for (const t of txs) {
    if (!consumesBudget(t) || !t.category_id) continue;
    const key = `${t.occurred_on.slice(0, 7)}|${t.category_id}`;
    spentByMonthCategory[key] =
      (spentByMonthCategory[key] ?? 0) + Number(t.amount);
  }

  let totalLimit = 0;
  let totalSpent = 0;
  let overCount = 0;
  let budgetCount = 0;

  for (const b of budgets) {
    const monthKey = b.month.slice(0, 7);
    const limit = effectiveBudgetLimit(b, incomeByMonth[monthKey] ?? 0);

    // A percentage budget without income has no computable limit. Counting its
    // spending would inflate adherence against limits that do not exist.
    if (limit <= 0) continue;

    const spent = spentByMonthCategory[`${monthKey}|${b.category_id}`] ?? 0;
    budgetCount += 1;
    totalLimit += limit;
    totalSpent += spent;
    if (spent > limit) overCount += 1;
  }

  return {
    budgetCount,
    totalLimit,
    totalSpent,
    remaining: totalLimit - totalSpent,
    usedPct: totalLimit > 0 ? totalSpent / totalLimit : 0,
    overCount,
  };
}

export interface LargestTx {
  id: string;
  amount: number;
  description: string;
  categoryName: string;
  color: string;
  occurredOn: string;
}

/** The single biggest expense in a set. */
export function largestExpense(
  txs: TransactionWithCategory[],
): LargestTx | null {
  let best: TransactionWithCategory | null = null;
  for (const t of txs) {
    if (t.type !== "expense") continue;
    if (!best || Number(t.amount) > Number(best.amount)) best = t;
  }
  if (!best) return null;
  return {
    id: best.id,
    amount: Number(best.amount),
    description: best.description?.trim() || best.category?.name || "Transaksi",
    categoryName: best.category?.name ?? "-",
    color: best.category?.color ?? "#6b7280",
    occurredOn: best.occurred_on,
  };
}

export interface AnalyticsTotals {
  income: number;
  expense: number;
  savings: number;
  debtIn: number;
  debtOut: number;
  net: number;
}

export type TrendGranularity = "day" | "month";

export interface AnalyticsSnapshot {
  range: AnalyticsRange;
  granularity: TrendGranularity;
  series: MonthTotals[];
  totals: AnalyticsTotals;
  savingsRate: number;
  days: number;
  dailyAverage: number;
  largest: LargestTx | null;
  adherence: BudgetAdherence;
  categories: CategorySlice[];
  hasTransactions: boolean;
}

/**
 * Income base per month: actual income plus planned schedules that have not
 * posted yet. Mirrors `getMonthIncomeBase()` so percentage budgets use the
 * same limit in reports and on `/anggaran`.
 */
export function incomeBaseByMonth(
  months: string[],
  transactions: TransactionWithCategory[],
  incomes: MonthlyIncome[],
): Record<string, number> {
  const result: Record<string, number> = {};

  for (const month of months) {
    const monthStart = `${month}-01`;
    const incomeTxs = transactions.filter(
      (tx) => tx.occurred_on.slice(0, 7) === month && tx.type === "income",
    );
    const actual = incomeTxs.reduce(
      (sum, tx) => sum + Number(tx.amount),
      0,
    );
    const plannedIncomes = incomes.filter(
      (income) =>
        income.start_month <= monthStart &&
        (!income.end_month || income.end_month >= monthStart),
    );
    const postedRecurringIds = new Set(
      incomeTxs
        .map((tx) => tx.recurring_income_id)
        .filter((id): id is string => Boolean(id)),
    );
    const outstandingPlanned = plannedIncomes
      .filter((income) => !postedRecurringIds.has(income.id))
      .reduce((sum, income) => sum + Number(income.amount), 0);

    result[month] = actual + outstandingPlanned;
  }

  return result;
}

/**
 * Build every view model the analytics page needs for one range from a single
 * dataset. Computing this on the server keeps the client payload compact and
 * lets the range selector switch instantly without another round trip.
 */
export function buildAnalyticsSnapshot(
  allTransactions: TransactionWithCategory[],
  allBudgets: BudgetWithCategory[],
  currentMonth: string,
  range: AnalyticsRange,
  allIncomes: MonthlyIncome[] = [],
  locale: AppLocale = "id",
): AnalyticsSnapshot {
  const months = rentangBulan(currentMonth, range);
  const fromMonth = months[0];
  const fromISO = awalBulan(fromMonth);

  const transactions = allTransactions.filter((t) => t.occurred_on >= fromISO);
  const budgets = allBudgets.filter((b) => b.month.slice(0, 7) >= fromMonth);

  // A single month is spread by day so the chart is not one lonely bar.
  const granularity: TrendGranularity = range === 1 ? "day" : "month";
  const keys =
    granularity === "day"
      ? hariDalamBulan(currentMonth).filter((day) => day <= hariIni())
      : months;
  const totalsMap =
    granularity === "day"
      ? totalsByDay(transactions)
      : totalsByMonth(transactions);
  const series = keys.map((key) => totalsMap[key] ?? emptyMonthTotals(key));

  const totals = series.reduce<AnalyticsTotals>(
    (acc, month) => ({
      income: acc.income + month.income,
      expense: acc.expense + month.expense,
      savings: acc.savings + month.savings,
      debtIn: acc.debtIn + month.debtIn,
      debtOut: acc.debtOut + month.debtOut,
      net: acc.net + month.net,
    }),
    {
      income: 0,
      expense: 0,
      savings: 0,
      debtIn: 0,
      debtOut: 0,
      net: 0,
    },
  );

  const incomeByMonth = incomeBaseByMonth(months, transactions, allIncomes);

  const days = daysInRange(fromMonth, currentMonth);

  return {
    range,
    granularity,
    series,
    totals,
    savingsRate: totals.income > 0 ? totals.savings / totals.income : 0,
    days,
    dailyAverage: dailyAverage(totals.expense, days),
    largest: largestExpense(transactions),
    adherence: budgetAdherence(budgets, transactions, incomeByMonth),
    categories: byCategory(transactions, locale),
    hasTransactions: transactions.length > 0,
  };
}

/**
 * Estimated monthly amount still needed to reach a savings goal.
 * Returns null when there is no deadline (cannot compute a pace).
 */
export function requiredPerMonth(
  target: number,
  saved: number,
  monthsLeft: number,
): number | null {
  const remaining = target - saved;
  if (remaining <= 0) return 0;
  if (monthsLeft <= 0) return null;
  return remaining / monthsLeft;
}

export type DebtHealth = "paid" | "overdue" | "dueSoon" | "upcoming";

/** Calendar days between `today` and a debt's due date (negative = overdue). */
export function daysUntilDue(dueDate: string, today: string = hariIni()): number {
  return differenceInCalendarDays(parseISO(dueDate), parseISO(today));
}

/** Classify a debt for badges, sorting priority, and reminders. */
export function debtHealth(
  debt: Pick<Debt, "status" | "due_date">,
  today: string = hariIni(),
): DebtHealth {
  if (debt.status === "paid") return "paid";
  const days = daysUntilDue(debt.due_date, today);
  if (days < 0) return "overdue";
  if (days <= 7) return "dueSoon";
  return "upcoming";
}

/** Indonesian label for a debt's current countdown state. */
export function debtDueLabel(
  debt: Pick<Debt, "status" | "due_date">,
  today: string = hariIni(),
  locale: AppLocale = "id",
): string {
  const health = debtHealth(debt, today);
  if (health === "paid") return locale === "en" ? "Paid" : "Lunas";

  const days = daysUntilDue(debt.due_date, today);

  if (locale === "en") {
    if (days < 0) {
      const count = Math.abs(days);
      return `Overdue by ${count} ${count === 1 ? "day" : "days"}`;
    }
    if (days === 0) return "Due today";
    return `Due in ${days} ${days === 1 ? "day" : "days"}`;
  }

  if (days < 0) return `Terlambat ${Math.abs(days)} hari`;
  if (days === 0) return "Jatuh tempo hari ini";
  return `Jatuh tempo dalam ${days} hari`;
}

/** Remaining principal on a debt. */
export function debtRemaining(debt: Pick<Debt, "amount" | "paid_amount">): number {
  return Math.max(Number(debt.amount) - Number(debt.paid_amount), 0);
}

/** Paid fraction from 0 to 1. */
export function debtPaidPct(
  debt: Pick<Debt, "amount" | "paid_amount">,
): number {
  const amount = Number(debt.amount);
  if (amount <= 0) return 0;
  return Math.min(Math.max(Number(debt.paid_amount) / amount, 0), 1);
}

export interface DebtTotals {
  activeAmount: number; // remaining principal
  activeCount: number;
  dueSoonCount: number; // unpaid, due in 0..7 days
  overdueCount: number;
  counterpartyCount: number; // unique unpaid counterparties
  paidCount: number;
  allCount: number;
  paidAmount: number;
}

/** Aggregate the debt list into the stats-card shape. */
export function getDebtTotals(
  debts: Debt[],
  today: string = hariIni(),
): DebtTotals {
  const totals: DebtTotals = {
    activeAmount: 0,
    activeCount: 0,
    dueSoonCount: 0,
    overdueCount: 0,
    counterpartyCount: 0,
    paidCount: 0,
    allCount: debts.length,
    paidAmount: 0,
  };

  const counterparties = new Set<string>();

  for (const debt of debts) {
    totals.paidAmount += Number(debt.paid_amount);

    if (debt.status === "paid") {
      totals.paidCount += 1;
      continue;
    }

    totals.activeCount += 1;
    totals.activeAmount += debtRemaining(debt);
    counterparties.add(debt.counterparty.trim().toLowerCase());

    const health = debtHealth(debt, today);
    if (health === "overdue") totals.overdueCount += 1;
    else if (health === "dueSoon") totals.dueSoonCount += 1;
  }

  totals.counterpartyCount = counterparties.size;
  return totals;
}
