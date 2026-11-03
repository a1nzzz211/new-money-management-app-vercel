"use server";

import {
  requireUser,
  revalidateFinance,
} from "@/lib/actions/helpers";
import { hariIni, tanggalValid } from "@/lib/format";
import {
  debtPaymentSchema,
  debtSchema,
  type ActionResult,
  type DebtFormValues,
  type DebtPaymentFormValues,
} from "@/lib/validation";

function normalizeNotes(notes: string | undefined): string | null {
  return notes?.trim() ? notes.trim() : null;
}

export async function createDebt(
  values: DebtFormValues,
): Promise<ActionResult> {
  const parsed = debtSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data hutang/tagihan tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const { error } = await supabase.rpc("record_debt", {
    p_counterparty: parsed.data.counterparty,
    p_amount: parsed.data.amount,
    p_due_date: dueDate,
    p_notes: parsed.data.notes?.trim() ?? "",
    p_cash_in: parsed.data.cashIn ?? false,
    p_request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (error.code === "23505" && error.message.includes("request")) {
      return { ok: true };
    }
    return { ok: false, error: error.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function updateDebt(
  id: string,
  values: DebtFormValues,
): Promise<ActionResult> {
  const parsed = debtSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data hutang/tagihan tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data: existing, error: existingError } = await supabase
    .from("debts")
    .select("paid_amount")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat hutang/tagihan" };
  }

  if (!existing) {
    return { ok: false, error: "Hutang/Tagihan tidak ditemukan" };
  }

  const paid = Number(
    (existing as { paid_amount: number | null }).paid_amount ?? 0,
  );

  if (parsed.data.amount < paid) {
    return {
      ok: false,
      error:
        "Jumlah hutang/tagihan tidak boleh lebih kecil dari total pembayaran yang sudah tercatat",
    };
  }

  const { error } = await supabase
    .from("debts")
    .update({
      counterparty: parsed.data.counterparty,
      amount: parsed.data.amount,
      due_date: dueDate,
      notes: normalizeNotes(parsed.data.notes),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data: existing, error: existingError } = await supabase
    .from("debts")
    .select("id, source_transaction_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat hutang/tagihan" };
  }

  if (!existing) {
    return { ok: false, error: "Hutang/Tagihan tidak ditemukan" };
  }

  const { count } = await supabase
    .from("debt_payments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("debt_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error:
        "Hutang/Tagihan sudah memiliki pembayaran. Batalkan pembayaran terlebih dahulu sebelum menghapus hutang/tagihan.",
    };
  }

  const sourceTransactionId = (
    existing as { source_transaction_id: string | null }
  ).source_transaction_id;

  if (sourceTransactionId) {
    await supabase
      .from("transactions")
      .delete()
      .eq("id", sourceTransactionId)
      .eq("user_id", user.id);
  }

  const { error } = await supabase
    .from("debts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function payDebt(
  values: DebtPaymentFormValues,
): Promise<ActionResult> {
  const parsed = debtPaymentSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid",
    };
  }

  const paidOn = tanggalValid(parsed.data.paidOn);
  if (!paidOn) {
    return { ok: false, error: "Tanggal pembayaran tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const { error } = await supabase.rpc("pay_debt", {
    p_debt_id: parsed.data.debtId,
    p_amount: parsed.data.amount,
    p_paid_on: paidOn,
    p_notes: parsed.data.notes?.trim() || null,
    p_request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (error.code === "23505" && error.message.includes("request")) {
      return { ok: true };
    }
    return { ok: false, error: error.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function deleteDebtPayment(
  paymentId: string,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const { error } = await supabase.rpc("delete_debt_payment", {
    p_payment_id: paymentId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

/** Mark a debt paid by paying the full remaining amount. */
export async function settleDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data: debt, error } = await supabase
    .from("debts")
    .select("id, amount, paid_amount, status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal memuat hutang/tagihan" };
  }

  if (!debt) {
    return { ok: false, error: "Hutang/Tagihan tidak ditemukan" };
  }

  const row = debt as {
    amount: number;
    paid_amount: number;
    status: "unpaid" | "paid";
  };

  if (row.status === "paid") return { ok: true };

  const remaining = Math.max(Number(row.amount) - Number(row.paid_amount), 0);
  if (remaining <= 0) return { ok: true };

  const { error: payError } = await supabase.rpc("pay_debt", {
    p_debt_id: id,
    p_amount: remaining,
    p_paid_on: hariIni(),
    p_request_id: null,
  });

  if (payError) {
    return { ok: false, error: payError.message };
  }

  revalidateFinance("debts");

  return { ok: true };
}

/** Reopen a settled debt by undoing all recorded payments. */
export async function reopenDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data: payments, error } = await supabase
    .from("debt_payments")
    .select("id")
    .eq("debt_id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: "Gagal memuat pembayaran" };
  }

  for (const payment of (payments as Array<{ id: string }> | null) ?? []) {
    const { error: deleteError } = await supabase.rpc("delete_debt_payment", {
      p_payment_id: payment.id,
    });
    if (deleteError) {
      return { ok: false, error: deleteError.message };
    }
  }

  const { data, error: updateError } = await supabase
    .from("debts")
    .update({ status: "unpaid", paid_amount: 0, paid_at: null })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  if (!data) {
    return { ok: false, error: "Hutang/Tagihan tidak ditemukan" };
  }

  revalidateFinance("debts");

  return { ok: true };
}
