"use client";

import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  WalletMinimalIcon,
} from "lucide-react";

interface AnalyticsStatsProps {
  income: number;
  expense: number;
  savings: number;
  debtOut: number;
  net: number;
}

export function AnalyticsStats({
  income,
  expense,
  savings,
  debtOut,
  net,
}: AnalyticsStatsProps) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
      <MetricCard
        label={t.totalIncome}
        value={<Money value={income} />}
        icon={ArrowDownLeftIcon}
        tone="positive"
      />
      <MetricCard
        label={t.totalExpense}
        value={<Money value={expense} />}
        icon={ArrowUpRightIcon}
        tone="negative"
      />
      <MetricCard
        label={t.totalSavingsStat}
        value={<Money value={savings} />}
        icon={PiggyBankIcon}
        tone="info"
      />
      <MetricCard
        className="lg:col-span-2 xl:col-span-1"
        label={t.debtPaymentsStat}
        value={<Money value={debtOut} />}
        icon={HandCoinsIcon}
        tone="warning"
      />
      <MetricCard
        className="col-span-2 lg:col-span-1"
        label={t.netBalance}
        value={<Money value={net} />}
        icon={WalletMinimalIcon}
        tone={net < 0 ? "negative" : "brand"}
      />
    </div>
  );
}
