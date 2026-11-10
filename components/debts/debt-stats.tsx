import { MetricCard } from "@/components/shared/metric-card";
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
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard
        label={t.totalActiveDebt}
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
        label={t.counterparties}
        value={`${totals.counterpartyCount} ${t.people}`}
        note={t.withActiveDebts}
        icon={UsersIcon}
        tone="neutral"
      />
    </div>
  );
}
