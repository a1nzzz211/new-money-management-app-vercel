"use server";

import { revalidatePath } from "next/cache";
import {
  isDuplicateRequestError,
  requireUser,
  revalidateFinance,
  verifyCategoryKind,
} from "@/lib/actions/helpers";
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

  const category = await verifyCategoryKind(
    supabase,
    user.id,
    parsed.data.categoryId,
    "expense",
  );
  if (!category.ok) return category;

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
    return { ok: false, error: error.message };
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
    return { ok: false, error: error.message };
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

  const { data, error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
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
