"use client";

import { Button } from "@/components/ui/button";
import { CategoryName } from "@/components/shared/category-name";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetStatus } from "@/lib/analytics";
import type { BudgetMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PencilIcon, ShieldCheckIcon, ShieldOffIcon, Trash2Icon } from "lucide-react";

const HEALTH = {
  safe: { text: "text-positive", dot: "bg-positive", bar: "bg-positive" },
  warning: { text: "text-warning", dot: "bg-warning", bar: "bg-warning" },
  over: { text: "text-negative", dot: "bg-negative", bar: "bg-negative" },
  unavailable: {
    text: "text-muted-foreground",
    dot: "bg-muted-foreground",
    bar: "bg-muted-foreground",
  },
} as const;

export function BudgetRow({
  status,
  globalMode,
  onEdit,
  onDelete,
}: {
  status: BudgetStatus;
  globalMode: BudgetMode;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const { budget, spent, remaining, usedPct, limit, limitAvailable } = status;
  const config = HEALTH[status.status];

  const healthLabel =
    status.status === "safe"
      ? t.budgetSafe
      : status.status === "warning"
        ? t.budgetWarning
        : status.status === "over"
          ? t.budgetOver
          : t.budgetUnavailable;

  const percentMode = budget.limit_mode === "percent";
  const strict = status.enforcement === "strict";
  const overridden = status.enforcement !== globalMode;
  const meta = percentMode
    ? `${budget.limit_percent}% ${t.percentIncomeShort}`
    : null;

  const usedPctDisplay = Math.round(usedPct * 100);
  const barWidth = limitAvailable ? Math.min(usedPctDisplay, 100) : 0;

  return (
    <div
      role="listitem"
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3.5 transition-colors last:border-b-0 hover:bg-muted/30 lg:grid-cols-[minmax(0,1fr)_minmax(170px,auto)_minmax(150px,auto)] lg:gap-y-0 lg:px-5"
    >
      <div className="col-start-1 row-start-1 min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: budget.category?.color ?? "#3b82f6" }}
          />
          <p className="min-w-0 truncate text-sm font-medium text-foreground">
            {budget.category ? (
              <CategoryName name={budget.category.name} />
            ) : (
              t.noCategory
            )}
          </p>
          {overridden ? (
            <span
              title={t.modeOwnNote}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none",
                strict
                  ? "border-warning/30 bg-warning/10 text-warning ring-1 ring-inset ring-warning/30"
                  : "border-border bg-muted/50 text-muted-foreground ring-1 ring-inset ring-border",
              )}
            >
              {strict ? (
                <ShieldCheckIcon className="size-3" />
              ) : (
                <ShieldOffIcon className="size-3" />
              )}
              {strict ? t.strict : t.flexible}
            </span>
          ) : null}
          {meta ? (
            <span className="text-[11px] text-muted-foreground">{meta}</span>
          ) : null}
        </div>

        <div className="mt-2 flex items-center gap-2 pl-5">
          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full", config.bar)}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
            {limitAvailable ? `${usedPctDisplay}%` : "—"}
          </span>
        </div>
      </div>

      <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-1.5 lg:col-start-3">
        <span
          title={healthLabel}
          className={cn(
            "flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap",
            config.text,
          )}
        >
          <span aria-hidden className={cn("size-1.5 rounded-full", config.dot)} />
          {status.status === "safe" ? (
            <span className="sr-only">{healthLabel}</span>
          ) : (
            healthLabel
          )}
        </span>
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

      <div className="col-span-2 col-start-1 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:text-right">
        <p className="flex flex-wrap items-baseline gap-1.5 text-[11px] text-muted-foreground lg:justify-end">
          <span className="text-sm font-semibold tabular-nums text-foreground">
            <Money value={spent} />
          </span>
          <span>{t.budgetOf}</span>
          <span className="tabular-nums">
            {limitAvailable ? <Money value={limit} /> : t.noLimitValue}
          </span>
        </p>
        {status.status === "over" ? (
          <p className="text-[11px] font-medium text-negative lg:text-right">
            {t.overBy} <Money value={spent - limit} />
          </p>
        ) : status.status === "unavailable" ? (
          <p className="text-[11px] text-warning lg:text-right">
            {t.limitUnavailable}
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground lg:text-right">
            {t.remainingBudget} <Money value={remaining} />
          </p>
        )}
      </div>
    </div>
  );
}
