import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  getTransactionTotals,
  listSavingsAccounts,
} from "@/lib/data";
import { settleAutoSavings } from "@/lib/auto-savings";
import { isFeatureEnabled } from "@/lib/features";
import { netCashFlow } from "@/lib/analytics";
import { bulanIni } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { Money } from "@/components/shared/money";
import { PageHeader } from "@/components/shared/page-header";
import { TabNav } from "@/components/shared/tab-nav";
import { SavingsStats } from "@/components/savings/savings-stats";
import { SavingsList } from "@/components/savings/savings-list";
import { cn } from "@/lib/utils";
import { TargetIcon } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.savingsTitle,
    description: t.savingsDesc,
  };
}

interface TabunganPageProps {
  searchParams: Promise<{ arsip?: string }>;
}

export default async function TabunganPage({
  searchParams,
}: TabunganPageProps) {
  const params = await searchParams;
  const archivedView = params.arsip === "1";
  const { locale, t, profile } = await getDashboardI18n();

  const supabase = await createClient();

  // Deposits are capped by this month's cash flow, so post recurring income
  // and settle the automatic rules before calculating the available amount.
  await ensureMonthlyIncomePosted(supabase, bulanIni());
  const labOn = isFeatureEnabled(profile, "auto_savings");
  if (labOn) {
    await settleAutoSavings(supabase, bulanIni(), profile);
  }

  const [accounts, totals] = await Promise.all([
    listSavingsAccounts(supabase, { includeArchived: true }),
    getTransactionTotals(supabase, { month: bulanIni() }),
  ]);

  const activeAccounts = accounts.filter((account) => !account.is_archived);
  const archivedAccounts = accounts.filter((account) => account.is_archived);
  const visibleAccounts = archivedView ? archivedAccounts : activeAccounts;
  const netAvailable = netCashFlow(totals);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.savingsTitle}
        tour="tabungan-header"
        description={t.savingsPageDesc}
        actions={
          <Link
            href="/goals"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <TargetIcon className="size-4" />
            {t.viewGoals}
          </Link>
        }
      />

      <p className="text-xs text-muted-foreground">
        {t.depositLimitThisMonth}{" "}
        <span className="font-semibold text-foreground">
          <Money value={Math.max(netAvailable, 0)} />
        </span>{" "}
        {t.netCashFlowNote}
      </p>

      {labOn ? (
        <p className="text-xs text-muted-foreground">
          <Link
            href="/anggaran"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t.savingsAllocationLink}
          </Link>
        </p>
      ) : null}

      <div data-tour="tabungan-stats">
        <SavingsStats
          accounts={activeAccounts}
          monthIn={totals.savingsIn}
          monthOut={totals.savingsOut}
          locale={locale}
        />
      </div>

      <div data-tour="tabungan-tabs">
        <TabNav
          label={t.savingsTitle}
          items={[
            {
              href: "/tabungan",
              label: t.tabActive,
              count: activeAccounts.length,
              active: !archivedView,
            },
            {
              href: "/tabungan?arsip=1",
              label: t.tabArchived,
              count: archivedAccounts.length,
              active: archivedView,
            },
          ]}
        />
      </div>

      <div data-tour="tabungan-list">
        <SavingsList
          accounts={visibleAccounts}
          archivedView={archivedView}
          netAvailable={netAvailable}
        />
      </div>
    </div>
  );
}
