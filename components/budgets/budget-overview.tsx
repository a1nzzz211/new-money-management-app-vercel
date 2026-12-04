import type { ReactNode } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { BudgetModeToggle } from "@/components/budgets/budget-mode-toggle";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { BudgetStatus } from "@/lib/analytics";
import type { AppLocale, BudgetMode } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BudgetOverviewProps {
  statuses: BudgetStatus[];
  incomeBase: number;
  incomeActual: number;
  savingsAmount: number;
  mode: BudgetMode;
  locale: AppLocale;
}

function Stat({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: "negative" | "warning";
}) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 text-[13px] font-semibold whitespace-nowrap tabular-nums sm:text-sm",
          tone === "negative" && "text-negative",
          tone === "warning" && "text-warning",
        )}
      >
        {value}
      </p>
      {note ? (
        <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}

/**
 * The page's single focal surface: what is left, how fast it is being used,
 * and how much of income is committed. Income, mode, and rule notes live in
 * the same card so the page does not stack bands before the list.
 */
export function BudgetOverview({
  statuses,
  incomeBase,
  incomeActual,
  savingsAmount,
  mode,
  locale,
}: BudgetOverviewProps) {
  const t = getDictionary(locale);

  const available = statuses.filter((item) => item.limitAvailable);
  const totalLimit = available.reduce((sum, item) => sum + item.limit, 0);
  const totalSpent = available.reduce((sum, item) => sum + item.spent, 0);
  const remaining = totalLimit - totalSpent;
  const overCount = available.filter((item) => item.status === "over").length;
  const warningCount = available.filter(
    (item) => item.status === "warning",
  ).length;
  const unavailableCount = statuses.length - available.length;
  const allocationPct =
    incomeBase > 0
      ? Math.round(((totalLimit + savingsAmount) / incomeBase) * 100)
      : null;
  const unpostedIncome = Math.max(incomeBase - incomeActual, 0);
  const usedPct = totalLimit > 0 ? Math.min(totalSpent / totalLimit, 1) : 0;
  const countLabel =
    statuses.length === 1 ? t.budgetedCategoriesOne : t.budgetedCategories;
  const allClear =
    overCount === 0 && warningCount === 0 && unavailableCount === 0;

  const barTone =
    overCount > 0
      ? "bg-negative"
      : warningCount > 0
        ? "bg-warning"
        : "bg-positive";

  if (statuses.length === 0) {
    return (
      <Card>
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {t.totalIncome}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              <Money value={incomeBase} />
            </p>
            {incomeBase > 0 ? (
              unpostedIncome > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {t.includedScheduledIncome}{" "}
                  <span className="font-medium text-foreground">
                    <Money value={unpostedIncome} />
                  </span>
                </p>
              ) : null
            ) : (
              <p className="mt-1 text-xs text-warning">{t.noIncomeThisMonth}</p>
            )}
            {savingsAmount > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {t.savingsAllocatedNote}{" "}
                <span className="font-medium text-foreground">
                  <Money value={savingsAmount} />
                </span>
              </p>
            ) : null}
          </div>
          <div data-tour="anggaran-mode" className="w-full shrink-0 lg:w-64">
            <BudgetModeToggle mode={mode} compact />
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {t.remainingBudgetLabel}
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              <Money value={remaining} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.budgetOf}{" "}
              <span className="font-medium text-foreground">
                <Money value={totalLimit} />
              </span>{" "}
              · {statuses.length} {countLabel}
            </p>

            {allClear ? (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-positive">
                <CheckIcon className="size-3.5" />
                {t.budgetAllOnTrack}
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium">
                {overCount > 0 ? (
                  <span className="text-negative">
                    {overCount} {t.budgetOver}
                  </span>
                ) : null}
                {warningCount > 0 ? (
                  <span className="text-warning">
                    {warningCount} {t.budgetWarning}
                  </span>
                ) : null}
                {unavailableCount > 0 ? (
                  <span className="text-muted-foreground">
                    {unavailableCount} {t.budgetUnavailable}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <div data-tour="anggaran-mode" className="w-full shrink-0 lg:w-64">
            <BudgetModeToggle mode={mode} compact />
          </div>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={`${Math.round(usedPct * 100)}% ${t.usedPercent}`}
        >
          <div
            className={cn("h-full rounded-full transition-all", barTone)}
            style={{ width: `${usedPct * 100}%` }}
          />
        </div>

        <div
          data-tour="anggaran-stats"
          className="grid grid-cols-3 gap-3 border-t pt-4"
        >
          <Stat label={t.spentLabel} value={<Money value={totalSpent} />} />
          <Stat
            label={t.totalBudget}
            value={<Money value={totalLimit} />}
            note={`${Math.round(usedPct * 100)}% ${t.usedPercent}`}
          />
          <Stat
            label={t.budgetAllocationLabel}
            value={allocationPct === null ? t.noIncome : `${allocationPct}%`}
            note={t.percentOfIncome}
            tone={
              allocationPct !== null && allocationPct > 100
                ? "negative"
                : allocationPct !== null && allocationPct >= 90
                  ? "warning"
                  : undefined
            }
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t px-5 py-3">
        {incomeBase > 0 && totalLimit + savingsAmount > incomeBase + 0.01 ? (
          <p className="text-[11px] font-medium text-negative">
            {t.savingsAllocationOver}
          </p>
        ) : null}

        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded text-[11px] font-medium text-muted-foreground transition-colors select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            <ChevronDownIcon className="size-3.5 transition-transform group-open:rotate-180" />
            {t.budgetDetails}
          </summary>
          <div className="mt-2 space-y-1 pl-5 text-[11px] text-muted-foreground">
            <p>
              {t.totalIncome}{" "}
              <span className="font-medium text-foreground">
                <Money value={incomeBase} />
              </span>
              {unpostedIncome > 0 ? (
                <>
                  {" · "}
                  {t.includedScheduledIncome}{" "}
                  <span className="font-medium text-foreground">
                    <Money value={unpostedIncome} />
                  </span>
                </>
              ) : null}
            </p>
            {savingsAmount > 0 ? (
              <p>
                {t.savingsAllocatedNote}{" "}
                <span className="font-medium text-foreground">
                  <Money value={savingsAmount} />
                </span>
              </p>
            ) : null}
            {unavailableCount > 0 ? (
              <p className="text-warning">
                {unavailableCount} {t.unavailableBudgetsNote}
              </p>
            ) : null}
            <p>{t.debtPaymentsBudgetNote}</p>
            <p>{t.modeOwnNote}</p>
          </div>
        </details>
      </div>
    </Card>
  );
}
