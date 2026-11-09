"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  debtDueLabel,
  debtHealth,
  debtPaidPct,
  debtRemaining,
} from "@/lib/analytics";
import { tanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Debt } from "@/lib/types";
import {
  CheckIcon,
  HistoryIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
  WalletIcon,
} from "lucide-react";

interface DebtCardProps {
  debt: Debt;
  isStatusPending: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onPay: () => void;
  onHistory: () => void;
}

const HEALTH_CONFIG = {
  overdue: {
    badge: "bg-negative/10 text-negative ",
    rail: "bg-negative",
  },
  dueSoon: {
    badge: "bg-warning/10 text-warning ",
    rail: "bg-warning",
  },
  upcoming: {
    badge: "bg-brand/10 text-brand",
    rail: "bg-brand",
  },
  paid: {
    badge: "bg-positive/10 text-positive ",
    rail: "bg-positive",
  },
} as const;

export function DebtCard({
  debt,
  isStatusPending,
  onEdit,
  onDelete,
  onToggleStatus,
  onPay,
  onHistory,
}: DebtCardProps) {
  const { locale, t } = useI18n();
  const health = debtHealth(debt);
  const config = HEALTH_CONFIG[health];
  const isPaid = debt.status === "paid";
  const badgeLabel =
    health === "dueSoon"
      ? debtDueLabel(debt, undefined, locale)
      : health === "overdue"
        ? t.overdue
        : health === "upcoming"
          ? t.upcoming
          : t.debtTabPaid;
  const countdown = debtDueLabel(debt, undefined, locale);
  const remaining = debtRemaining(debt);
  const progress = Math.round(debtPaidPct(debt) * 100);

  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5", config.rail)}
      />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {debt.counterparty}
          </p>
          <Badge
            variant="secondary"
            className={`mt-1 border-transparent text-xs font-medium ${config.badge}`}
          >
            {badgeLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            title={t.editDebt}
            className="text-muted-foreground hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="sr-only">{t.editDebt}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onHistory}
            title={t.paymentHistory}
            className="text-muted-foreground hover:text-foreground"
          >
            <HistoryIcon className="size-3.5" />
            <span className="sr-only">{t.paymentHistory}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onToggleStatus}
            disabled={isStatusPending}
            title={isPaid ? t.reopen : t.settle}
            className="text-muted-foreground hover:text-foreground"
          >
            {isPaid ? (
              <RotateCcwIcon className="size-3.5" />
            ) : (
              <CheckIcon className="size-3.5" />
            )}
            <span className="sr-only">{isPaid ? t.reopen : t.settle}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title={t.deleteDebt}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            <span className="sr-only">{t.deleteDebt}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.remainingDebt}
            </p>
            <p className="text-base font-bold tabular-nums text-foreground">
              <Money value={remaining} />
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.totalDebt}
            </p>
            <p className="text-sm font-semibold text-foreground">
              <Money value={Number(debt.amount)} />
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${
                isPaid ? "bg-positive" : "bg-warning"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {t.paidAmount} <Money value={Number(debt.paid_amount)} />
            </span>
            <span className="font-mono text-xs font-semibold text-foreground">
              {progress}%
            </span>
          </div>
        </div>

        <p
          className={
            health === "overdue"
              ? "text-xs font-medium text-negative "
              : health === "dueSoon"
                ? "text-xs font-medium text-warning "
                : health === "paid"
                  ? "text-xs font-medium text-positive "
                  : "text-xs text-muted-foreground"
          }
        >
          {countdown}
          {isPaid && debt.paid_at
            ? ` · ${tanggal(debt.paid_at.slice(0, 10), locale)}`
            : ` · ${t.duePrefix} ${tanggal(debt.due_date, locale)}`}
        </p>

        {debt.notes && (
          <p className="rounded-md bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
            {debt.notes}
          </p>
        )}

        {isPaid ? (
          <Button
            onClick={onToggleStatus}
            disabled={isStatusPending}
            size="sm"
            variant="outline"
            className="mt-auto w-full gap-1.5"
          >
            <RotateCcwIcon className="size-4" />
            {t.reopen}
          </Button>
        ) : (
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Button onClick={onPay} size="sm" className="gap-1.5">
              <WalletIcon className="size-4" />
              {t.pay}
            </Button>
            <Button
              onClick={onToggleStatus}
              disabled={isStatusPending}
              size="sm"
              variant="secondary"
              className="gap-1.5"
            >
              <CheckIcon className="size-4" />
              {t.settle}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
