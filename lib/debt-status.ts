import type { DebtStatus } from "@/lib/types";

export type DebtStatusInput = {
  /** New debt amount after the edit. */
  amount: number;
  /** Total already paid, which the edit cannot go below. */
  paidAmount: number;
  status: DebtStatus;
  paidAt: string | null;
  /** ISO timestamp used when a newly settled row needs a paid_at. */
  now: string;
};

export type DebtStatusResult = {
  status: DebtStatus;
  paid_at: string | null;
};

/**
 * Reconcile status/paid_at with the amount after an edit.
 * Settled when the amount no longer exceeds what was paid, otherwise unpaid.
 */
export function debtStatusAfterEdit({
  amount,
  paidAmount,
  paidAt,
  now,
}: DebtStatusInput): DebtStatusResult {
  if (amount <= paidAmount) {
    return { status: "paid", paid_at: paidAt ?? now };
  }

  return { status: "unpaid", paid_at: null };
}
