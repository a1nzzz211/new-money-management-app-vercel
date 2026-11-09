"use client";

import * as React from "react";
import { updateBudgetMode } from "@/lib/actions/budgets";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetMode } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { ShieldCheckIcon, ShieldOffIcon } from "lucide-react";

interface BudgetModeToggleProps {
  mode: BudgetMode;
}

export function BudgetModeToggle({ mode }: BudgetModeToggleProps) {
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
      toast.success(
        next === "strict" ? t.strictEnabled : t.flexibleEnabled,
      );
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <div
          className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
            value === "strict"
              ? "bg-warning/10 text-warning "
              : "bg-positive/10 text-positive "
          }`}
        >
          {value === "strict" ? (
            <ShieldCheckIcon className="size-4" />
          ) : (
            <ShieldOffIcon className="size-4" />
          )}
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            {t.budgetMode}:{" "}
            {value === "strict" ? t.strict : t.flexible}
          </p>
          <p className="text-xs text-muted-foreground">
            {value === "strict"
              ? t.modeStrictDesc
              : t.modeFlexibleDesc}{" "}
            {t.modeOwnNote}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 self-start rounded-lg border bg-muted/40 p-0.5 text-xs font-medium sm:self-auto">
        <button
          type="button"
          onClick={() => change("flexible")}
          disabled={isPending}
          className={`rounded-md px-2.5 py-1.5 transition-all ${
            value === "flexible"
              ? "bg-card font-semibold shadow-xs text-positive "
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t.flexible}
        </button>
        <button
          type="button"
          onClick={() => change("strict")}
          disabled={isPending}
          className={`rounded-md px-2.5 py-1.5 transition-all ${
            value === "strict"
              ? "bg-card font-semibold shadow-xs text-warning "
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t.strict}
        </button>
      </div>
    </div>
  );
}
