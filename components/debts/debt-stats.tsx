import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { DebtTotals } from "@/lib/analytics";
import type { AppLocale, DebtDirection } from "@/lib/types";
import {
  AlertTriangleIcon,
  CalendarClockIcon,
  HandCoinsIcon,
  UsersIcon,
} from "lucide-react";

interface DebtStatsProps {
  totals: DebtTotals;
  locale: AppLocale;
  direction: DebtDirection;
}

export function DebtStats({ totals, locale, direction }: DebtStatsProps) {
  const t = getDictionary(locale);
  const receivable = direction === "receivable";
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard
        label={receivable ? t.totalActiveReceivable : t.totalActiveDebt}
        value={<Money value={totals.activeAmount} />}
        note={`${totals.activeCount} ${t.unpaidCount}`}
        icon={HandCoinsIcon}
        tone="neutral"
      />
      <MetricCard
        label={t.sevenDays}
        value={`${totals.dueSoonCount} ${t.dueSoonCount}`}
        note={t.paySoon}
        icon={CalendarClockIcon}
        tone="warning"
      />
      <MetricCard
        label={t.overdueStats}
        value={`${totals.overdueCount} ${t.overdueCount}`}
        note={t.pastDue}
        icon={AlertTriangleIcon}
        tone={totals.overdueCount > 0 ? "negative" : "neutral"}
      />
      <MetricCard
        label={receivable ? t.counterpartiesReceivable : t.counterparties}
        value={`${totals.counterpartyCount} ${t.people}`}
        note={t.withActiveDebts}
        icon={UsersIcon}
        tone="neutral"
      />
    </div>
  );
}
