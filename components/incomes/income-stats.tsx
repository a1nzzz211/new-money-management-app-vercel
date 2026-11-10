import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { hariIni } from "@/lib/format";
import type { AppLocale, MonthlyIncome } from "@/lib/types";
interface IncomeStatsProps {
  incomes: MonthlyIncome[];
  plannedTotal: number;
  actualThisMonth: number;
  postedRecurringIds: string[];
  locale: AppLocale;
}

/**
 * One strip instead of four cards: how much has landed, how much was planned,
 * and what is still coming. The list below answers the rest.
 */
export function IncomeStats({
  incomes,
  plannedTotal,
  actualThisMonth,
  postedRecurringIds,
  locale,
}: IncomeStatsProps) {
  const t = getDictionary(locale);
  const todayDay = Number(hariIni().slice(8, 10));
  const progress =
    plannedTotal > 0
      ? Math.min(Math.round((actualThisMonth / plannedTotal) * 100), 100)
      : 0;

  const next = incomes
    .filter(
      (income) =>
        income.is_active &&
        income.day_of_month >= todayDay &&
        !postedRecurringIds.includes(income.id),
    )
    .sort((a, b) => a.day_of_month - b.day_of_month)[0];

  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {t.recordedThisMonth}
          </span>
          <span className="text-sm font-semibold tabular-nums text-positive">
            <Money value={actualThisMonth} />
          </span>
          <span aria-hidden className="text-muted-foreground">
            /
          </span>
          <span className="text-sm font-medium tabular-nums text-muted-foreground">
            <Money value={plannedTotal} />
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {t.progressLabel}
          </span>
          <span className="text-sm font-semibold tabular-nums text-foreground">
            {progress}%
          </span>
        </div>

        {next ? (
          <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em]">
              {t.nextIncome}
            </span>
            <span className="font-medium text-foreground">{next.name}</span>
            <span>
              · {t.dayLabel} {next.day_of_month}
            </span>
          </div>
        ) : null}
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-positive transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
