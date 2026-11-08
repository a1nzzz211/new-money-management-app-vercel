import { Card, CardContent } from "@/components/ui/card";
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t.totalBudget}
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                <TargetIcon className="size-3.5" />
              </div>
            </div>
            <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
              <Money value={totalLimit} />
            </p>
            <p
              className={`text-xs ${
                allocationPct !== null && allocationPct > 100
                  ? "font-medium text-negative "
                  : "text-muted-foreground"
              }`}
            >
              {allocationPct === null
                ? t.noIncome
                : `${allocationPct}% ${t.percentOfIncome}`}
            </p>
            {incomeBase > 0 && (
              <p
                className={`text-xs ${
                  allocationRemaining < 0
                    ? "font-medium text-negative "
                    : "text-muted-foreground"
                }`}
              >
                {t.remainingAllocation} <Money value={allocationRemaining} />
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t.totalSpent}
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-warning/10 text-warning ">
                <WalletIcon className="size-3.5" />
              </div>
            </div>
            <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
              <Money value={totalSpent} />
            </p>
          </CardContent>
        </Card>

        <Card className="">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t.remainingBudgetLabel}
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-positive/10 text-positive ">
                <PiggyBankIcon className="size-3.5" />
              </div>
            </div>
            <p
              className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
                remaining < 0
                  ? "text-negative "
                  : "text-positive "
              }`}
            >
              <Money value={remaining} />
            </p>
          </CardContent>
        </Card>

        <Card className="">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t.overLimit}
              </span>
              <div
                className={`flex size-7 items-center justify-center rounded-md ${
                  overCount > 0
                    ? "bg-negative/10 text-negative "
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <AlertTriangleIcon className="size-3.5" />
              </div>
            </div>
            <p
              className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
                overCount > 0
                  ? "text-negative "
                  : "text-foreground"
              }`}
            >
              {overCount} {t.categoryCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {unavailableCount > 0 && (
        <p className="text-xs text-warning ">
          {unavailableCount} {t.unavailableBudgetsNote}
        </p>
      )}
    </div>
  );
}
