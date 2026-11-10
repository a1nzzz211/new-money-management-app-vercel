import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { debtHealth, debtRemaining } from "@/lib/analytics";
import type { AppLocale, Debt } from "@/lib/types";
import {
  ArrowDownLeftIcon,
  CalendarClockIcon,
  HandCoinsIcon,
  ScaleIcon,
} from "lucide-react";

interface DebtStatsProps {
  debts: Debt[];
  locale: AppLocale;
}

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
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard
        label={t.totalPayable}
        value={<Money value={payable} />}
        note={`${active.filter((debt) => debt.direction === "payable").length} ${t.unpaidCount}`}
        icon={HandCoinsIcon}
        tone="negative"
      />
      <MetricCard
        label={t.totalReceivableLabel}
        value={<Money value={receivable} />}
        note={`${active.filter((debt) => debt.direction === "receivable").length} ${t.receivableCount}`}
        icon={ArrowDownLeftIcon}
        tone="info"
      />
      <MetricCard
        label={t.netPosition}
        value={<Money value={net} />}
        note={t.netPositionNote}
        icon={ScaleIcon}
        tone={net >= 0 ? "positive" : "negative"}
      />
      <MetricCard
        label={t.sevenDays}
        value={`${dueSoon} ${t.dueSoonCount}`}
        note={overdue > 0 ? `${overdue} ${t.overdueCount} · ${t.pastDue}` : t.paySoon}
        icon={CalendarClockIcon}
        tone={overdue > 0 ? "negative" : "warning"}
      />
    </div>
  );
}
