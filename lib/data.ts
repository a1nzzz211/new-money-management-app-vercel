import type { createClient } from "@/lib/supabase/server";
import type {
  Budget,
  Category,
  Debt,
  DebtDirection,
  DebtPayment,
  DebtStatus,
  GoalContribution,
  MonthlyIncome,
  Notification,
  NotificationPreference,
  Profile,
  SavingsAccount,
  SavingsAccountBalance,
  SavingsFlow,
  SavingsGoal,
  SavingsRule,
  SavingsRuleSettlement,
  Transaction,
  TransactionType,
} from "@/lib/types";
import {
  incomeBaseFrom,
  savingsAllocationForMonth,
} from "@/lib/analytics";
import { isFeatureEnabled, type FeatureSnapshot } from "@/lib/features";
import {
  akhirBulan,
  awalBulan,
  bulanIni,
  rentangBulan,
} from "@/lib/format";

type Client = Awaited<ReturnType<typeof createClient>>;

export type TransactionWithCategory = Transaction & {
  category: Pick<Category, "id" | "name" | "color" | "kind"> | null;
};

export type BudgetWithCategory = Budget & {
  category: Pick<Category, "id" | "name" | "color" | "kind"> | null;
};

export type GoalWithProgress = SavingsGoal & {
  saved: number;
  unlinkedContributions: number;
};

/**
 * Read every row of a user-owned table in 1,000-row chunks.
 * Explicit `user_id` scoping is defense in depth on top of RLS.
 */
async function selectAllRows<T>(
  client: Client,
  userId: string,
  table: string,
  orderBy: string,
): Promise<T[]> {
  const CHUNK = 1000;
  const rows: T[] = [];

  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .order(orderBy, { ascending: true })
      .range(from, from + CHUNK - 1);

    if (error) throw new Error(error.message);

    const page = (data as T[]) ?? [];
    rows.push(...page);
    if (page.length < CHUNK) return rows;
  }
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------
export async function getProfile(
  client: Client,
  userId?: string,
): Promise<Profile | null> {
  let id = userId;

  if (!id) {
    const {
      data: { user },
    } = await client.auth.getUser();
    id = user?.id;
  }

  if (!id) return null;

  const { data } = await client
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as Profile) ?? null;
}

export async function getUserId(client: Client): Promise<string | null> {
  const {
    data: { user },
  } = await client.auth.getUser();
  return user?.id ?? null;
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export async function listCategories(
  client: Client,
  kind?: Category["kind"],
): Promise<Category[]> {
  let query = client.from("categories").select("*").order("name");
  if (kind) query = query.eq("kind", kind);
  const { data } = await query;
  return (data as Category[]) ?? [];
}

/**
 * Number of transactions referencing each category id.
 * Reads category ids in 1,000-row chunks (no per-category N+1 query) and counts
 * in memory, so usage totals stay accurate beyond the Supabase default cap.
 */
export async function getCategoryUsageCounts(
  client: Client,
  categoryIds: string[],
): Promise<Record<string, number>> {
  if (categoryIds.length === 0) return {};

  const CHUNK = 1000;
  const counts: Record<string, number> = {};
  for (const id of categoryIds) counts[id] = 0;

  for (let offset = 0; ; offset += CHUNK) {
    const { data, error } = await client
      .from("transactions")
      .select("category_id")
      .in("category_id", categoryIds)
      .order("id", { ascending: true })
      .range(offset, offset + CHUNK - 1);

    if (error) break;

    const page =
      (data as unknown as Array<{ category_id: string | null }>) ?? [];
    for (const row of page) {
      if (row.category_id) counts[row.category_id] += 1;
    }
    if (page.length < CHUNK) break;
  }

  return counts;
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------
const TX_SELECT = "*, category:categories(id, name, color, kind)";

export interface TxFilters {
  month?: string; // "yyyy-MM" -> restrict to that month
  from?: string; // ISO date lower bound (inclusive)
  to?: string; // ISO date upper bound (inclusive)
  type?: TransactionType;
  categoryId?: string;
  search?: string;
  userId?: string; // explicit scope for sensitive reads (e.g. CSV export)
  page?: number; // 0-based
  pageSize?: number;
  sort?: "date" | "amount";
  dir?: "asc" | "desc";
}

export async function listTransactions(
  client: Client,
  filters: TxFilters = {},
): Promise<{ rows: TransactionWithCategory[]; count: number }> {
  const pageSize = filters.pageSize ?? 20;
  const page = filters.page ?? 0;
  const sortColumn = filters.sort === "amount" ? "amount" : "occurred_on";
  const ascending = filters.dir === "asc";

  let query = client.from("transactions").select(TX_SELECT, { count: "exact" });

  if (sortColumn === "amount") {
    query = query
      .order("amount", { ascending })
      .order("occurred_on", { ascending: false })
      .order("id", { ascending: true });
  } else {
    query = query
      .order("occurred_on", { ascending })
      .order("created_at", { ascending })
      .order("id", { ascending: true });
  }

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.month) {
    query = query
      .gte("occurred_on", awalBulan(filters.month))
      .lte("occurred_on", akhirBulan(filters.month));
  }
  if (filters.from) query = query.gte("occurred_on", filters.from);
  if (filters.to) query = query.lte("occurred_on", filters.to);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.search) {
    query = query.ilike("description", `%${filters.search}%`);
  }

  const from = page * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, count } = await query;
  return {
    rows: (data as unknown as TransactionWithCategory[]) ?? [],
    count: count ?? 0,
  };
}

export interface ListAllTransactionsResult {
  rows: TransactionWithCategory[];
  truncated: boolean;
}

/**
 * Every transaction matching the filters, paginated in 1,000-row chunks.
 * Used by the export routes so the Supabase default cap never truncates
 * results. `maxRows` caps the read; `truncated` tells the caller to reject the
 * export instead of returning a partial file.
 */
export async function listAllTransactions(
  client: Client,
  filters: Omit<TxFilters, "page" | "pageSize" | "sort" | "dir"> = {},
  maxRows = Number.POSITIVE_INFINITY,
): Promise<ListAllTransactionsResult> {
  const CHUNK = 1000;
  const cap = Math.max(1, Math.floor(maxRows));
  const rows: TransactionWithCategory[] = [];

  for (let offset = 0; ; offset += CHUNK) {
    const remaining = cap + 1 - rows.length;
    if (remaining <= 0) {
      return { rows: rows.slice(0, cap), truncated: true };
    }

    const limit = Math.min(CHUNK, remaining);

    let query = client
      .from("transactions")
      .select(TX_SELECT)
      .order("occurred_on", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (filters.userId) query = query.eq("user_id", filters.userId);
    if (filters.month) {
      query = query
        .gte("occurred_on", awalBulan(filters.month))
        .lte("occurred_on", akhirBulan(filters.month));
    }
    if (filters.from) query = query.gte("occurred_on", filters.from);
    if (filters.to) query = query.lte("occurred_on", filters.to);
    if (filters.type) query = query.eq("type", filters.type);
    if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
    if (filters.search) {
      query = query.ilike("description", `%${filters.search}%`);
    }

    const { data, error } = await query.range(offset, offset + limit - 1);
    if (error) throw new Error(error.message);

    const page = (data as unknown as TransactionWithCategory[]) ?? [];
    rows.push(...page);

    if (page.length < limit) {
      const truncated = rows.length > cap;
      return {
        rows: truncated ? rows.slice(0, cap) : rows,
        truncated,
      };
    }
  }
}

export interface TransactionTotals {
  income: number;
  expense: number;
  savings: number;
  savingsIn: number;
  savingsOut: number;
  debtIn: number;
  debtOut: number;
}

export function emptyTransactionTotals(): TransactionTotals {
  return {
    income: 0,
    expense: 0,
    savings: 0,
    savingsIn: 0,
    savingsOut: 0,
    debtIn: 0,
    debtOut: 0,
  };
}

/**
 * Sum income, expense, savings, and debt flows for the *entire* filtered result
 * set. Uses lean rows in 1,000-row chunks so paginated tables can still show
 * correct summary stats.
 */
export async function getTransactionTotals(
  client: Client,
  filters: Omit<TxFilters, "page" | "pageSize" | "sort" | "dir"> = {},
): Promise<TransactionTotals> {
  const CHUNK = 1000;
  const totals = emptyTransactionTotals();

  for (let offset = 0; ; offset += CHUNK) {
    let query = client
      .from("transactions")
      .select("type, amount, savings_flow, debt_flow")
      .order("occurred_on", { ascending: true })
      .order("id", { ascending: true });

    if (filters.userId) query = query.eq("user_id", filters.userId);
    if (filters.month) {
      query = query
        .gte("occurred_on", awalBulan(filters.month))
        .lte("occurred_on", akhirBulan(filters.month));
    }
    if (filters.from) query = query.gte("occurred_on", filters.from);
    if (filters.to) query = query.lte("occurred_on", filters.to);
    if (filters.type) query = query.eq("type", filters.type);
    if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
    if (filters.search) {
      query = query.ilike("description", `%${filters.search}%`);
    }

    const { data, error } = await query.range(offset, offset + CHUNK - 1);
    if (error) throw new Error(error.message);

    const page =
      (data as unknown as Array<{
        type: TransactionType;
        amount: number;
        savings_flow: SavingsFlow | null;
        debt_flow: string | null;
      }>) ?? [];

    for (const row of page) {
      const value = Number(row.amount);
      if (row.type === "income") {
        totals.income += value;
      } else if (row.type === "expense") {
        totals.expense += value;
      } else if (row.type === "savings") {
        if (row.savings_flow === "withdrawal") {
          totals.savingsOut += value;
          totals.savings -= value;
        } else {
          totals.savingsIn += value;
          totals.savings += value;
        }
      } else if (row.type === "debt") {
        if (row.debt_flow === "payment") {
          totals.debtOut += value;
        } else {
          totals.debtIn += value;
        }
      }
    }
    if (page.length < CHUNK) break;
  }

  return totals;
}

export async function listRecentTransactions(
  client: Client,
  limit = 5,
): Promise<TransactionWithCategory[]> {
  const { data } = await client
    .from("transactions")
    .select(TX_SELECT)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as unknown as TransactionWithCategory[]) ?? [];
}

/**
 * All transactions within a month, chunked in 1,000-row pages so the
 * Supabase default cap never truncates dashboard/budget aggregations.
 */
export async function listMonthTransactions(
  client: Client,
  month: string,
): Promise<TransactionWithCategory[]> {
  const CHUNK = 1000;
  const rows: TransactionWithCategory[] = [];

  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await client
      .from("transactions")
      .select(TX_SELECT)
      .gte("occurred_on", awalBulan(month))
      .lte("occurred_on", akhirBulan(month))
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + CHUNK - 1);

    if (error) break;

    const page = (data as unknown as TransactionWithCategory[]) ?? [];
    rows.push(...page);
    if (page.length < CHUNK) break;
  }

  return rows;
}

/**
 * All transactions since a date (for analytics trends).
 * Paginates in 1,000-row chunks so the Supabase default cap never truncates.
 */
export async function listTransactionsSince(
  client: Client,
  sinceISO: string,
  untilISO?: string,
): Promise<TransactionWithCategory[]> {
  const CHUNK = 1000;
  const rows: TransactionWithCategory[] = [];

  for (let from = 0; ; from += CHUNK) {
    let query = client
      .from("transactions")
      .select(TX_SELECT)
      .gte("occurred_on", sinceISO)
      .order("occurred_on", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (untilISO) query = query.lte("occurred_on", untilISO);

    const { data, error } = await query.range(from, from + CHUNK - 1);
    if (error) break;

    const page = (data as unknown as TransactionWithCategory[]) ?? [];
    rows.push(...page);
    if (page.length < CHUNK) break;
  }

  return rows;
}

// ---------------------------------------------------------------------------
// Monthly summary view (chart source)
// ---------------------------------------------------------------------------
export interface MonthlySummaryRow {
  month: string;
  type: TransactionType;
  savings_flow: SavingsFlow | null;
  debt_flow: string | null;
  total: number;
  count: number;
}

export async function getMonthlySummary(
  client: Client,
  months: number,
): Promise<MonthlySummaryRow[]> {
  // Use the same local-month helpers as the rest of the app so the range
  // never shifts around month boundaries (see R10 in TASK.md).
  const since = awalBulan(rentangBulan(bulanIni(), Math.max(1, months))[0]);
  const { data } = await client
    .from("monthly_summary")
    .select("month, type, savings_flow, debt_flow, total, count")
    .gte("month", since)
    .order("month", { ascending: true });
  return normalizeSummary(data);
}

function normalizeSummary(
  data: Array<Record<string, unknown>> | null,
): MonthlySummaryRow[] {
  return (data ?? []).map((r) => ({
    month: String(r.month).slice(0, 10),
    type: r.type as TransactionType,
    savings_flow: (r.savings_flow as SavingsFlow | null) ?? null,
    debt_flow: (r.debt_flow as string | null) ?? null,
    total: Number(r.total ?? 0),
    count: Number(r.count ?? 0),
  }));
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------
export async function listBudgetsForMonth(
  client: Client,
  month: string,
): Promise<BudgetWithCategory[]> {
  const { data } = await client
    .from("budgets")
    .select("*, category:categories(id, name, color, kind)")
    .eq("month", `${month}-01`)
    .order("created_at", { ascending: true });
  return (data as unknown as BudgetWithCategory[]) ?? [];
}

/** All budgets in an inclusive month range (`yyyy-MM`). */
export async function listBudgetsBetween(
  client: Client,
  fromMonth: string,
  toMonth: string,
): Promise<BudgetWithCategory[]> {
  const { data } = await client
    .from("budgets")
    .select("*, category:categories(id, name, color, kind)")
    .gte("month", `${fromMonth}-01`)
    .lte("month", `${toMonth}-01`)
    .order("month", { ascending: true })
    .order("created_at", { ascending: true });
  return (data as unknown as BudgetWithCategory[]) ?? [];
}

/** Every budget row for the current user, oldest month first. */
export async function listAllBudgets(
  client: Client,
  userId: string,
): Promise<Budget[]> {
  return selectAllRows<Budget>(client, userId, "budgets", "month");
}

// ---------------------------------------------------------------------------
// Monthly incomes
// ---------------------------------------------------------------------------
export async function listMonthlyIncomes(
  client: Client,
  options: { activeOnly?: boolean; kind?: "income" | "expense" } = {},
): Promise<MonthlyIncome[]> {
  let query = client
    .from("monthly_incomes")
    .select("*")
    .order("created_at", { ascending: true });
  if (options.activeOnly) query = query.eq("is_active", true);
  if (options.kind) query = query.eq("kind", options.kind);
  const { data } = await query;
  return (data as MonthlyIncome[]) ?? [];
}

/** True when a monthly income schedule applies to the given month start. */
function incomeCoversMonth(income: MonthlyIncome, monthStart: string): boolean {
  return (
    income.start_month <= monthStart &&
    (!income.end_month || income.end_month >= monthStart)
  );
}

/** Total planned income for a month key (`yyyy-MM`). */
export async function getPlannedIncomeTotal(
  client: Client,
  month: string,
): Promise<number> {
  const incomes = await listMonthlyIncomes(client, {
    activeOnly: true,
    kind: "income",
  });
  const monthStart = `${month}-01`;
  return incomes
    .filter((income) => incomeCoversMonth(income, monthStart))
    .reduce((sum, income) => sum + Number(income.amount), 0);
}

/**
 * Income base used by percentage budgets and the allocation cap.
 *
 * Adds planned income that has not been posted yet. This prevents a small
 * actual income entry from hiding a scheduled salary that lands later in the
 * month. Once a recurring schedule posts, its transaction is counted in
 * `actual` and excluded from the outstanding planned amount.
 */
export async function getMonthIncomeBase(
  client: Client,
  month: string,
): Promise<{ actual: number; planned: number; base: number }> {
  const [txs, incomes] = await Promise.all([
    listMonthTransactions(client, month),
    listMonthlyIncomes(client, { activeOnly: true, kind: "income" }),
  ]);

  return incomeBaseFrom(txs, incomes, month);
}

/** Recurring income schedules that already have a transaction this month. */
export async function getPostedRecurringIncomeIds(
  client: Client,
  month: string,
): Promise<string[]> {
  const { data } = await client
    .from("transactions")
    .select("recurring_income_id")
    .gte("occurred_on", awalBulan(month))
    .lte("occurred_on", akhirBulan(month))
    .not("recurring_income_id", "is", null);

  return ((data as unknown as Array<{ recurring_income_id: string | null }>) ?? [])
    .map((row) => row.recurring_income_id)
    .filter((id): id is string => Boolean(id));
}

/** Idempotently create this month's recurring income transactions. */
export async function ensureMonthlyIncomePosted(
  client: Client,
  month: string,
): Promise<number> {
  const { data, error } = await client.rpc("materialize_monthly_incomes", {
    p_month: `${month}-01`,
  });
  if (error) return 0;
  return Number(data ?? 0);
}

// ---------------------------------------------------------------------------
// Savings goals (Goals)
// ---------------------------------------------------------------------------
export async function listGoals(client: Client): Promise<SavingsGoal[]> {
  const { data } = await client
    .from("savings_goals")
    .select("*")
    .order("created_at", { ascending: false });
  return (data as SavingsGoal[]) ?? [];
}

/** Sum of contributions per goal id. Reads in 1,000-row chunks. */
export async function getGoalTotals(
  client: Client,
): Promise<Record<string, number>> {
  const CHUNK = 1000;
  const totals: Record<string, number> = {};

  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await client
      .from("goal_contributions")
      .select("goal_id, amount")
      .order("id", { ascending: true })
      .range(from, from + CHUNK - 1);

    if (error) break;

    const page =
      (data as unknown as Array<{ goal_id: string; amount: number }>) ?? [];
    for (const row of page) {
      totals[row.goal_id] = (totals[row.goal_id] ?? 0) + Number(row.amount);
    }
    if (page.length < CHUNK) break;
  }

  return totals;
}

/** Every goal contribution for the current user, oldest first. */
export async function listGoalContributions(
  client: Client,
  userId: string,
): Promise<GoalContribution[]> {
  return selectAllRows<GoalContribution>(
    client,
    userId,
    "goal_contributions",
    "contributed_on",
  );
}

/**
 * Count contributions whose linked savings transaction was deleted.
 * Reads in 1,000-row chunks.
 */
export async function getGoalUnlinkedContributions(
  client: Client,
): Promise<Record<string, number>> {
  const CHUNK = 1000;
  const counts: Record<string, number> = {};

  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await client
      .from("goal_contributions")
      .select("goal_id, transaction_id")
      .order("id", { ascending: true })
      .range(from, from + CHUNK - 1);

    if (error) break;

    const page =
      (data as unknown as Array<{
        goal_id: string;
        transaction_id: string | null;
      }>) ?? [];

    for (const row of page) {
      if (row.transaction_id === null) {
        counts[row.goal_id] = (counts[row.goal_id] ?? 0) + 1;
      }
    }
    if (page.length < CHUNK) break;
  }

  return counts;
}

export async function listGoalsWithProgress(
  client: Client,
): Promise<GoalWithProgress[]> {
  const [goals, totals, unlinked] = await Promise.all([
    listGoals(client),
    getGoalTotals(client),
    getGoalUnlinkedContributions(client),
  ]);
  return goals.map((g) => ({
    ...g,
    saved: totals[g.id] ?? 0,
    unlinkedContributions: unlinked[g.id] ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Savings accounts
// ---------------------------------------------------------------------------
export async function listSavingsAccounts(
  client: Client,
  options: { includeArchived?: boolean } = {},
): Promise<SavingsAccountBalance[]> {
  let query = client
    .from("savings_account_balances")
    .select("*")
    .order("created_at", { ascending: true });
  if (!options.includeArchived) query = query.eq("is_archived", false);
  const { data } = await query;
  return (data as unknown as SavingsAccountBalance[]) ?? [];
}

// ---------------------------------------------------------------------------
// Savings rules
// ---------------------------------------------------------------------------
export type SavingsRuleWithAccount = SavingsRule & {
  account: Pick<
    SavingsAccount,
    "id" | "name" | "category_id" | "account_type" | "color" | "is_archived"
  >;
};

export async function listSavingsRules(
  client: Client,
): Promise<SavingsRuleWithAccount[]> {
  const { data } = await client
    .from("savings_rules")
    .select(
      "*, account:savings_accounts(id, name, category_id, account_type, color, is_archived)",
    )
    .order("created_at", { ascending: true });
  return (data as unknown as SavingsRuleWithAccount[]) ?? [];
}

/** Settlement rows for one month. `month` is a YYYY-MM key. */
export async function listSavingsRuleSettlements(
  client: Client,
  month: string,
): Promise<SavingsRuleSettlement[]> {
  const { data } = await client
    .from("savings_rule_settlements")
    .select("*")
    .eq("month", `${month}-01`);
  return (data as SavingsRuleSettlement[]) ?? [];
}

export async function listAllSavingsRuleSettlements(
  client: Client,
  userId: string,
): Promise<SavingsRuleSettlement[]> {
  return selectAllRows<SavingsRuleSettlement>(
    client,
    userId,
    "savings_rule_settlements",
    "month",
  );
}

/** Deposits into one savings category for a month, withdrawals excluded. */
export async function getSavingsAccountDeposits(
  client: Client,
  categoryId: string,
  month: string,
): Promise<number> {
  const { data } = await client
    .from("transactions")
    .select("amount")
    .eq("category_id", categoryId)
    .eq("type", "savings")
    .gte("occurred_on", awalBulan(month))
    .lte("occurred_on", akhirBulan(month))
    .or("savings_flow.is.null,savings_flow.neq.withdrawal");

  return ((data as Array<{ amount: number }> | null) ?? []).reduce(
    (sum, row) => sum + Number(row.amount),
    0,
  );
}

/** Deposit totals per savings category for a month, in one read. */
export async function getSavingsDepositsByCategory(
  client: Client,
  month: string,
): Promise<Record<string, number>> {
  const { data } = await client
    .from("transactions")
    .select("category_id, amount, savings_flow")
    .eq("type", "savings")
    .gte("occurred_on", awalBulan(month))
    .lte("occurred_on", akhirBulan(month));

  const totals: Record<string, number> = {};
  const rows =
    (data as
      | Array<{
          category_id: string | null;
          amount: number;
          savings_flow: string | null;
        }>
      | null) ?? [];

  for (const row of rows) {
    if (!row.category_id || row.savings_flow === "withdrawal") continue;
    totals[row.category_id] =
      (totals[row.category_id] ?? 0) + Number(row.amount);
  }

  return totals;
}

/** Income dated on or before `asOf`, for the rule basis. */
export async function getReceivedIncome(
  client: Client,
  month: string,
  asOf: string,
): Promise<number> {
  const totals = await getTransactionTotals(client, {
    from: awalBulan(month),
    to: asOf,
    type: "income",
  });
  return totals.income;
}

/**
 * Savings amount that counts against a month's income. Current and future
 * months use active rules. Past months use the targets that were settled.
 */
export async function getSavingsAllocationForMonth(
  client: Client,
  month: string,
  incomeBase: number,
  profile: FeatureSnapshot,
): Promise<number> {
  if (!isFeatureEnabled(profile, "auto_savings")) return 0;

  const [rules, settlements] = await Promise.all([
    listSavingsRules(client),
    month < bulanIni()
      ? listSavingsRuleSettlements(client, month)
      : Promise.resolve([] as SavingsRuleSettlement[]),
  ]);

  return savingsAllocationForMonth({
    month,
    currentMonth: bulanIni(),
    incomeBase,
    rules: rules.map((rule) => ({
      percent: rule.percent,
      is_active: rule.is_active,
      account_archived: rule.account.is_archived,
    })),
    settlements,
  });
}

// ---------------------------------------------------------------------------
// Debts
// ---------------------------------------------------------------------------
export interface DebtFilters {
  status?: DebtStatus;
  direction?: DebtDirection;
  userId?: string;
}

/** Debts ordered by due date (closest first) with a stable secondary sort. */
export async function listDebts(
  client: Client,
  filters: DebtFilters = {},
): Promise<Debt[]> {
  let query = client
    .from("debts")
    .select("*")
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.direction) query = query.eq("direction", filters.direction);

  const { data } = await query;
  return (data as Debt[]) ?? [];
}

/** The nearest unpaid debt by due date, or null when everything is settled. */
export async function getClosestUnpaidDebt(
  client: Client,
): Promise<Debt | null> {
  const { data } = await client
    .from("debts")
    .select("*")
    .eq("status", "unpaid")
    .eq("direction", "payable")
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (data as Debt) ?? null;
}

export async function listDebtPayments(
  client: Client,
  debtId?: string,
): Promise<DebtPayment[]> {
  let query = client
    .from("debt_payments")
    .select("*")
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (debtId) query = query.eq("debt_id", debtId);
  const { data } = await query;
  return (data as DebtPayment[]) ?? [];
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const DEFAULT_NOTIFICATION_PREFERENCES: Omit<
  NotificationPreference,
  "user_id"
> = {
  debt_reminders: true,
  debt_lead_days: 3,
  updated_at: new Date(0).toISOString(),
};

export async function getNotificationPreferences(
  client: Client,
  userId: string,
): Promise<NotificationPreference> {
  const { data } = await client
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  return (
    (data as NotificationPreference) ?? {
      user_id: userId,
      ...DEFAULT_NOTIFICATION_PREFERENCES,
    }
  );
}

export async function listNotifications(
  client: Client,
  userId: string,
  limit = 20,
): Promise<Notification[]> {
  const { data } = await client
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as Notification[]) ?? [];
}

export async function countUnreadNotifications(
  client: Client,
  userId: string,
): Promise<number> {
  const { count } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);

  return count ?? 0;
}
