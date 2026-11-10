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
  direction: DebtDirection;
  isStatusPending: boolean;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onToggleStatus: (debt: Debt) => void;
  onPay: (debt: Debt) => void;
  onHistory: (debt: Debt) => void;
}

const GROUP_ORDER: DebtHealth[] = ["overdue", "dueSoon", "upcoming", "paid"];

const HEALTH_DOT: Record<DebtHealth, string> = {
  overdue: "bg-negative",
  dueSoon: "bg-warning",
  upcoming: "bg-info",
  paid: "bg-positive",
};

export function DebtLedger({
  debts,
  direction,
  isStatusPending,
  onEdit,
  onDelete,
  onToggleStatus,
  onPay,
  onHistory,
}: DebtLedgerProps) {
  const { locale, t } = useI18n();

  const groupLabel = (health: DebtHealth) =>
    health === "overdue"
      ? t.overdue
      : health === "dueSoon"
        ? t.sevenDays
        : health === "upcoming"
          ? t.upcoming
          : t.debtTabPaid;

  const countdownTone = (health: DebtHealth) =>
    health === "overdue"
      ? "text-negative"
      : health === "dueSoon"
        ? "text-warning"
        : health === "paid"
          ? "text-positive"
          : "text-muted-foreground";

  const groups = GROUP_ORDER.map((health) => ({
    health,
    items: debts.filter((debt) => debtHealth(debt) === health),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <section key={group.health} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className={`size-1.5 rounded-full ${HEALTH_DOT[group.health]}`}
            />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {groupLabel(group.health)}
            </h3>
            <span className="font-mono text-[11px] text-muted-foreground">
              {group.items.length}
            </span>
            <span aria-hidden className="ml-1 h-px flex-1 bg-border" />
          </div>

          <ul className="divide-y divide-border overflow-hidden rounded-xl border bg-card">
            {group.items.map((debt) => {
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

                    <p className="mt-0.5 text-xs text-muted-foreground">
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
                        {direction === "receivable"
                          ? t.receivedAmount
                          : t.paidAmount}{" "}
                        <Money value={Number(debt.paid_amount)} /> · {progress}%
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-end justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        {direction === "receivable"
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
                          onClick={() => onToggleStatus(debt)}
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
                          {direction === "receivable" ? t.receive : t.pay}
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
                          onClick={() => onToggleStatus(debt)}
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
        </section>
      ))}
    </div>
  );
}
