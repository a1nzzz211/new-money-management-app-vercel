import Link from "next/link";
import { Money } from "@/components/shared/money";
import { categoryDisplayName } from "@/lib/category-labels";
import { tanggalPendek } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { TransactionWithCategory } from "@/lib/data";
import type { AppLocale } from "@/lib/types";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  VaultIcon,
} from "lucide-react";

interface RecentTransactionsProps {
  transactions: TransactionWithCategory[];
  locale: AppLocale;
}

export function RecentTransactions({
  transactions,
  locale,
}: RecentTransactionsProps) {
  const t = getDictionary(locale);

  if (!transactions || transactions.length === 0) {
    return (
      <div className="flex h-[200px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground">
        <p>{t.noTransactions}</p>
        <Link
          href="/transaksi"
          className="text-xs font-medium text-primary hover:underline"
        >
          {t.startRecording} &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {transactions.map((tx) => {
        const isIncome = tx.type === "income";
        const isSavings = tx.type === "savings";
        const isDebt = tx.type === "debt";
        const isSavingsWithdrawal =
          isSavings && tx.savings_flow === "withdrawal";
        const isDebtPayment = isDebt && tx.debt_flow === "payment";

        return (
          <div
            key={tx.id}
            className="-mx-2 flex items-center justify-between rounded-lg px-2 py-3 transition-colors first:pt-0 last:pb-0 hover:bg-muted/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                  isIncome
                    ? "bg-positive/10 text-positive"
                    : isSavings
                      ? "bg-info/10 text-info"
                      : isDebt
                        ? "bg-warning/10 text-warning"
                        : "bg-negative/10 text-negative"
                }`}
              >
                {isIncome ? (
                  <ArrowDownLeftIcon className="size-4" />
                ) : isSavings ? (
                  <VaultIcon className="size-4" />
                ) : isDebt ? (
                  <HandCoinsIcon className="size-4" />
                ) : (
                  <ArrowUpRightIcon className="size-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {tx.description?.trim() ||
                    (tx.category
                      ? categoryDisplayName(tx.category.name, locale)
                      : t.transactionFallback)}
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{tanggalPendek(tx.occurred_on, locale)}</span>
                  <span>&bull;</span>
                  <span
                    className="inline-flex items-center gap-1 truncate"
                    style={{ color: tx.category?.color ?? "inherit" }}
                  >
                    {tx.category
                      ? categoryDisplayName(tx.category.name, locale)
                      : t.noCategory}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 pl-2">
              <p
                className={`text-sm font-semibold tabular-nums ${
                  isIncome
                    ? "text-positive"
                    : isSavings
                      ? "text-info"
                      : isDebt
                        ? "text-warning"
                        : "text-foreground"
                }`}
              >
                {isIncome ||
                isSavingsWithdrawal ||
                (isDebt && !isDebtPayment)
                  ? "+"
                  : "-"}
                <Money value={Number(tx.amount)} />
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
