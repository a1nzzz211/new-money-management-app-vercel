import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import type { BudgetStatus } from "@/lib/analytics";
import {
  AlertTriangleIcon,
  PiggyBankIcon,
  TargetIcon,
  WalletIcon,
} from "lucide-react";

interface BudgetStatsProps {
  statuses: BudgetStatus[];
  incomeBase: number;
}

export function BudgetStats({ statuses, incomeBase }: BudgetStatsProps) {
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
        <Card className="shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Total Anggaran
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                <TargetIcon className="size-3.5" />
              </div>
            </div>
            <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
              <Money value={totalLimit} />
            </p>
            <p
              className={`text-[11px] ${
                allocationPct !== null && allocationPct > 100
                  ? "font-medium text-red-600 dark:text-red-400"
                  : "text-muted-foreground"
              }`}
            >
              {allocationPct === null
                ? "Belum ada pemasukan"
                : `${allocationPct}% dari pemasukan`}
            </p>
            {incomeBase > 0 && (
              <p
                className={`text-[11px] ${
                  allocationRemaining < 0
                    ? "font-medium text-red-600 dark:text-red-400"
                    : "text-muted-foreground"
                }`}
              >
                Sisa alokasi <Money value={allocationRemaining} />
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Total Terpakai
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <WalletIcon className="size-3.5" />
              </div>
            </div>
            <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
              <Money value={totalSpent} />
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Sisa Anggaran
              </span>
              <div className="flex size-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <PiggyBankIcon className="size-3.5" />
              </div>
            </div>
            <p
              className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
                remaining < 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              <Money value={remaining} />
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Melebihi Batas
              </span>
              <div
                className={`flex size-7 items-center justify-center rounded-md ${
                  overCount > 0
                    ? "bg-red-500/10 text-red-600 dark:text-red-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <AlertTriangleIcon className="size-3.5" />
              </div>
            </div>
            <p
              className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
                overCount > 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-foreground"
              }`}
            >
              {overCount} kategori
            </p>
          </CardContent>
        </Card>
      </div>

      {unavailableCount > 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          {unavailableCount} anggaran persentase belum dapat dihitung karena
          pemasukan bulan ini belum ada.
        </p>
      )}
    </div>
  );
}
