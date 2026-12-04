"use client";

import { Button } from "@/components/ui/button";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  debtDueLabel,
  debtHealth,
  debtPaidPct,
  debtRemaining,
  type DebtHealth,
} from "@/lib/analytics";
import { bulanPendek, hariAngka, tanggal } from "@/lib/format";
import type { Debt, DebtDirection } from "@/lib/types";
import {
  CheckIcon,
  HistoryIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
  WalletIcon,
} from "lucide-react";

interface DebtLedgerProps {
  debts: Debt[];
  isStatusPending: boolean;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onSettle: (debt: Debt) => void;
  onReopen: (debt: Debt) => void;
  onPay: (debt: Debt) => void;
  onHistory: (debt: Debt) => void;
}

const SECTIONS: Array<{
  direction: DebtDirection;
  dot: string;
}> = [
  { direction: "payable", dot: "bg-negative" },
  { direction: "receivable", dot: "bg-info" },
];

export function DebtLedger({
  debts,
  isStatusPending,
  onEdit,
  onDelete,
  onSettle,
  onReopen,
  onPay,
  onHistory,
}: DebtLedgerProps) {
  const { locale, t } = useI18n();

  const countdownTone = (health: DebtHealth) =>
    health === "overdue"
      ? "text-negative"
      : health === "dueSoon"
        ? "text-warning"
        : health === "paid"
          ? "text-positive"
          : "text-muted-foreground";

  return (
    <div className="grid gap-5 2xl:grid-cols-2 2xl:items-start">
      {SECTIONS.map(({ direction, dot }) => {
        const items = debts.filter((debt) => debt.direction === direction);
        const total = items.reduce((sum, debt) => sum + debtRemaining(debt), 0);
        const receivable = direction === "receivable";

        return (
          <section
            key={direction}
            className="overflow-hidden rounded-xl border bg-card"
          >
            <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-2">
                <span aria-hidden className={`size-2 rounded-full ${dot}`} />
                <h2 className="text-sm font-semibold text-foreground">
                  {receivable ? t.debtSectionReceivable : t.debtSectionPayable}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? t.debtCountActiveOne : t.debtCountActive}
                </span>
              </div>
              {total > 0 ? (
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  <Money value={total} />
                </span>
              ) : null}
            </header>

            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                {receivable ? t.debtEmptyReceivableTitle : t.debtEmptyPayableTitle}
              </p>
            ) : (
              <ul className="max-h-[504px] divide-y divide-border overflow-y-auto overscroll-contain sm:max-h-[336px]">
                {items.map((debt) => {
                  const health = debtHealth(debt);
                  const isPaid = debt.status === "paid";
                  const remaining = debtRemaining(debt);
                  const progress = Math.round(debtPaidPct(debt) * 100);

                  return (
                    <li
                      key={debt.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
                    >
                      <div className="flex w-14 shrink-0 flex-row items-baseline gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 sm:flex-col sm:items-center sm:gap-0 sm:py-2">
                        <span className="text-base font-semibold tabular-nums">
                          {hariAngka(debt.due_date)}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                          {bulanPendek(debt.due_date, locale)}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {debt.counterparty}
                          </p>
                          <span
                            className={`text-[11px] font-medium ${countdownTone(health)}`}
                          >
                            {debtDueLabel(debt, undefined, locale)}
                          </span>
                        </div>

                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {isPaid && debt.paid_at
                            ? tanggal(debt.paid_at.slice(0, 10), locale)
                            : `${t.duePrefix} ${tanggal(debt.due_date, locale)}`}
                          {debt.notes ? ` · ${debt.notes}` : ""}
                        </p>

                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 w-full max-w-56 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${
                                isPaid ? "bg-positive" : "bg-warning"
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {receivable
                              ? t.receivedAmount
                              : t.paidAmount}{" "}
                            <Money value={Number(debt.paid_amount)} /> ·{" "}
                            {progress}%
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-end justify-between gap-3 sm:flex-col sm:items-end">
                        <div className="text-right">
                          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                            {receivable
                              ? t.remainingReceivable
                              : t.remainingDebt}
                          </p>
                          <p className="text-base font-semibold tabular-nums text-foreground">
                            <Money value={remaining} />
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          {isPaid ? (
                            <Button
                              onClick={() => onReopen(debt)}
                              disabled={isStatusPending}
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                            >
                              <RotateCcwIcon className="size-3.5" />
                              {t.reopen}
                            </Button>
                          ) : (
                            <Button
                              onClick={() => onPay(debt)}
                              size="sm"
                              className="gap-1.5"
                            >
                              <WalletIcon className="size-3.5" />
                              {receivable ? t.receive : t.pay}
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => onHistory(debt)}
                            title={t.paymentHistory}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <HistoryIcon className="size-3.5" />
                            <span className="sr-only">{t.paymentHistory}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => onEdit(debt)}
                            title={t.editDebt}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <PencilIcon className="size-3.5" />
                            <span className="sr-only">{t.editDebt}</span>
                          </Button>
                          {!isPaid && (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => onSettle(debt)}
                              disabled={isStatusPending}
                              title={t.settle}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <CheckIcon className="size-3.5" />
                              <span className="sr-only">{t.settle}</span>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => onDelete(debt)}
                            title={t.deleteDebt}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2Icon className="size-3.5" />
                            <span className="sr-only">{t.deleteDebt}</span>
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
