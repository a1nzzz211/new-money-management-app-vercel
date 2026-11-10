"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetStatus } from "@/lib/analytics";
import type { BudgetMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PencilIcon, Trash2Icon } from "lucide-react";

interface BudgetCardProps {
  status: BudgetStatus;
  globalMode: BudgetMode;
  onEdit: () => void;
  onDelete: () => void;
}

const HEALTH_CONFIG = {
  safe: {
    badge: "bg-positive/10 text-positive ",
    bar: "bg-positive",
  },
  warning: {
    badge: "bg-warning/10 text-warning ",
    bar: "bg-warning",
  },
  over: {
    badge: "bg-negative/10 text-negative ",
    bar: "bg-negative",
  },
  unavailable: {
    badge: "bg-muted text-muted-foreground",
    bar: "bg-muted-foreground",
  },
} as const;

export function BudgetCard({
  status,
  globalMode,
  onEdit,
  onDelete,
}: BudgetCardProps) {
  const { t } = useI18n();
  const { budget, spent, remaining, usedPct, limit, limitAvailable } = status;
  const config = HEALTH_CONFIG[status.status];
  const healthLabel =
    status.status === "safe"
      ? t.budgetSafe
      : status.status === "warning"
        ? t.budgetWarning
        : status.status === "over"
          ? t.budgetOver
          : t.budgetUnavailable;
  const usedPctDisplay = Math.round(usedPct * 100);
  const barWidth = limitAvailable ? Math.min(usedPctDisplay, 100) : 0;
  const percentMode = budget.limit_mode === "percent";

  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5", config.bar)}
      />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="size-3 shrink-0 rounded-full"
            style={{ backgroundColor: budget.category?.color ?? "#3b82f6" }}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {budget.category?.name ?? t.noCategory}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {limitAvailable
                ? `${usedPctDisplay}% ${t.usedPercent}`
                : t.limitUnavailable}
              {percentMode ? ` · ${budget.limit_percent}% ${t.percentIncomeShort}` : ""}
              {status.enforcement !== globalMode
                ? ` · ${status.enforcement === "strict" ? t.strictShort : t.flexibleShort}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Badge
            variant="secondary"
            className={`border-transparent text-xs font-medium ${config.badge}`}
          >
            {healthLabel}
          </Badge>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            title={t.editBudget}
            className="text-muted-foreground hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="sr-only">{t.editBudget}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title={t.deleteBudget}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            <span className="sr-only">{t.deleteBudget}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.spentLabel}
            </p>
            <p className="text-base font-bold tabular-nums text-foreground">
              <Money value={spent} />
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.limitLabel}
            </p>
            <p className="text-base font-bold tabular-nums text-foreground">
              {limitAvailable ? (
                <Money value={limit} />
              ) : (
                <span className="text-sm font-semibold text-muted-foreground">
                  {t.noLimitValue}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all ${config.bar}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        <div className="mt-auto">
          {status.status === "unavailable" ? (
            <p className="text-xs text-warning ">
              {t.unavailableBudgetDesc}
            </p>
          ) : status.status === "over" ? (
            <p className="text-xs font-medium text-negative ">
              {t.overBy} <Money value={spent - limit} />
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t.remainingBudget}{" "}
              <span className="font-semibold text-foreground">
                <Money value={remaining} />
              </span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
