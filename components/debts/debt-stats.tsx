import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { DebtTotals } from "@/lib/analytics";
import type { AppLocale } from "@/lib/types";
import {
  AlertTriangleIcon,
  CalendarClockIcon,
  HandCoinsIcon,
  UsersIcon,
} from "lucide-react";

interface DebtStatsProps {
  totals: DebtTotals;
  locale: AppLocale;
}

export function DebtStats({ totals, locale }: DebtStatsProps) {
  const t = getDictionary(locale);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.totalActiveDebt}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <HandCoinsIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            <Money value={totals.activeAmount} />
          </p>
          <p className="text-[11px] text-muted-foreground">
            {totals.activeCount} {t.unpaidCount}
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.sevenDays}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <CalendarClockIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {totals.dueSoonCount} {t.dueSoonCount}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t.paySoon}
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.overdueStats}
            </span>
            <div
              className={`flex size-7 items-center justify-center rounded-md ${
                totals.overdueCount > 0
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <AlertTriangleIcon className="size-3.5" />
            </div>
          </div>
          <p
            className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
              totals.overdueCount > 0
                ? "text-red-600 dark:text-red-400"
                : "text-foreground"
            }`}
          >
            {totals.overdueCount} {t.overdueCount}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t.pastDue}
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.counterparties}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <UsersIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {totals.counterpartyCount} {t.people}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t.withActiveDebts}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
