import Link from "next/link";
import { Money } from "@/components/shared/money";
import type { SavingsAccountBalance } from "@/lib/types";
import { SAVINGS_ACCOUNT_TYPE_LABELS } from "@/lib/savings-labels";

interface SavingsSummaryWidgetProps {
  accounts: SavingsAccountBalance[];
}

export function SavingsSummaryWidget({ accounts }: SavingsSummaryWidgetProps) {
  if (accounts.length === 0) {
    return (
      <div className="flex h-[150px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        <p>Belum ada rekening tabungan.</p>
        <Link
          href="/tabungan"
          className="text-xs font-medium text-primary hover:underline"
        >
          Tambah rekening tabungan &rarr;
        </Link>
      </div>
    );
  }

  const total = accounts.reduce(
    (sum, account) => sum + Number(account.balance),
    0,
  );

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-xs text-muted-foreground">Total saldo tabungan</p>
        <p className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
          <Money value={total} />
        </p>
      </div>

      {accounts.slice(0, 3).map((account) => (
        <div
          key={account.id}
          className="flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: account.color }}
            />
            <span className="truncate font-medium text-foreground">
              {account.name}
            </span>
            <span className="shrink-0 text-muted-foreground">
              {SAVINGS_ACCOUNT_TYPE_LABELS[account.account_type]}
            </span>
          </div>
          <span className="shrink-0 font-semibold tabular-nums text-foreground">
            <Money value={Number(account.balance)} />
          </span>
        </div>
      ))}

      {accounts.length > 3 && (
        <Link
          href="/tabungan"
          className="self-end text-xs font-medium text-primary hover:underline"
        >
          Lihat semua rekening ({accounts.length}) &rarr;
        </Link>
      )}
    </div>
  );
}
