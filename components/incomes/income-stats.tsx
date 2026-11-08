import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { MonthlyIncome } from "@/lib/types";
import type { AppLocale } from "@/lib/types";
import {
  BanknoteIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  RepeatIcon,
} from "lucide-react";

interface IncomeStatsProps {
  incomes: MonthlyIncome[];
  plannedTotal: number;
  actualThisMonth: number;
  locale: AppLocale;
}

export function IncomeStats({
  incomes,
  plannedTotal,
  actualThisMonth,
  locale,
}: IncomeStatsProps) {
  const t = getDictionary(locale);
  const active = incomes.filter((income) => income.is_active);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.plannedIncome}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-positive/10 text-positive ">
              <BanknoteIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-positive  sm:text-lg">
            <Money value={plannedTotal} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recordedThisMonth}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <CheckCircle2Icon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            <Money value={actualThisMonth} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.activeSchedules}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-info/10 text-info ">
              <RepeatIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {active.length}
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.automatic}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-warning/10 text-warning ">
              <CalendarClockIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {active.filter((income) => income.auto_post).length}
          </p>
          <p className="text-xs text-muted-foreground">
            {t.postedMonthly}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
