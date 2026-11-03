import { netCashFlow } from "@/lib/analytics";
import { getTransactionTotals } from "@/lib/data";
import { rupiah } from "@/lib/format";
import type { createClient } from "@/lib/supabase/server";
import type {
  DebtFlow,
  SavingsFlow,
  TransactionType,
} from "@/lib/types";
import type { ActionResult } from "@/lib/validation";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export interface CashFlowExclusion {
  type: TransactionType;
  amount: number;
  savingsFlow: SavingsFlow | null;
  debtFlow: DebtFlow | null;
  occurredOn: string;
}

/** Undo a transaction's effect on the month's net cash flow. */
function netEffectToUndo(tx: CashFlowExclusion): number {
  switch (tx.type) {
    case "income":
      return -Number(tx.amount);
    case "expense":
      return Number(tx.amount);
    case "savings":
      return tx.savingsFlow === "withdrawal"
        ? -Number(tx.amount)
        : Number(tx.amount);
    case "debt":
      return tx.debtFlow === "payment"
        ? Number(tx.amount)
        : -Number(tx.amount);
    default:
      return 0;
  }
}

/**
 * A savings deposit must leave non-negative cash flow for its month.
 * Used by /tabungan, /transaksi savings deposits, and Target contributions.
 *
 * Pass the existing transaction while editing so the current row is not
 * counted against the new amount.
 */
export async function checkSavingsDeposit(
  supabase: Supabase,
  occurredOn: string,
  amount: number,
  exclude?: CashFlowExclusion,
): Promise<ActionResult> {
  const month = occurredOn.slice(0, 7);
  const totals = await getTransactionTotals(supabase, { month });
  let available = netCashFlow(totals);

  if (exclude && exclude.occurredOn.slice(0, 7) === month) {
    available += netEffectToUndo(exclude);
  }

  if (amount > available) {
    return {
      ok: false,
      error:
        available > 0
          ? `Setoran melebihi arus kas bersih bulan ini (${rupiah(available)}).`
          : "Arus kas bersih bulan ini belum tersedia untuk disetor.",
    };
  }

  return { ok: true };
}
