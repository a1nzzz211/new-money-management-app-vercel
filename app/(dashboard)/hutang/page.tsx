import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { listDebts, listDebtPayments } from "@/lib/data";
import { getDebtTotals } from "@/lib/analytics";
import { getServerI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { TabNav } from "@/components/shared/tab-nav";
import { DebtStats } from "@/components/debts/debt-stats";
import { DebtList, type DebtTab } from "@/components/debts/debt-list";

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
      <PageHeader
        eyebrow={t.navDebts}
        title={t.debtTitle}
        description={t.debtPageDesc}
        tour="hutang-header"
      />

      <div data-tour="hutang-stats">
        <DebtStats totals={totals} locale={locale} />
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
        <DebtList debts={filteredDebts} payments={payments} status={status} />
      </div>
    </div>
  );
}
