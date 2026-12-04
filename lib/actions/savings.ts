"use server";

import { actionFailure } from "@/lib/actions/action-error";
import {
  isDuplicateRequestError,
  requireUser,
  revalidateFinance,
} from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { checkSavingsDeposit } from "@/lib/savings-guard";
import { getServerLocale } from "@/lib/i18n/server";
import {
  savingsAccountSchema,
  savingsEntrySchema,
  type ActionResult,
  type SavingsAccountFormValues,
  type SavingsEntryFormValues,
} from "@/lib/validation";

function normalizeNotes(notes: string | undefined): string | null {
  return notes?.trim() ? notes.trim() : null;
}

export async function createSavingsAccount(
  values: SavingsAccountFormValues,
): Promise<ActionResult> {
  const parsed = savingsAccountSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data rekening tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase.rpc("create_savings_account", {
    p_name: parsed.data.name,
    p_account_type: parsed.data.accountType,
    p_opening_balance: parsed.data.openingBalance,
    p_color: parsed.data.color,
    p_request_id: parsed.data.requestId ?? null,
    p_notes: normalizeNotes(parsed.data.notes),
  });

  if (error) {
    // The retried request already created the row, but this render never saw
    // it. Revalidate first so the UI is not left showing the old list.
    if (isDuplicateRequestError(error)) {
      revalidateFinance("savings", "categories");
      return { ok: true };
    }
    if (error.code === "23505") {
      return {
        ok: false,
        error: "Rekening atau kategori dengan nama tersebut sudah ada",
      };
    }
    return actionFailure(
      "createSavingsAccount",
      error,
      "Gagal menyimpan rekening",
    );
  }

  revalidateFinance("savings", "categories");

  return { ok: true };
}

export async function updateSavingsAccount(
  id: string,
  values: SavingsAccountFormValues,
): Promise<ActionResult> {
  const parsed = savingsAccountSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data rekening tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: existing, error: existingError } = await supabase
    .from("savings_accounts")
    .select("id, category_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat rekening" };
  }

  if (!existing) {
    return { ok: false, error: "Rekening tabungan tidak ditemukan" };
  }

  const categoryId = (existing as { category_id: string }).category_id;

  const { error: categoryError } = await supabase
    .from("categories")
    .update({ name: parsed.data.name, color: parsed.data.color })
    .eq("id", categoryId)
    .eq("user_id", user.id);

  if (categoryError) {
    if (categoryError.code === "23505") {
      return {
        ok: false,
        error: "Kategori tabungan dengan nama tersebut sudah ada",
      };
    }
    return actionFailure(
      "updateSavingsAccount",
      categoryError,
      "Gagal menyimpan rekening",
    );
  }

  const { error } = await supabase
    .from("savings_accounts")
    .update({
      name: parsed.data.name,
      account_type: parsed.data.accountType,
      opening_balance: parsed.data.openingBalance,
      color: parsed.data.color,
      notes: normalizeNotes(parsed.data.notes),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return actionFailure(
      "updateSavingsAccount",
      error,
      "Gagal menyimpan rekening",
    );
  }

  revalidateFinance("savings");

  return { ok: true };
}

export async function setSavingsAccountArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("savings_accounts")
    .update({ is_archived: archived })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "setSavingsAccountArchived",
      error,
      "Gagal memperbarui rekening",
    );
  }

  if (!data) {
    return { ok: false, error: "Rekening tabungan tidak ditemukan" };
  }

  revalidateFinance("savings");

  return { ok: true };
}

export async function deleteSavingsAccount(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: existing, error: existingError } = await supabase
    .from("savings_accounts")
    .select("id, category_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat rekening" };
  }

  if (!existing) {
    return { ok: false, error: "Rekening tabungan tidak ditemukan" };
  }

  const categoryId = (existing as { category_id: string }).category_id;

  const { count, error: usageError } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("category_id", categoryId);

  if (usageError) {
    return { ok: false, error: "Gagal memeriksa pemakaian rekening" };
  }

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error:
        "Rekening sudah memiliki transaksi. Arsipkan rekening agar riwayat tetap tersimpan.",
    };
  }

  const { count: goalCount } = await supabase
    .from("goal_contributions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("savings_account_id", id);

  if ((goalCount ?? 0) > 0) {
    return {
      ok: false,
      error: "Rekening sudah dipakai untuk setoran Target dan tidak dapat dihapus.",
    };
  }

  const { error: deleteAccountError } = await supabase
    .from("savings_accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (deleteAccountError) {
    return actionFailure(
      "deleteSavingsAccount",
      deleteAccountError,
      "Gagal menghapus rekening",
    );
  }

  // The account must go first: it holds the restricting reference to the
  // category, so the category cannot be removed while the account exists.
  // Because the account is already gone here, the delete the user asked for
  // has succeeded; a failed category cleanup is logged instead of reported as
  // a failed delete, which would tell the user nothing changed when it did.
  const { error: deleteCategoryError } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("user_id", user.id);

  if (deleteCategoryError) {
    console.error("[deleteSavingsAccount:category]", {
      code: deleteCategoryError.code ?? null,
      message: deleteCategoryError.message ?? null,
    });
  }

  revalidateFinance("savings", "categories");

  return { ok: true };
}

export async function recordSavingsEntry(
  values: SavingsEntryFormValues,
): Promise<ActionResult> {
  const parsed = savingsEntrySchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  // A retried request must be treated as success before the cash-flow guard,
  // because the first deposit has already reduced the available amount. The
  // first attempt's response may have been lost, so revalidate before
  // returning or the pages keep showing the pre-deposit state.
  if (parsed.data.requestId) {
    const { data: existing } = await supabase
      .from("transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("request_id", parsed.data.requestId)
      .maybeSingle();
    if (existing) {
      revalidateFinance("savings", "transactions");
      return { ok: true };
    }
  }

  if (parsed.data.flow === "deposit") {
    const guard = await checkSavingsDeposit(
      supabase,
      parsed.data.occurredOn,
      parsed.data.amount,
      undefined,
      await getServerLocale(),
    );
    if (!guard.ok) return guard;
  }

  const { error } = await supabase.rpc("record_savings_entry", {
    p_account_id: parsed.data.accountId,
    p_amount: parsed.data.amount,
    p_flow: parsed.data.flow,
    p_occurred_on: parsed.data.occurredOn,
    p_description: parsed.data.description?.trim() || null,
    p_request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (isDuplicateRequestError(error)) {
      revalidateFinance("savings", "transactions");
      return { ok: true };
    }
    return actionFailure(
      "recordSavingsEntry",
      error,
      "Gagal menyimpan transaksi tabungan",
    );
  }

  revalidateFinance("savings", "transactions");

  return { ok: true };
}
