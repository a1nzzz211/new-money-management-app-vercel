import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listDebts, listDebtPayments } from "@/lib/data";
import { getDebtTotals } from "@/lib/analytics";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { DebtStats } from "@/components/debts/debt-stats";
import { DebtList, type DebtTab } from "@/components/debts/debt-list";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.debtTitle,
    description: t.debtDesc,
  };
}

const TABS: Array<{ value: DebtTab; labelKey: "debtTabUnpaid" | "debtTabPaid" | "debtTabAll" }> = [
  { value: "unpaid", labelKey: "debtTabUnpaid" },
  { value: "paid", labelKey: "debtTabPaid" },
  { value: "all", labelKey: "debtTabAll" },
];

interface HutangPageProps {
  searchParams: Promise<{ status?: string }>;
}

function resolveStatus(value?: string): DebtTab {
  return value === "paid" || value === "all" ? value : "unpaid";
}

export default async function HutangPage({ searchParams }: HutangPageProps) {
  const params = await searchParams;
  const status = resolveStatus(params.status);
  const { locale, t } = await getServerI18n();

  const supabase = await createClient();
  const [debts, payments] = await Promise.all([
    listDebts(supabase),
    listDebtPayments(supabase),
  ]);
  const totals = getDebtTotals(debts);

  const filteredDebts =
    status === "all" ? debts : debts.filter((debt) => debt.status === status);

  const counts: Record<DebtTab, number> = {
    unpaid: totals.activeCount,
    paid: totals.paidCount,
    all: totals.allCount,
  };

  return (
    <div className="flex flex-col gap-6">
      <div data-tour="hutang-header">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t.debtTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.debtPageDesc}
        </p>
      </div>

      <div data-tour="hutang-stats">
        <DebtStats totals={totals} locale={locale} />
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1" data-tour="hutang-tabs">
        {TABS.map((tab) => {
          const isActive = status === tab.value;

          return (
            <Link
              key={tab.value}
              href={
                tab.value === "unpaid"
                  ? "/hutang"
                  : `/hutang?status=${tab.value}`
              }
              className={cn(
                buttonVariants({
                  variant: isActive ? "secondary" : "ghost",
                  size: "sm",
                }),
                "gap-1.5",
              )}
            >
              {t[tab.labelKey]}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs font-semibold tabular-nums",
                  isActive
                    ? "bg-foreground/10 text-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {counts[tab.value]}
              </span>
            </Link>
          );
        })}
      </div>

      <div data-tour="hutang-list">
        <DebtList debts={filteredDebts} payments={payments} status={status} />
      </div>
    </div>
  );
}
