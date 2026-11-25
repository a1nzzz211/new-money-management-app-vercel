import type { createClient } from "@/lib/supabase/server";
import { budgetAllocation, effectiveBudgetLimit } from "@/lib/analytics";
import {
  getMonthIncomeBase,
  getSavingsAllocationForMonth,
  listBudgetsForMonth,
} from "@/lib/data";
import { formatMoney, FALLBACK_RATES } from "@/lib/currency";
import { akhirBulan, awalBulan } from "@/lib/format";
import type { AppLocale, BudgetLimitMode, BudgetMode } from "@/lib/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

function formatIdr(amount: number, locale: AppLocale): string {
  return formatMoney(amount, {
    currency: "IDR",
    rates: FALLBACK_RATES,
    locale,
  });
}

export type BudgetGuardResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Enforce strict budgets before an expense is written.
 * Only categories that already have a budget are constrained. A per-budget
 * override wins over the global profile mode.
 */
export async function checkBudgetLimit(
  supabase: SupabaseClient,
  userId: string,
  categoryId: string,
  month: string,
  amount: number,
  excludeTransactionId?: string,
  locale: AppLocale = "id",
): Promise<BudgetGuardResult> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("budget_mode")
    .eq("id", userId)
    .maybeSingle();

  const globalMode = ((profile as { budget_mode?: BudgetMode } | null)
    ?.budget_mode ?? "flexible") as BudgetMode;

  const { data: budget } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .eq("month", `${month}-01`)
    .maybeSingle();

  if (!budget) return { ok: true };

  const budgetRow = budget as {
    limit_mode: "fixed" | "percent";
    limit_amount: number | null;
    limit_percent: number | null;
    enforcement: BudgetMode | null;
    category_id: string;
  };
  const mode = budgetRow.enforcement ?? globalMode;
  if (mode !== "strict") return { ok: true };

  const income = await getMonthIncomeBase(supabase, month);
  const limit = effectiveBudgetLimit(budgetRow, income.base);

  if (limit <= 0) {
    return {
      ok: false,
      error:
        budgetRow.limit_mode === "percent"
          ? "Anggaran persentase belum dapat dihitung karena pemasukan bulan ini belum ada. Catat pemasukan atau ubah anggaran ke nominal."
          : "Batas anggaran kategori ini belum diatur.",
    };
  }

  let query = supabase
    .from("transactions")
    .select("amount")
    .eq("user_id", userId)
    .or("type.eq.expense,and(type.eq.debt,debt_flow.eq.payment)")
    .eq("category_id", categoryId)
    .gte("occurred_on", awalBulan(month))
    .lte("occurred_on", akhirBulan(month));

  if (excludeTransactionId) {
    query = query.neq("id", excludeTransactionId);
  }

  const { data: spentRows } = await query;
  const spent = ((spentRows as Array<{ amount: number }> | null) ?? []).reduce(
    (sum, row) => sum + Number(row.amount),
    0,
  );

  if (spent + amount > limit) {
    const remaining = Math.max(limit - spent, 0);
    return {
      ok: false,
      error:
        locale === "en"
          ? `Strict budget is active. This category has ${formatIdr(remaining, locale)} left; a ${formatIdr(amount, locale)} transaction would exceed the limit.`
          : `Anggaran ketat aktif. Sisa anggaran kategori ini ${formatIdr(remaining, locale)}; transaksi ${formatIdr(amount, locale)} akan melebihi batas.`,
    };
  }

  return { ok: true };
}

export interface BudgetAllocationInput {
  limitMode: BudgetLimitMode;
  limitAmount?: number | null;
  limitPercent?: number | null;
}

/**
 * Prevent the sum of every budget limit in a month from exceeding that
 * month's income. Existing over-allocation (from older data) is allowed to be
 * reduced, but never increased.
 */
export async function checkBudgetAllocation(
  supabase: SupabaseClient,
  userId: string,
  month: string,
  candidate: BudgetAllocationInput,
  excludeBudgetId?: string,
  locale: AppLocale = "id",
): Promise<BudgetGuardResult> {
  const income = await getMonthIncomeBase(supabase, month);
  const budgets = await listBudgetsForMonth(supabase, month);
  const { data: profile } = await supabase
    .from("profiles")
    .select("features")
    .eq("id", userId)
    .maybeSingle();
  const savingsAmount = await getSavingsAllocationForMonth(
    supabase,
    month,
    income.base,
    profile,
  );
  const currentBudget = excludeBudgetId
    ? budgets.find((budget) => budget.id === excludeBudgetId)
    : undefined;
  const candidateLimit = effectiveBudgetLimit(
    {
      limit_mode: candidate.limitMode,
      limit_amount: candidate.limitAmount ?? null,
      limit_percent: candidate.limitPercent ?? null,
    },
    income.base,
  );
  const currentLimit = currentBudget
    ? effectiveBudgetLimit(currentBudget, income.base)
    : 0;

  if (income.base <= 0) {
    if (!currentBudget) {
      return {
        ok: false,
        error:
          locale === "en"
            ? "Record this month's income before adding a budget."
            : "Catat pemasukan bulan ini terlebih dahulu sebelum menambahkan anggaran.",
      };
    }

    // Existing budgets may be kept or reduced while income is unknown, but
    // never increased.
    if (candidateLimit > currentLimit + 0.01) {
      return {
        ok: false,
        error:
          locale === "en"
            ? "There is no income for this month yet. Reduce or keep the budget, or record income first."
            : "Pemasukan bulan ini belum ada. Kurangi atau pertahankan anggaran, atau catat pemasukan terlebih dahulu.",
      };
    }

    return { ok: true };
  }

  const allocation = budgetAllocation(
    budgets,
    income.base,
    excludeBudgetId,
    savingsAmount,
  );

  const exceeds = allocation.allocated + candidateLimit > income.base + 0.01;
  const increases =
    !currentBudget || candidateLimit > currentLimit + 0.01;

  if (exceeds && increases) {
    return {
      ok: false,
      error:
        locale === "en"
          ? `Budgets and savings allocation exceed this month's income (${formatIdr(income.base, locale)}). Remaining allocation ${formatIdr(Math.max(allocation.remaining, 0), locale)}.`
          : `Anggaran dan alokasi tabungan melebihi pemasukan bulan ini (${formatIdr(income.base, locale)}). Sisa alokasi ${formatIdr(Math.max(allocation.remaining, 0), locale)}.`,
    };
  }

  return { ok: true };
}
