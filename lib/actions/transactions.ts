"use server";

import { actionFailure } from "@/lib/actions/action-error";
import {
  isDuplicateRequestError,
  requireUser,
  revalidateFinance,
  verifyCategoryKind,
} from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { settleAutoSavings } from "@/lib/auto-savings";
import { checkBudgetLimit } from "@/lib/budget-guard";
import { checkSavingsDeposit } from "@/lib/savings-guard";
import { isFeatureEnabled } from "@/lib/features";
import { getServerLocale } from "@/lib/i18n/server";
import type { createClient } from "@/lib/supabase/server";
import type { DebtFlow, SavingsFlow, TransactionType } from "@/lib/types";
import {
  transactionSchema,
  type ActionResult,
  type TransactionFormValues,
} from "@/lib/validation";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Current balance for the savings account that owns a category. */
async function savingsBalanceForCategory(
  supabase: Supabase,
  userId: string,
  categoryId: string,
): Promise<number | null> {
  const { data: account } = await supabase
    .from("savings_accounts")
    .select("opening_balance")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .maybeSingle();

  if (!account) return null;

  const { data: rows } = await supabase
    .from("transactions")
    .select("amount, savings_flow")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .eq("type", "savings");

  const movement = (
    (rows as Array<{ amount: number; savings_flow: string | null }> | null) ??
    []
  ).reduce(
    (sum, row) =>
      sum +
      (row.savings_flow === "withdrawal"
        ? -Number(row.amount)
        : Number(row.amount)),
    0,
  );

  return Number(
    (account as { opening_balance: number }).opening_balance,
  ) + movement;
}

async function assertWithdrawalAvailable(
  supabase: Supabase,
  userId: string,
  categoryId: string,
  amount: number,
  exclude?: { id: string; amount: number; savingsFlow: string | null; categoryId: string | null },
): Promise<ActionResult> {
  const balance = await savingsBalanceForCategory(supabase, userId, categoryId);
  if (balance === null) {
    return {
      ok: false,
      error:
        "Rekening tabungan untuk kategori ini tidak ditemukan. Buat rekening di halaman Tabungan.",
    };
  }

  let available = balance;

  if (exclude && exclude.categoryId === categoryId) {
    // Undo the existing transaction's effect before checking the new amount.
    available +=
      exclude.savingsFlow === "withdrawal"
        ? Number(exclude.amount)
        : -Number(exclude.amount);
  }

  if (amount > available) {
    return {
      ok: false,
      error: "Nominal penarikan melebihi saldo rekening tabungan",
    };
  }

  return { ok: true };
}

export async function createTransaction(
  values: TransactionFormValues,
): Promise<ActionResult> {
  const parsed = transactionSchema.safeParse(values);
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

  const category = await verifyCategoryKind(
    supabase,
    user.id,
    parsed.data.categoryId,
    parsed.data.type,
  );
  if (!category.ok) return category;

  // A retried request must be treated as success before the budget/cash-flow
  // guards, because the first request has already changed those totals.
  if (parsed.data.requestId) {
    const { data: existing } = await supabase
      .from("transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("request_id", parsed.data.requestId)
      .maybeSingle();
    if (existing) return { ok: true };
  }

  if (parsed.data.type === "expense") {
    const guard = await checkBudgetLimit(
      supabase,
      user.id,
      category.category.id,
      parsed.data.occurredOn.slice(0, 7),
      parsed.data.amount,
      undefined,
      await getServerLocale(),
    );
    if (!guard.ok) return guard;
  }

  // A savings-funded expense is one purchase, so the expense and its withdrawal
  // are inserted together. This block resolves the account first.
  let fundingCategoryId: string | null = null;

  if (parsed.data.savingsAccountId) {
    if (parsed.data.type !== "expense") {
      return {
        ok: false,
        error: "Sumber dana tabungan hanya berlaku untuk pengeluaran",
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("features")
      .eq("id", user.id)
      .maybeSingle();

    if (!isFeatureEnabled(profile, "savings_funded_expense")) {
      return { ok: false, error: "Fitur ini belum aktif" };
    }

    const { data: account, error: accountError } = await supabase
      .from("savings_accounts")
      .select("category_id")
      .eq("id", parsed.data.savingsAccountId)
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .maybeSingle();

    if (accountError || !account) {
      return { ok: false, error: "Rekening tabungan tidak ditemukan" };
    }

    fundingCategoryId = (account as { category_id: string }).category_id;
  }

  if (fundingCategoryId) {
    const { error } = await supabase.rpc("record_savings_funded_expense", {
      p_category_id: category.category.id,
      p_savings_category_id: fundingCategoryId,
      p_amount: parsed.data.amount,
      p_occurred_on: parsed.data.occurredOn,
      p_description: parsed.data.description?.trim() || null,
      p_request_id: parsed.data.requestId ?? null,
    });

    if (error) {
      if (isDuplicateRequestError(error)) return { ok: true };
      return actionFailure(
        "createTransaction",
        error,
        "Gagal menyimpan transaksi",
      );
    }

    revalidateFinance("transactions");

    return { ok: true };
  }

  if (parsed.data.type === "savings") {
    if (parsed.data.savingsFlow === "withdrawal") {
      const guard = await assertWithdrawalAvailable(
        supabase,
        user.id,
        category.category.id,
        parsed.data.amount,
      );
      if (!guard.ok) return guard;
    } else {
      const guard = await checkSavingsDeposit(
        supabase,
        parsed.data.occurredOn,
        parsed.data.amount,
        undefined,
        await getServerLocale(),
      );
      if (!guard.ok) return guard;
    }
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: parsed.data.type,
    category_id: category.category.id,
    amount: parsed.data.amount,
    description: parsed.data.description?.trim() || null,
    occurred_on: parsed.data.occurredOn,
    savings_flow:
      parsed.data.type === "savings"
        ? (parsed.data.savingsFlow ?? "deposit")
        : null,
    request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (isDuplicateRequestError(error)) return { ok: true };
    return actionFailure(
      "createTransaction",
      error,
      "Gagal menyimpan transaksi",
    );
  }

  if (parsed.data.type === "income") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    await settleAutoSavings(
      supabase,
      parsed.data.occurredOn.slice(0, 7),
      profile,
    );
  }

  revalidateFinance("transactions", "savings");

  return { ok: true };
}

export async function updateTransaction(
  id: string,
  values: TransactionFormValues,
): Promise<ActionResult> {
  const parsed = transactionSchema.safeParse(values);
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

  const category = await verifyCategoryKind(
    supabase,
    user.id,
    parsed.data.categoryId,
    parsed.data.type,
  );
  if (!category.ok) return category;

  const { data: existing } = await supabase
    .from("transactions")
    .select(
      "id, type, amount, savings_flow, debt_flow, occurred_on, category_id, recurring_income_id, linked_transaction_id",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Transaksi tidak ditemukan" };
  }

  const row = existing as {
    id: string;
    type: TransactionType;
    amount: number;
    savings_flow: SavingsFlow | null;
    debt_flow: DebtFlow | null;
    occurred_on: string;
    category_id: string | null;
    recurring_income_id: string | null;
    linked_transaction_id: string | null;
  };

  if (row.recurring_income_id) {
    if (
      parsed.data.type !== "income" ||
      parsed.data.occurredOn !== row.occurred_on
    ) {
      return {
        ok: false,
        error:
          "Tanggal dan jenis pemasukan rutin tidak dapat diubah. Koreksi nominal, kategori, atau catatan di sini; ubah jadwal di halaman Pemasukan.",
      };
    }
  }

  if (row.type === "debt") {
    return {
      ok: false,
      error:
        "Transaksi hutang/piutang dikelola dari halaman Hutang & Piutang agar sisa hutang tetap akurat.",
    };
  }

  if (row.linked_transaction_id) {
    return {
      ok: false,
      error:
        "Penarikan ini tercatat dari transaksi pengeluaran. Edit transaksi pengeluarannya, bukan penarikan ini.",
    };
  }

  // A savings-funded expense owns one withdrawal. Keep the pair in step.
  const { data: linkedRow } = await supabase
    .from("transactions")
    .select("id, amount, category_id")
    .eq("user_id", user.id)
    .eq("linked_transaction_id", id)
    .maybeSingle();

  const linkedWithdrawal = linkedRow as
    | { id: string; amount: number; category_id: string | null }
    | null;

  if (linkedWithdrawal && parsed.data.type !== "expense") {
    return {
      ok: false,
      error: "Transaksi ini memakai dana tabungan. Jenisnya tidak dapat diubah.",
    };
  }

  if (parsed.data.type === "expense") {
    const guard = await checkBudgetLimit(
      supabase,
      user.id,
      category.category.id,
      parsed.data.occurredOn.slice(0, 7),
      parsed.data.amount,
      id,
      await getServerLocale(),
    );
    if (!guard.ok) return guard;
  }

  if (parsed.data.type === "savings") {
    if (parsed.data.savingsFlow === "withdrawal") {
      const guard = await assertWithdrawalAvailable(
        supabase,
        user.id,
        category.category.id,
        parsed.data.amount,
        {
          id: row.id,
          amount: Number(row.amount),
          savingsFlow: row.savings_flow,
          categoryId: row.category_id,
        },
      );
      if (!guard.ok) return guard;
    } else {
      const guard = await checkSavingsDeposit(
        supabase,
        parsed.data.occurredOn,
        parsed.data.amount,
        {
          type: row.type,
          amount: Number(row.amount),
          savingsFlow: row.savings_flow,
          debtFlow: row.debt_flow,
          occurredOn: row.occurred_on,
        },
        await getServerLocale(),
      );
      if (!guard.ok) return guard;
    }
  }

  if (linkedWithdrawal && linkedWithdrawal.category_id) {
    const balance = await savingsBalanceForCategory(
      supabase,
      user.id,
      linkedWithdrawal.category_id,
    );

    if (balance === null) {
      return { ok: false, error: "Rekening tabungan tidak ditemukan" };
    }

    // The current withdrawal is still in the balance, so credit it back first.
    if (parsed.data.amount > balance + Number(linkedWithdrawal.amount)) {
      return {
        ok: false,
        error: "Nominal penarikan melebihi saldo rekening tabungan",
      };
    }
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      type: parsed.data.type,
      category_id: category.category.id,
      amount: parsed.data.amount,
      description: parsed.data.description?.trim() || null,
      occurred_on: parsed.data.occurredOn,
      savings_flow:
        parsed.data.type === "savings"
          ? (parsed.data.savingsFlow ?? "deposit")
          : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return actionFailure(
      "updateTransaction",
      error,
      "Gagal menyimpan transaksi",
    );
  }

  if (linkedWithdrawal) {
    const { error: linkedError } = await supabase
      .from("transactions")
      .update({
        amount: parsed.data.amount,
        description: parsed.data.description?.trim() || null,
        occurred_on: parsed.data.occurredOn,
      })
      .eq("id", linkedWithdrawal.id)
      .eq("user_id", user.id);

    if (linkedError) {
      return actionFailure(
        "updateTransaction",
        linkedError,
        "Gagal menyimpan transaksi",
      );
    }
  }

  if (parsed.data.type === "income") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    await settleAutoSavings(
      supabase,
      parsed.data.occurredOn.slice(0, 7),
      profile,
    );
  }

  revalidateFinance("transactions", "savings");

  return { ok: true };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  // Debt flows live on the debt page, and recurring income rows are recreated
  // by the monthly posting job. Both must be managed from their source page.
  const { data: existing } = await supabase
    .from("transactions")
    .select("type, recurring_income_id, linked_transaction_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const row =
    existing as
      | {
          type?: string;
          recurring_income_id?: string | null;
          linked_transaction_id?: string | null;
        }
      | null;

  if (row?.linked_transaction_id) {
    return {
      ok: false,
      error:
        "Penarikan ini terhubung ke transaksi pengeluaran. Hapus transaksi pengeluarannya.",
    };
  }

  if (row?.recurring_income_id) {
    return {
      ok: false,
      error:
        "Pemasukan rutin dikelola dari halaman Pemasukan agar tidak diposting ulang otomatis.",
    };
  }

  if (row?.type === "debt") {
    return {
      ok: false,
      error:
        "Transaksi hutang/piutang dikelola dari halaman Hutang & Piutang agar sisa hutang tetap akurat.",
    };
  }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return actionFailure(
      "deleteTransaction",
      error,
      "Gagal menghapus transaksi",
    );
  }

  revalidateFinance("transactions");

  return { ok: true };
}
