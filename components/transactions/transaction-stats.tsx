import { MetricCard } from "@/components/shared/metric-card";
import { Money } from "@/components/shared/money";
import { netCashFlow } from "@/lib/analytics";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { TransactionTotals } from "@/lib/data";
import type { AppLocale } from "@/lib/types";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react";

export function TransactionStats({
  income,
  expense,
  savings,
  savingsIn,
  savingsOut,
  debtIn,
  debtOut,
  filtered = false,
  locale,
}: TransactionTotals & { filtered?: boolean; locale: AppLocale }) {
  const net = netCashFlow({ income, expense, savings, debtIn, debtOut });
  const t = getDictionary(locale);

  return (
    <div className="flex flex-col gap-2">
      {filtered && (
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {t.filteredSummary}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
        <MetricCard
          focal
          className="col-span-2 lg:col-span-1"
          label={t.netCashFlow}
          value={<Money value={net} />}
          icon={WalletIcon}
        />
        <MetricCard
          label={t.typeIncome}
          value={<Money value={income} />}
          icon={ArrowDownLeftIcon}
          tone="positive"
        />
        <MetricCard
          label={t.typeExpense}
          value={<Money value={expense} />}
          icon={ArrowUpRightIcon}
          tone="negative"
        />
        <MetricCard
          className="col-span-2 lg:col-span-1"
          label={t.savingsNet}
          value={<Money value={savings} />}
          note={
            <>
              <Money value={savingsIn} /> {t.depositShort} ·{" "}
              <Money value={savingsOut} /> {t.withdrawShort}
            </>
          }
          icon={PiggyBankIcon}
          tone="info"
        />
        <MetricCard
          className="col-span-2 lg:col-span-2 xl:col-span-1"
          label={t.debtFlow}
          value={<Money value={debtIn - debtOut} />}
          note={
            <>
              <Money value={debtIn} /> {t.debtInShort} ·{" "}
              <Money value={debtOut} /> {t.debtPayShort}
            </>
          }
          icon={HandCoinsIcon}
          tone="warning"
        />
      </div>
    </div>
  );
}
