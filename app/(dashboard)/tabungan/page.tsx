import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  getTransactionTotals,
  listSavingsAccounts,
} from "@/lib/data";
import { netCashFlow } from "@/lib/analytics";
import { bulanIni } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { Money } from "@/components/shared/money";
import { SavingsStats } from "@/components/savings/savings-stats";
import { SavingsList } from "@/components/savings/savings-list";
import { cn } from "@/lib/utils";
import { TargetIcon } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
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
  const { locale, t } = await getServerI18n();

  const supabase = await createClient();

  // Deposits are capped by this month's cash flow, so post recurring income
  // before calculating the available amount.
  await ensureMonthlyIncomePosted(supabase, bulanIni());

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" data-tour="tabungan-header">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t.savingsTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.savingsPageDesc}{" "}
            <span className="font-semibold text-foreground">
              <Money value={Math.max(netAvailable, 0)} />
            </span>{" "}
            {t.netCashFlowNote}
          </p>
        </div>
        <Link
          href="/goals"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
        >
          <TargetIcon className="size-4" />
          {t.viewGoals}
        </Link>
      </div>

      <div data-tour="tabungan-stats">
        <SavingsStats
          accounts={activeAccounts}
          monthIn={totals.savingsIn}
          monthOut={totals.savingsOut}
          locale={locale}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1" data-tour="tabungan-tabs">
        <Link
          href="/tabungan"
          className={cn(
            buttonVariants({
              variant: archivedView ? "ghost" : "secondary",
              size: "sm",
            }),
            "gap-1.5",
          )}
        >
          {t.tabActive}
          <span className="rounded-full bg-foreground/10 px-1.5 text-[10px] font-semibold tabular-nums">
            {activeAccounts.length}
          </span>
        </Link>
        <Link
          href="/tabungan?arsip=1"
          className={cn(
            buttonVariants({
              variant: archivedView ? "secondary" : "ghost",
              size: "sm",
            }),
            "gap-1.5",
          )}
        >
          {t.tabArchived}
          <span className="rounded-full bg-muted px-1.5 text-[10px] font-semibold tabular-nums">
            {archivedAccounts.length}
          </span>
        </Link>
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
