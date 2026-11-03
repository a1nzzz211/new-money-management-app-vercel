import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { debtDueLabel, debtHealth } from "@/lib/analytics";
import { tanggal } from "@/lib/format";
import type { Debt } from "@/lib/types";
import {
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

interface DebtCardProps {
  debt: Debt;
  isStatusPending: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
}

const HEALTH_CONFIG = {
  overdue: {
    label: "Terlambat",
    badge: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  dueSoon: {
    label: "Jatuh Tempo",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  upcoming: {
    label: "Akan datang",
    badge: "bg-primary/10 text-primary",
  },
  paid: {
    label: "Lunas",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
} as const;

export function DebtCard({
  debt,
  isStatusPending,
  onEdit,
  onDelete,
  onToggleStatus,
}: DebtCardProps) {
  const health = debtHealth(debt);
  const config = HEALTH_CONFIG[health];
  const isPaid = debt.status === "paid";
  const badgeLabel = health === "dueSoon" ? debtDueLabel(debt) : config.label;
  const countdown = debtDueLabel(debt);

  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {debt.counterparty}
          </p>
          <Badge
            variant="secondary"
            className={`mt-1 border-transparent text-[11px] font-medium ${config.badge}`}
          >
            {badgeLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            title="Edit Hutang"
            className="text-muted-foreground hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="sr-only">Edit</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onToggleStatus}
            disabled={isStatusPending}
            title={isPaid ? "Buka Kembali" : "Tandai Lunas"}
            className="text-muted-foreground hover:text-foreground"
          >
            {isPaid ? (
              <RotateCcwIcon className="size-3.5" />
            ) : (
              <CheckIcon className="size-3.5" />
            )}
            <span className="sr-only">
              {isPaid ? "Buka Kembali" : "Tandai Lunas"}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title="Hapus Hutang"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            <span className="sr-only">Hapus</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">Jumlah Hutang</p>
            <p className="text-base font-bold tabular-nums text-foreground">
              <Money value={Number(debt.amount)} />
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Jatuh Tempo</p>
            <p className="text-sm font-semibold text-foreground">
              {tanggal(debt.due_date)}
            </p>
          </div>
        </div>

        <p
          className={
            health === "overdue"
              ? "text-xs font-medium text-red-600 dark:text-red-400"
              : health === "dueSoon"
                ? "text-xs font-medium text-amber-600 dark:text-amber-400"
                : health === "paid"
                  ? "text-xs font-medium text-emerald-600 dark:text-emerald-400"
                  : "text-xs text-muted-foreground"
          }
        >
          {countdown}
          {isPaid && debt.paid_at
            ? ` · ${tanggal(debt.paid_at.slice(0, 10))}`
            : ""}
        </p>

        {debt.notes && (
          <p className="rounded-md bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
            {debt.notes}
          </p>
        )}

        <Button
          onClick={onToggleStatus}
          disabled={isStatusPending}
          size="sm"
          variant={isPaid ? "outline" : "secondary"}
          className="mt-1 w-full gap-1.5"
        >
          {isPaid ? (
            <>
              <RotateCcwIcon className="size-4" />
              Buka Kembali
            </>
          ) : (
            <>
              <CheckIcon className="size-4" />
              Tandai Lunas
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
