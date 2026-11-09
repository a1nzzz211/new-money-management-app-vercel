import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react";
import { Money } from "@/components/shared/money";
import { netCashFlow } from "@/lib/analytics";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { TransactionTotals } from "@/lib/data";
import type { AppLocale } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RailMetric {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  iconTone: string;
  valueTone: string;
  note?: ReactNode;
}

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

  const metrics: RailMetric[] = [
    {
      label: t.typeIncome,
      value: <Money value={income} />,
      icon: ArrowDownLeftIcon,
      iconTone: "bg-positive/10 text-positive",
      valueTone: "text-positive",
    },
    {
      label: t.typeExpense,
      value: <Money value={expense} />,
      icon: ArrowUpRightIcon,
      iconTone: "bg-negative/10 text-negative",
      valueTone: "text-negative",
    },
    {
      label: t.savingsNet,
      value: <Money value={savings} />,
      icon: PiggyBankIcon,
      iconTone: "bg-info/10 text-info",
      valueTone: "text-info",
      note: (
        <>
          <Money value={savingsIn} /> {t.depositShort} ·{" "}
          <Money value={savingsOut} /> {t.withdrawShort}
        </>
      ),
    },
    {
      label: t.debtFlow,
      value: <Money value={debtIn - debtOut} />,
      icon: HandCoinsIcon,
      iconTone: "bg-warning/10 text-warning",
      valueTone: "text-warning",
      note: (
        <>
          <Money value={debtIn} /> {t.debtInShort} ·{" "}
          <Money value={debtOut} /> {t.debtPayShort}
        </>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-2">
      {filtered && (
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {t.filteredSummary}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-[1.05fr_1.95fr]">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground dark:bg-brand-soft dark:text-foreground">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          />
          <span aria-hidden className="pointer-events-none absolute inset-0">
            <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
            <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
            <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
            <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
          </span>

          <div className="relative flex h-full flex-col">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60 dark:text-muted-foreground">
                  {t.netCashFlow}
                </p>
                <div className="mt-2 h-0.5 w-8 rounded-full bg-brand-bright dark:bg-brand" />
              </div>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground/10 dark:bg-brand/15 dark:text-brand">
                <WalletIcon className="size-4" />
              </div>
            </div>

            <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
              <Money value={net} />
            </p>

            <p className="mt-auto pt-5 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-primary-foreground/50 dark:text-muted-foreground">
              {t.netCashFlowFormula}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border bg-card">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div key={metric.label} className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    {metric.label}
                  </span>
                  <div
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-md",
                      metric.iconTone,
                    )}
                  >
                    <Icon className="size-3.5" />
                  </div>
                </div>
                <p
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    metric.valueTone,
                  )}
                >
                  {metric.value}
                </p>
                {metric.note ? (
                  <p className="text-[10px] text-muted-foreground">
                    {metric.note}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
