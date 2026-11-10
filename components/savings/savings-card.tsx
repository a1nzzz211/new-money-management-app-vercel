"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import { savingsAccountTypeLabel } from "@/lib/savings-labels";
import { tanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SavingsAccountBalance } from "@/lib/types";
import {
  ArchiveIcon,
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

interface SavingsCardProps {
  account: SavingsAccountBalance;
  onDeposit: () => void;
  onWithdraw: () => void;
  onEdit: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

export function SavingsCard({
  account,
  onDeposit,
  onWithdraw,
  onEdit,
  onToggleArchive,
  onDelete,
}: SavingsCardProps) {
  const { locale, t } = useI18n();
  const archived = account.is_archived;

  return (
    <Card
      className={cn(
        "relative flex h-full flex-col overflow-hidden",
        archived && "opacity-70",
      )}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ backgroundColor: account.color }}
      />

      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-0">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {account.name}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="border-transparent bg-muted text-[10px] font-medium text-muted-foreground"
            >
              {savingsAccountTypeLabel(account.account_type, locale)}
            </Badge>
            {archived && (
              <Badge variant="secondary" className="text-[10px]">
                {t.archivedBadge}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            title={t.editAccount}
            className="text-muted-foreground hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="sr-only">{t.editAccount}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onToggleArchive}
            title={archived ? t.activateAccount : t.archiveAccount}
            className="text-muted-foreground hover:text-foreground"
          >
            {archived ? (
              <RotateCcwIcon className="size-3.5" />
            ) : (
              <ArchiveIcon className="size-3.5" />
            )}
            <span className="sr-only">
              {archived ? t.activateAccount : t.archiveAccount}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title={t.deleteSavingsAccount}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            <span className="sr-only">{t.deleteSavingsAccount}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        <div className="mt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {t.currentBalance}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            <Money value={Number(account.balance)} />
          </p>
        </div>

        {account.notes && (
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
            {account.notes}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-3 text-[11px] text-muted-foreground">
          <span>
            {t.openingBalanceShort}{" "}
            <span className="font-medium text-foreground">
              <Money value={Number(account.opening_balance)} />
            </span>
          </span>
          {account.last_movement_on ? (
            <>
              <span aria-hidden>·</span>
              <span>
                {t.lastMovement}{" "}
                {tanggalPendek(account.last_movement_on, locale)}
              </span>
            </>
          ) : null}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          <Button
            onClick={onDeposit}
            size="sm"
            className="gap-1.5"
            disabled={archived}
          >
            <ArrowDownToLineIcon className="size-4" />
            {t.depositAction}
          </Button>
          <Button
            onClick={onWithdraw}
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={archived || Number(account.balance) <= 0}
          >
            <ArrowUpFromLineIcon className="size-4" />
            {t.withdrawalAction}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
