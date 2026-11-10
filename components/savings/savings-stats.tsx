import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale, SavingsAccountBalance } from "@/lib/types";
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  LandmarkIcon,
  PiggyBankIcon,
} from "lucide-react";

interface SavingsStatsProps {
  accounts: SavingsAccountBalance[];
  monthIn: number;
  monthOut: number;
  locale: AppLocale;
}

export function SavingsStats({
  accounts,
  monthIn,
  monthOut,
  locale,
}: SavingsStatsProps) {
  const t = getDictionary(locale);
  const total = accounts.reduce(
    (sum, account) => sum + Number(account.balance),
    0,
  );

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard
        label={t.totalBalance}
        value={<Money value={total} />}
        icon={PiggyBankIcon}
        tone="info"
      />
      <MetricCard
        label={t.activeAccounts}
        value={accounts.length}
        icon={LandmarkIcon}
        tone="neutral"
      />
      <MetricCard
        label={t.depositsThisMonth}
        value={<Money value={monthIn} />}
        icon={ArrowDownToLineIcon}
        tone="positive"
      />
      <MetricCard
        label={t.withdrawalsThisMonth}
        value={<Money value={monthOut} />}
        icon={ArrowUpFromLineIcon}
        tone="warning"
      />
    </div>
  );
}
