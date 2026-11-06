import Link from "next/link";
import { Money } from "@/components/shared/money";
import { debtDueLabel, debtHealth, debtPaidPct, debtRemaining } from "@/lib/analytics";
import { tanggal } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Debt } from "@/lib/types";
import type { AppLocale } from "@/lib/types";

interface ClosestDebtWidgetProps {
  debt: Debt | null;
  locale: AppLocale;
}

export function ClosestDebtWidget({ debt, locale }: ClosestDebtWidgetProps) {
  const t = getDictionary(locale);

  if (!debt) {
    return (
      <div className="flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        <p>{t.noDebts}</p>
        <Link
          href="/hutang"
          className="text-xs font-medium text-primary hover:underline"
        >
          {t.recordDebt} &rarr;
        </Link>
      </div>
    );
  }

  const health = debtHealth(debt);
  const label = debtDueLabel(debt, undefined, locale);

  const tone =
    health === "overdue"
      ? "text-red-600 dark:text-red-400"
      : health === "dueSoon"
        ? "text-amber-600 dark:text-amber-400"
        : "text-muted-foreground";

  const badgeTone =
    health === "overdue"
      ? "bg-red-500/10 text-red-600 dark:text-red-400"
      : health === "dueSoon"
        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
        : "bg-primary/10 text-primary";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {debt.counterparty}
          </p>
          <p className="text-xs text-muted-foreground">
            {t.dueDate} {tanggal(debt.due_date, locale)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeTone}`}
        >
          {health === "overdue" ? t.overdue : health === "dueSoon" ? t.dueSoon : t.upcoming}
        </span>
      </div>

      <div>
        <p className="text-xs text-muted-foreground">{t.remainingDebt}</p>
        <p className="text-lg font-bold tabular-nums text-foreground">
          <Money value={debtRemaining(debt)} />
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-amber-500"
            style={{ width: `${Math.round(debtPaidPct(debt) * 100)}%` }}
          />
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {Math.round(debtPaidPct(debt) * 100)}% {t.paidOf}{" "}
          <Money value={Number(debt.amount)} />
        </p>
      </div>

      <p className={`text-xs font-medium ${tone}`}>{label}</p>

      <Link
        href="/hutang"
        className="self-end text-xs font-medium text-primary hover:underline"
      >
        {t.viewAllDebts} &rarr;
      </Link>
    </div>
  );
}
