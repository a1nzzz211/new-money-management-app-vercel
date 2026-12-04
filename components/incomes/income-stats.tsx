import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dueDayOfMonth, nextIncomeSchedule, scheduleRunway } from "@/lib/income-schedule";
import type { AppLocale, MonthlyIncome } from "@/lib/types";
interface IncomeStatsProps {
  incomes: MonthlyIncome[];
  actualThisMonth: number;
  postedRecurringIds: string[];
  month: string;
  today: string;
  locale: AppLocale;
}

/**
 * One strip instead of four cards: how much of the plan has posted, what is
 * still coming, and the total recorded this month. The list below answers the
 * rest.
 */
export function IncomeStats({
  incomes,
  actualThisMonth,
  postedRecurringIds,
  month,
  today,
  locale,
}: IncomeStatsProps) {
  const t = getDictionary(locale);
  const runway = scheduleRunway(incomes, {
    month,
    postedIds: postedRecurringIds,
  });
  const next = nextIncomeSchedule(incomes, {
    month,
    today,
    postedIds: postedRecurringIds,
  });
  const hasPlan = runway.planned > 0;

  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        {hasPlan ? (
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.fromSchedules}
            </span>
            <span className="text-sm font-semibold tabular-nums text-positive">
              <Money value={runway.posted} />
            </span>
            <span aria-hidden className="text-muted-foreground">
              /
            </span>
            <span className="text-sm font-medium tabular-nums text-muted-foreground">
              <Money value={runway.planned} />
            </span>
          </div>
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.recordedThisMonth}
            </span>
            <span className="text-sm font-semibold tabular-nums text-positive">
              <Money value={actualThisMonth} />
            </span>
          </div>
        )}

        {hasPlan ? (
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.progressLabel}
            </span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {runway.progress}%
            </span>
          </div>
        ) : null}

        {hasPlan && next ? (
          <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em]">
              {t.nextIncome}
            </span>
            <span className="font-medium text-foreground">{next.name}</span>
            <span>
              · {t.dayLabel} {dueDayOfMonth(next.day_of_month, month)}
            </span>
          </div>
        ) : null}
      </div>

      {hasPlan ? (
        <>
          {Math.abs(actualThisMonth - runway.posted) > 0.005 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {t.totalRecorded}: <Money value={actualThisMonth} />
            </p>
          ) : null}
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-positive transition-all"
              style={{ width: `${runway.progress}%` }}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
