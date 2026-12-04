"use client";

import * as React from "react";
import { updateBudgetMode } from "@/lib/actions/budgets";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetMode } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { cn } from "@/lib/utils";
import { ShieldCheckIcon, ShieldOffIcon } from "lucide-react";

interface BudgetModeToggleProps {
  mode: BudgetMode;
  compact?: boolean;
}

/**
 * Mode as a setting with its consequence spelled out. No card wrapper: this
 * sits inside the overview surface, so it does not add another band.
 */
export function BudgetModeToggle({ mode, compact = false }: BudgetModeToggleProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = React.useTransition();
  const [value, setValue] = React.useState<BudgetMode>(mode);

  const change = (next: BudgetMode) => {
    if (next === value || isPending) return;
    const previous = value;
    setValue(next);

    startTransition(async () => {
      const res = await updateBudgetMode(next);
      if (!res.ok) {
        setValue(previous);
        toastError(res.error);
        return;
      }
      toast.success(next === "strict" ? t.strictEnabled : t.flexibleEnabled);
    });
  };

  const strict = value === "strict";

  const options = (["flexible", "strict"] as const).map((option) => (
    <button
      key={option}
      type="button"
      onClick={() => change(option)}
      disabled={isPending}
      aria-pressed={value === option}
      className={cn(
        "rounded-md px-2.5 py-1 transition-all disabled:opacity-60",
        compact && "flex-1",
        value === option
          ? "bg-card font-semibold text-foreground shadow-xs"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {option === "flexible" ? t.flexible : t.strict}
    </button>
  ));

  if (compact) {
    return (
      <div
        className="flex w-full flex-col gap-2"
        title={strict ? t.modeStrictDesc : t.modeFlexibleDesc}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-md",
                strict
                  ? "bg-warning/10 text-warning"
                  : "bg-positive/10 text-positive",
              )}
            >
              {strict ? (
                <ShieldCheckIcon className="size-3.5" />
              ) : (
                <ShieldOffIcon className="size-3.5" />
              )}
            </span>
            <span className="truncate">{t.budgetMode}</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            {strict ? t.strict : t.flexible}
          </span>
        </div>

        <div
          role="group"
          aria-label={t.budgetMode}
          className="inline-flex w-full items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium"
        >
          {options}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {strict ? t.modeStrictShort : t.modeFlexibleShort}
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2.5">
      <div className="flex items-start gap-2.5">
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            strict
              ? "bg-warning/10 text-warning"
              : "bg-positive/10 text-positive",
          )}
        >
          {strict ? (
            <ShieldCheckIcon className="size-4" />
          ) : (
            <ShieldOffIcon className="size-4" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {t.budgetMode}: {strict ? t.strict : t.flexible}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {strict ? t.modeStrictDesc : t.modeFlexibleDesc} {t.modeOwnNote}
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label={t.budgetMode}
        className="inline-flex items-center gap-0.5 self-start rounded-lg border bg-muted/40 p-0.5 text-xs font-medium"
      >
        {(["flexible", "strict"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => change(option)}
            disabled={isPending}
            aria-pressed={value === option}
            className={cn(
              "rounded-md px-2.5 py-1 transition-all disabled:opacity-60",
              value === option
                ? "bg-card font-semibold text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option === "flexible" ? t.flexible : t.strict}
          </button>
        ))}
      </div>
    </div>
  );
}
