"use client";

import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetAdherence, CategorySlice } from "@/lib/analytics";

interface ReportHeadlineProps {
  range: number;
  topCategory: CategorySlice | null;
  dailyAverage: number;
  savingsRate: number;
  adherence: BudgetAdherence;
}

/**
 * The report opens with its conclusion: the category that took the most money,
 * then the numbers that frame it.
 */
export function ReportHeadline({
  range,
  topCategory,
  dailyAverage,
  savingsRate,
  adherence,
}: ReportHeadlineProps) {
  const { t } = useI18n();
  const hasBudgets = adherence.budgetCount > 0;
  const adherencePct = Math.round(adherence.usedPct * 100);
  const overBudget = adherence.overCount > 0;

  return (
    <div className="relative overflow-hidden rounded-xl bg-primary p-5 text-primary-foreground sm:p-6 dark:bg-brand-soft dark:text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60 dark:text-muted-foreground">
            {t.reportsTitle} · {range} {t.monthsSuffix}
          </p>
          <div className="mt-2 h-0.5 w-8 rounded-full bg-brand-bright dark:bg-brand" />

          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.12em] text-primary-foreground/60 dark:text-muted-foreground">
            {t.topCategory}
          </p>
          {topCategory ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {topCategory.name}
              </p>
              <p className="font-mono text-sm font-semibold text-brand-bright dark:text-brand">
                {Math.round(topCategory.share * 100)}%
              </p>
            </div>
          ) : (
            <p className="mt-1 text-lg font-semibold">{t.noneYet}</p>
          )}
          {topCategory ? (
            <p className="mt-1 text-xs text-primary-foreground/70 dark:text-muted-foreground">
              <Money value={topCategory.total} /> · {t.ofTotal}
            </p>
          ) : null}
        </div>

        <div className="flex gap-8 text-xs">
          <div>
            <p className="text-primary-foreground/60 dark:text-muted-foreground">
              {t.dailyAverageExpense}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              <Money value={dailyAverage} />
            </p>
          </div>
          <div>
            <p className="text-primary-foreground/60 dark:text-muted-foreground">
              {t.savingsRatio}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {(savingsRate * 100).toFixed(0)}%
            </p>
          </div>
          <div>
            <p className="text-primary-foreground/60 dark:text-muted-foreground">
              {t.budgetAdherence}
            </p>
            <p
              className={`mt-1 text-lg font-semibold tabular-nums ${
                overBudget ? "text-negative" : ""
              }`}
            >
              {hasBudgets ? `${adherencePct}%` : t.noBudgetsYet}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
