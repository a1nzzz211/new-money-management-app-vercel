import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { BudgetStatus } from "@/lib/analytics";
import type { AppLocale } from "@/lib/types";
import {
  AlertTriangleIcon,
  PiggyBankIcon,
  TargetIcon,
  WalletIcon,
} from "lucide-react";

interface BudgetStatsProps {
  statuses: BudgetStatus[];
  incomeBase: number;
  locale: AppLocale;
}

export function BudgetStats({
  statuses,
  incomeBase,
  locale,
}: BudgetStatsProps) {
  const t = getDictionary(locale);
  const availableStatuses = statuses.filter((item) => item.limitAvailable);
  const totalLimit = availableStatuses.reduce(
    (sum, item) => sum + item.limit,
    0,
  );
  const totalSpent = availableStatuses.reduce(
    (sum, item) => sum + item.spent,
    0,
  );
  const remaining = totalLimit - totalSpent;
  const overCount = availableStatuses.filter(
    (item) => item.status === "over",
  ).length;
  const unavailableCount = statuses.length - availableStatuses.length;
  const allocationPct =
    incomeBase > 0 ? Math.round((totalLimit / incomeBase) * 100) : null;
  const allocationRemaining = incomeBase - totalLimit;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label={t.totalBudget}
          value={<Money value={totalLimit} />}
          note={
            <>
              <span
                className={
                  allocationPct !== null && allocationPct > 100
                    ? "font-medium text-negative"
                    : undefined
                }
              >
                {allocationPct === null
                  ? t.noIncome
                  : `${allocationPct}% ${t.percentOfIncome}`}
              </span>
              {incomeBase > 0 ? (
                <span className="mt-0.5 block">
                  {t.remainingAllocation}{" "}
                  <span
                    className={
                      allocationRemaining < 0
                        ? "font-medium text-negative"
                        : "text-foreground"
                    }
                  >
                    <Money value={allocationRemaining} />
                  </span>
                </span>
              ) : null}
            </>
          }
          icon={TargetIcon}
          tone="neutral"
        />
        <MetricCard
          label={t.totalSpent}
          value={<Money value={totalSpent} />}
          icon={WalletIcon}
          tone="warning"
        />
        <MetricCard
          label={t.remainingBudgetLabel}
          value={<Money value={remaining} />}
          icon={PiggyBankIcon}
          tone={remaining < 0 ? "negative" : "positive"}
        />
        <MetricCard
          label={t.overLimit}
          value={`${overCount} ${t.categoryCount}`}
          icon={AlertTriangleIcon}
          tone={overCount > 0 ? "negative" : "neutral"}
        />
      </div>

      {unavailableCount > 0 && (
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-warning">
          {unavailableCount} {t.unavailableBudgetsNote}
        </p>
      )}
    </div>
  );
}
