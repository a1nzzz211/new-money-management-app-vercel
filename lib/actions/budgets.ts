"use server";

import { revalidatePath } from "next/cache";
import { actionFailure } from "@/lib/actions/action-error";
import {
  isDuplicateRequestError,
  requireUser,
  revalidateFinance,
  verifyCategoryKind,
} from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { checkBudgetAllocation } from "@/lib/budget-guard";
import { budgetStatuses, type BudgetPreview } from "@/lib/analytics";
import {
  getMonthIncomeBase,
  getProfile,
  listBudgetsForMonth,
  listMonthTransactions,
} from "@/lib/data";
import { isFeatureEnabled } from "@/lib/features";
import { getServerLocale } from "@/lib/i18n/server";
import { bulanValid } from "@/lib/format";
import type { BudgetMode } from "@/lib/types";
import {
  budgetModeSchema,
  budgetSchema,
  budgetUpdateSchema,
  type ActionResult,
  type BudgetFormValues,
  type BudgetUpdateValues,
} from "@/lib/validation";

function budgetLimitValues(values: {
  limitMode: "fixed" | "percent";
  limitAmount?: number;
  limitPercent?: number;
}) {
  return {
    limit_mode: values.limitMode,
    limit_amount: values.limitMode === "fixed" ? (values.limitAmount ?? null) : null,
    limit_percent:
      values.limitMode === "percent" ? (values.limitPercent ?? null) : null,
  };
}

export type BudgetPreviewResult =
  | { ok: true; previews: Record<string, BudgetPreview> }
  | { ok: false; error: string };

/**
 * Remaining budget per category for one month, for the transaction form.
 * Pass the edited transaction so it is not counted against itself.
 */
export async function getBudgetPreviews(
  month: string,
  excludeTransactionId?: string,
): Promise<BudgetPreviewResult> {
  const validMonth = bulanValid(month);
  if (!validMonth) {
    return { ok: false, error: "Bulan tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-read", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const profile = await getProfile(supabase, user.id);
  if (!profile) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  if (!isFeatureEnabled(profile, "budget_preview")) {
    return { ok: false, error: "Fitur ini belum aktif" };
  }

  const budgets = await listBudgetsForMonth(supabase, validMonth);
  if (budgets.length === 0) {
    return { ok: true, previews: {} };
  }

  const needsIncome = budgets.some(
    (budget) => budget.limit_mode === "percent",
  );
  const [monthTxs, income] = await Promise.all([
    listMonthTransactions(supabase, validMonth),
    needsIncome
      ? getMonthIncomeBase(supabase, validMonth)
      : Promise.resolve({ base: 0 }),
  ]);

  const rows = excludeTransactionId
    ? monthTxs.filter((tx) => tx.id !== excludeTransactionId)
    : monthTxs;

  const statuses = budgetStatuses(
    budgets,
    rows,
    income.base,
    profile.budget_mode ?? "flexible",
  );

  const previews: Record<string, BudgetPreview> = {};
  for (const status of statuses) {
    previews[status.budget.category_id] = {
      limit: status.limit,
      spent: status.spent,
      remaining: status.remaining,
      usedPct: status.usedPct,
      enforcement: status.enforcement,
      limitAvailable: status.limitAvailable,
    };
  }

  return { ok: true, previews };
}

export async function createBudget(
  values: BudgetFormValues,
): Promise<ActionResult> {
  const parsed = budgetSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data anggaran tidak valid",
    };
  }

  const month = bulanValid(parsed.data.month);
  if (!month) {
    return { ok: false, error: "Bulan tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const category = await verifyCategoryKind(
    supabase,
    user.id,
    parsed.data.categoryId,
    "expense",
  );
  if (!category.ok) return category;

  // Retried requests already created the budget; return before the allocation
  // guard counts the existing row a second time.
  if (parsed.data.requestId) {
    const { data: existing } = await supabase
      .from("budgets")
      .select("id")
      .eq("user_id", user.id)
      .eq("request_id", parsed.data.requestId)
      .maybeSingle();
    if (existing) return { ok: true };
  }

  const allocation = await checkBudgetAllocation(
    supabase,
    user.id,
    month,
    parsed.data,
    undefined,
    await getServerLocale(),
  );
  if (!allocation.ok) return allocation;

  const { error } = await supabase.from("budgets").insert({
    user_id: user.id,
    category_id: category.category.id,
    month: `${month}-01`,
    ...budgetLimitValues(parsed.data),
    enforcement: parsed.data.enforcement ?? null,
    request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (isDuplicateRequestError(error)) return { ok: true };
    if (error.code === "23505") {
      return {
        ok: false,
        error: "Anggaran untuk kategori ini sudah ada di bulan tersebut",
      };
    }
    return actionFailure("createBudget", error, "Gagal menyimpan anggaran");
  }

  revalidateFinance("budgets");

  return { ok: true };
}

export async function updateBudget(
  id: string,
  values: BudgetUpdateValues,
): Promise<ActionResult> {
  const parsed = budgetUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Nominal anggaran tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: existing, error: existingError } = await supabase
    .from("budgets")
    .select("id, month")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat anggaran" };
  }

  if (!existing) {
    return { ok: false, error: "Anggaran tidak ditemukan" };
  }

  const month = (existing as { month: string }).month.slice(0, 7);
  const allocation = await checkBudgetAllocation(
    supabase,
    user.id,
    month,
    parsed.data,
    id,
    await getServerLocale(),
  );
  if (!allocation.ok) return allocation;

  const { data, error } = await supabase
    .from("budgets")
    .update({
      ...budgetLimitValues(parsed.data),
      enforcement: parsed.data.enforcement ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure("updateBudget", error, "Gagal menyimpan anggaran");
  }

  if (!data) {
    return { ok: false, error: "Anggaran tidak ditemukan" };
  }

  revalidateFinance("budgets");

  return { ok: true };
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure("deleteBudget", error, "Gagal menghapus anggaran");
  }

  if (!data) {
    return { ok: false, error: "Anggaran tidak ditemukan" };
  }

  revalidateFinance("budgets");

  return { ok: true };
}

/** Global flexible/strict default for the user's budgets. */
export async function updateBudgetMode(mode: BudgetMode): Promise<ActionResult> {
  const parsed = budgetModeSchema.safeParse(mode);
  if (!parsed.success) {
    return { ok: false, error: "Mode anggaran tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ budget_mode: parsed.data })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal menyimpan mode anggaran" };
  }

  if (!data) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  revalidatePath("/anggaran");
  revalidatePath("/dashboard");
  revalidatePath("/analisis");
  revalidatePath("/transaksi");

  return { ok: true };
}
