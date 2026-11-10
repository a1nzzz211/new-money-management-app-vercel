import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { listDebts, listDebtPayments } from "@/lib/data";
import { getDashboardI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { TabNav } from "@/components/shared/tab-nav";
import { DebtStats } from "@/components/debts/debt-stats";
import { DebtList, type DebtTab } from "@/components/debts/debt-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.debtTitle,
    description: t.debtDesc,
  };
}

const TABS: Array<{
  value: DebtTab;
  labelKey: "debtTabUnpaid" | "debtTabPaid" | "debtTabAll";
}> = [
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
  const { locale, t } = await getDashboardI18n();

  const supabase = await createClient();
  const [debts, payments] = await Promise.all([
    listDebts(supabase),
    listDebtPayments(supabase),
  ]);

  const filteredDebts =
    status === "all" ? debts : debts.filter((debt) => debt.status === status);

  const counts: Record<DebtTab, number> = {
    unpaid: debts.filter((debt) => debt.status === "unpaid").length,
    paid: debts.filter((debt) => debt.status === "paid").length,
    all: debts.length,
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.debtTitle}
        description={t.debtPageDesc}
        tour="hutang-header"
      />

      <div data-tour="hutang-stats">
        <DebtStats debts={debts} locale={locale} />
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
