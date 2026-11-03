"use client";

import * as React from "react";
import { updateBudgetMode } from "@/lib/actions/budgets";
import type { BudgetMode } from "@/lib/types";
import { toast } from "sonner";
import { ShieldCheckIcon, ShieldOffIcon } from "lucide-react";

interface BudgetModeToggleProps {
  mode: BudgetMode;
}

export function BudgetModeToggle({ mode }: BudgetModeToggleProps) {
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
        toast.error(res.error);
        return;
      }
      toast.success(
        next === "strict"
          ? "Mode anggaran ketat diaktifkan"
          : "Mode anggaran fleksibel diaktifkan",
      );
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <div
          className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
            value === "strict"
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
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
            Mode Anggaran:{" "}
            {value === "strict" ? "Ketat" : "Fleksibel"}
          </p>
          <p className="text-xs text-muted-foreground">
            {value === "strict"
              ? "Transaksi ditolak jika melebihi batas kategori yang dianggarkan."
              : "Transaksi tetap boleh melebihi batas, tetapi akan diberi peringatan."}{" "}
            Anggaran tertentu dapat memakai pengaturan sendiri.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 self-start rounded-lg bg-muted p-1 text-xs font-medium sm:self-auto">
        <button
          type="button"
          onClick={() => change("flexible")}
          disabled={isPending}
          className={`rounded-md px-2.5 py-1.5 transition-all ${
            value === "flexible"
              ? "bg-background font-semibold text-emerald-600 shadow-xs dark:text-emerald-400"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Fleksibel
        </button>
        <button
          type="button"
          onClick={() => change("strict")}
          disabled={isPending}
          className={`rounded-md px-2.5 py-1.5 transition-all ${
            value === "strict"
              ? "bg-background font-semibold text-amber-600 shadow-xs dark:text-amber-400"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Ketat
        </button>
      </div>
    </div>
  );
}
