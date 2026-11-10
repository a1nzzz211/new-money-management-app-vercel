import { MetricCard } from "@/components/shared/metric-card";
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
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard
        label={t.plannedIncome}
        value={<Money value={plannedTotal} />}
        icon={BanknoteIcon}
        tone="positive"
      />
      <MetricCard
        label={t.recordedThisMonth}
        value={<Money value={actualThisMonth} />}
        icon={CheckCircle2Icon}
        tone="neutral"
      />
      <MetricCard
        label={t.activeSchedules}
        value={active.length}
        icon={RepeatIcon}
        tone="info"
      />
      <MetricCard
        label={t.automatic}
        value={active.filter((income) => income.auto_post).length}
        note={t.postedMonthly}
        icon={CalendarClockIcon}
        tone="warning"
      />
    </div>
  );
}
