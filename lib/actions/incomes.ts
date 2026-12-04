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
import { settleAutoSavings } from "@/lib/auto-savings";
import { bulanIni, bulanValid, hariIni, tanggalValid } from "@/lib/format";
import {
  monthlyIncomeSchema,
  type ActionResult,
  type MonthlyIncomeFormValues,
} from "@/lib/validation";

function normalizeNotes(notes: string | undefined): string | null {
  return notes?.trim() ? notes.trim() : null;
}

function monthStart(value: string): string {
  return `${value}-01`;
}

export async function createMonthlyIncome(
  values: MonthlyIncomeFormValues,
): Promise<ActionResult> {
  const parsed = monthlyIncomeSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pemasukan tidak valid",
    };
  }

  const startMonth = bulanValid(parsed.data.startMonth);
  const endMonth = parsed.data.endMonth
    ? bulanValid(parsed.data.endMonth)
    : null;

  if (!startMonth || (parsed.data.endMonth && !endMonth)) {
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
    parsed.data.kind,
  );
  if (!category.ok) return category;

  const { error } = await supabase.from("monthly_incomes").insert({
    user_id: user.id,
    kind: parsed.data.kind,
    name: parsed.data.name,
    amount: parsed.data.amount,
    category_id: category.category.id,
    day_of_month: parsed.data.dayOfMonth,
    start_month: monthStart(startMonth),
    end_month: endMonth ? monthStart(endMonth) : null,
    is_active: parsed.data.isActive,
    auto_post: parsed.data.autoPost,
    notes: normalizeNotes(parsed.data.notes),
    request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (isDuplicateRequestError(error)) return { ok: true };
    return actionFailure(
      "createMonthlyIncome",
      error,
      "Gagal menyimpan pemasukan",
    );
  }

  revalidateFinance("incomes");

  return { ok: true };
}

export async function updateMonthlyIncome(
  id: string,
  values: MonthlyIncomeFormValues,
): Promise<ActionResult> {
  const parsed = monthlyIncomeSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pemasukan tidak valid",
    };
  }

  const startMonth = bulanValid(parsed.data.startMonth);
  const endMonth = parsed.data.endMonth
    ? bulanValid(parsed.data.endMonth)
    : null;

  if (!startMonth || (parsed.data.endMonth && !endMonth)) {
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
    parsed.data.kind,
  );
  if (!category.ok) return category;

  const { data, error } = await supabase
    .from("monthly_incomes")
    .update({
      name: parsed.data.name,
      amount: parsed.data.amount,
      category_id: category.category.id,
      day_of_month: parsed.data.dayOfMonth,
      start_month: monthStart(startMonth),
      end_month: endMonth ? monthStart(endMonth) : null,
      is_active: parsed.data.isActive,
      auto_post: parsed.data.autoPost,
      notes: normalizeNotes(parsed.data.notes),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "updateMonthlyIncome",
      error,
      "Gagal menyimpan pemasukan",
    );
  }

  if (!data) {
    return { ok: false, error: "Pemasukan bulanan tidak ditemukan" };
  }

  revalidateFinance("incomes");

  return { ok: true };
}

export async function deleteMonthlyIncome(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("monthly_incomes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "deleteMonthlyIncome",
      error,
      "Gagal menghapus pemasukan",
    );
  }

  if (!data) {
    return { ok: false, error: "Pemasukan bulanan tidak ditemukan" };
  }

  revalidateFinance("incomes");

  return { ok: true };
}

export type PostMonthlyIncomeResult =
  | { ok: true; created: number }
  | { ok: false; error: string };

/** Post all active monthly incomes for a month (idempotent). */
export async function postMonthlyIncome(
  month?: string,
  today?: string,
): Promise<PostMonthlyIncomeResult> {
  const target = bulanValid(month) ?? bulanIni();
  const anchor = tanggalValid(today) ?? hariIni();

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "income-post", 10, 3600);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase.rpc("materialize_monthly_incomes", {
    p_month: monthStart(target),
    p_include_manual: true,
    p_today: anchor,
  });

  if (error) {
    return actionFailure(
      "postMonthlyIncome",
      error,
      "Gagal memposting pemasukan",
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  await settleAutoSavings(supabase, target, profile);

  revalidateFinance("incomes", "transactions", "savings");

  return { ok: true, created: Number(data ?? 0) };
}

/**
 * The transaksi page auto-posts due income during render, where Next.js does
 * not allow revalidatePath. Clear the client cache once from the client so a
 * cached dashboard from the last 30 seconds cannot miss the new rows.
 */
export async function revalidatePostedIncomes(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;

  const rateLimit = await enforceRateLimit(auth.supabase, "finance-read", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  revalidatePath("/", "layout");
  return { ok: true };
}
