"use server";

import { requireUser, revalidateFinance } from "@/lib/actions/helpers";
import { tanggalValid } from "@/lib/format";
import {
  debtSchema,
  type ActionResult,
  type DebtFormValues,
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
      error: parsed.error.issues[0]?.message ?? "Data hutang tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { error } = await supabase.from("debts").insert({
    user_id: user.id,
    counterparty: parsed.data.counterparty,
    amount: parsed.data.amount,
    due_date: dueDate,
    notes: normalizeNotes(parsed.data.notes),
    status: "unpaid",
  });

  if (error) {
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
      error: parsed.error.issues[0]?.message ?? "Data hutang tidak valid",
    };
  }

  const dueDate = tanggalValid(parsed.data.dueDate);
  if (!dueDate) {
    return { ok: false, error: "Tanggal jatuh tempo tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data, error } = await supabase
    .from("debts")
    .update({
      counterparty: parsed.data.counterparty,
      amount: parsed.data.amount,
      due_date: dueDate,
      notes: normalizeNotes(parsed.data.notes),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "Hutang tidak ditemukan" };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data, error } = await supabase
    .from("debts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "Hutang tidak ditemukan" };
  }

  revalidateFinance("debts");

  return { ok: true };
}

async function setDebtStatus(
  id: string,
  status: "unpaid" | "paid",
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data, error } = await supabase
    .from("debts")
    .update({
      status,
      paid_at: status === "paid" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "Hutang tidak ditemukan" };
  }

  revalidateFinance("debts");

  return { ok: true };
}

export async function settleDebt(id: string): Promise<ActionResult> {
  return setDebtStatus(id, "paid");
}

export async function reopenDebt(id: string): Promise<ActionResult> {
  return setDebtStatus(id, "unpaid");
}
