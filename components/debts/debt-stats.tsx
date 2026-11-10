import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { debtHealth, debtRemaining } from "@/lib/analytics";
import type { AppLocale, Debt } from "@/lib/types";

interface DebtStatsProps {
  debts: Debt[];
  locale: AppLocale;
}

/**
 * One strip instead of a four-card rail: the three numbers that matter sit on
 * a single line so the tables below get the screen.
 */
export function DebtStats({ debts, locale }: DebtStatsProps) {
  const t = getDictionary(locale);
  const active = debts.filter((debt) => debt.status === "unpaid");

  const totalFor = (direction: Debt["direction"]) =>
    active
      .filter((debt) => debt.direction === direction)
      .reduce((sum, debt) => sum + debtRemaining(debt), 0);

  const payable = totalFor("payable");
  const receivable = totalFor("receivable");
  const net = receivable - payable;
  const dueSoon = active.filter((debt) => debtHealth(debt) === "dueSoon").length;
  const overdue = active.filter((debt) => debtHealth(debt) === "overdue").length;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3">
      <div className="flex items-baseline gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {t.totalPayable}
        </span>
        <span className="text-sm font-semibold tabular-nums text-negative">
          <Money value={payable} />
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {t.totalReceivableLabel}
        </span>
        <span className="text-sm font-semibold tabular-nums text-info">
          <Money value={receivable} />
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {t.netPosition}
        </span>
        <span
          className={`text-sm font-semibold tabular-nums ${
            net >= 0 ? "text-foreground" : "text-negative"
          }`}
        >
          <Money value={net} />
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2 text-xs">
        <span className="text-muted-foreground">{t.sevenDays}</span>
        <span
          className={`font-semibold tabular-nums ${
            overdue > 0 ? "text-negative" : "text-foreground"
          }`}
        >
          {dueSoon}
        </span>
        {overdue > 0 ? (
          <span className="text-negative">
            · {overdue} {t.overdue}
          </span>
        ) : null}
      </div>
    </div>
  );
}
