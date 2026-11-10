import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listDebts, listDebtPayments } from "@/lib/data";
import { getDebtTotals } from "@/lib/analytics";
import { getDashboardI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { TabNav } from "@/components/shared/tab-nav";
import { DebtStats } from "@/components/debts/debt-stats";
import { DebtList, type DebtTab } from "@/components/debts/debt-list";
import { cn } from "@/lib/utils";
import type { DebtDirection } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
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
  searchParams: Promise<{ status?: string; arah?: string }>;
}

function resolveStatus(value?: string): DebtTab {
  return value === "paid" || value === "all" ? value : "unpaid";
}

function resolveDirection(value?: string): DebtDirection {
  return value === "piutang" || value === "receivable"
    ? "receivable"
    : "payable";
}

export default async function HutangPage({ searchParams }: HutangPageProps) {
  const params = await searchParams;
  const status = resolveStatus(params.status);
  const direction = resolveDirection(params.arah);
  const { locale, t } = await getDashboardI18n();

  const supabase = await createClient();
  const [debts, payments] = await Promise.all([
    listDebts(supabase, { direction }),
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
      <PageHeader
        title={t.debtTitle}
        description={
          direction === "receivable"
            ? t.debtPageDescReceivable
            : t.debtPageDesc
        }
        tour="hutang-header"
        actions={
          <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
            <Link
              href="/hutang"
              className={cn(
                "rounded-md px-2.5 py-1.5 transition-colors",
                direction === "payable"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.debtPayable}
            </Link>
            <Link
              href="/hutang?arah=piutang"
              className={cn(
                "rounded-md px-2.5 py-1.5 transition-colors",
                direction === "receivable"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.debtReceivable}
            </Link>
          </div>
        }
      />

      <div data-tour="hutang-stats">
        <DebtStats totals={totals} locale={locale} direction={direction} />
      </div>

      <div data-tour="hutang-tabs">
        <TabNav
          label={t.debtTitle}
          items={TABS.map((tab) => ({
            href:
              tab.value === "unpaid"
                ? "/hutang"
                : `/hutang?status=${tab.value}`,
            label: t[tab.labelKey],
            count: counts[tab.value],
            active: status === tab.value,
          }))}
        />
      </div>

      <div data-tour="hutang-list">
        <DebtList
          debts={filteredDebts}
          payments={payments}
          status={status}
          direction={direction}
        />
      </div>
    </div>
  );
}
