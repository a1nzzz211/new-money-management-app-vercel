"use server";

import { actionFailure } from "@/lib/actions/action-error";
import {
  requireUser,
  revalidateFinance,
} from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { debtStatusAfterEdit } from "@/lib/debt-status";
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
      error: parsed.error.issues[0]?.message ?? "Data hutang/piutang tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: createdId, error } = await supabase.rpc("record_debt", {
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
    return actionFailure(
      "createDebt",
      error,
      "Gagal menyimpan hutang/piutang",
    );
  }

  // record_debt predates the direction column and always writes 'payable'.
  if (parsed.data.direction === "receivable" && typeof createdId === "string") {
    const { error: directionError } = await supabase
      .from("debts")
      .update({ direction: "receivable" })
      .eq("id", createdId)
      .eq("user_id", user.id);

    if (directionError) {
      return { ok: false, error: "Gagal menyimpan jenis piutang" };
    }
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
      error: parsed.error.issues[0]?.message ?? "Data hutang/piutang tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: existing, error: existingError } = await supabase
    .from("debts")
    .select("paid_amount, status, paid_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: "Gagal memuat hutang/piutang" };
  }

  if (!existing) {
    return { ok: false, error: "Hutang/Piutang tidak ditemukan" };
  }

  const row = existing as {
    paid_amount: number | null;
    status: "unpaid" | "paid";
    paid_at: string | null;
  };

  const paid = Number(row.paid_amount ?? 0);

  if (parsed.data.amount < paid) {
    return {
      ok: false,
      error:
        "Jumlah hutang/piutang tidak boleh lebih kecil dari total pembayaran yang sudah tercatat",
    };
  }

  const settlement = debtStatusAfterEdit({
    amount: parsed.data.amount,
    paidAmount: paid,
    status: row.status,
    paidAt: row.paid_at,
    now: new Date().toISOString(),
  });

  const { error } = await supabase
    .from("debts")
    .update({
      counterparty: parsed.data.counterparty,
      amount: parsed.data.amount,
      due_date: dueDate,
      notes: normalizeNotes(parsed.data.notes),
      status: settlement.status,
      paid_at: settlement.paid_at,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return actionFailure(
      "updateDebt",
      error,
      "Gagal menyimpan hutang/piutang",
    );
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase.rpc("delete_debt", { p_debt_id: id });

  if (error) {
    return actionFailure(
      "deleteDebt",
      error,
      "Gagal menghapus hutang/piutang",
    );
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

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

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
    return actionFailure(
      "payDebt",
      error,
      "Gagal memproses pembayaran",
    );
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

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase.rpc("delete_debt_payment", {
    p_payment_id: paymentId,
  });

  if (error) {
    return actionFailure(
      "deleteDebtPayment",
      error,
      "Gagal menghapus pembayaran",
    );
  }

  revalidateFinance("debts");

  return { ok: true };
}

/** Mark a debt paid by paying the full remaining amount. */
export async function settleDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: debt, error } = await supabase
    .from("debts")
    .select("id, amount, paid_amount, status, paid_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal memuat hutang/piutang" };
  }

  if (!debt) {
    return { ok: false, error: "Hutang/Piutang tidak ditemukan" };
  }

  const row = debt as {
    amount: number;
    paid_amount: number;
    status: "unpaid" | "paid";
    paid_at: string | null;
  };

  if (row.status === "paid") return { ok: true };

  const remaining = Math.max(Number(row.amount) - Number(row.paid_amount), 0);

  // A fully covered debt can still be stored as unpaid when its amount was
  // lowered to the paid total; close it out instead of leaving 0 remaining.
  if (remaining <= 0) {
    const settlement = debtStatusAfterEdit({
      amount: Number(row.amount),
      paidAmount: Number(row.paid_amount),
      status: row.status,
      paidAt: row.paid_at,
      now: new Date().toISOString(),
    });

    if (settlement.status !== row.status || settlement.paid_at !== row.paid_at) {
      const { error: settleError } = await supabase
        .from("debts")
        .update(settlement)
        .eq("id", id)
        .eq("user_id", user.id);

      if (settleError) {
        return actionFailure(
          "settleDebt",
          settleError,
          "Gagal menandai hutang/piutang lunas",
        );
      }
    }

    revalidateFinance("debts");

    return { ok: true };
  }

  const { error: payError } = await supabase.rpc("pay_debt", {
    p_debt_id: id,
    p_amount: remaining,
    p_paid_on: hariIni(),
    p_request_id: null,
  });

  if (payError) {
    return actionFailure(
      "settleDebt",
      payError,
      "Gagal memproses pembayaran",
    );
  }

  revalidateFinance("debts");

  return { ok: true };
}

/** Reopen a settled debt by undoing all recorded payments atomically. */
export async function reopenDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase.rpc("reopen_debt", { p_debt_id: id });

  if (error) {
    return actionFailure(
      "reopenDebt",
      error,
      "Gagal membuka kembali hutang/piutang",
    );
  }

  revalidateFinance("debts");

  return { ok: true };
}
