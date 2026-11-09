import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  getTransactionTotals,
  listGoalsWithProgress,
  listSavingsAccounts,
} from "@/lib/data";
import { netCashFlow } from "@/lib/analytics";
import { bulanIni } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { TabNav } from "@/components/shared/tab-nav";
import { GoalStats } from "@/components/goals/goal-stats";
import { GoalList } from "@/components/goals/goal-list";
import { GOAL_STATUSES } from "@/lib/validation";
import type { GoalStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PiggyBankIcon } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.goalsTitle,
    description: t.goalsDesc,
  };
}

const TABS: Array<{
  value: GoalStatus;
  labelKey: "tabActive" | "tabAchieved" | "tabArchived";
}> = [
  { value: "active", labelKey: "tabActive" },
  { value: "achieved", labelKey: "tabAchieved" },
  { value: "archived", labelKey: "tabArchived" },
];

interface GoalsPageProps {
  searchParams: Promise<{ status?: string }>;
}

function resolveStatus(value?: string): GoalStatus {
  return GOAL_STATUSES.includes(value as GoalStatus)
    ? (value as GoalStatus)
    : "active";
}

export default async function GoalsPage({ searchParams }: GoalsPageProps) {
  const params = await searchParams;
  const status = resolveStatus(params.status);
  const { locale, t } = await getServerI18n();

  const supabase = await createClient();

  // Target deposits share the same cash-flow cap as savings deposits.
  await ensureMonthlyIncomePosted(supabase, bulanIni());

  const [goals, savingsAccounts, monthTotals] = await Promise.all([
    listGoalsWithProgress(supabase),
    listSavingsAccounts(supabase),
    getTransactionTotals(supabase, { month: bulanIni() }),
  ]);
  const filteredGoals = goals.filter((goal) => goal.status === status);
  const netAvailable = netCashFlow(monthTotals);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={t.navGoals}
        title={t.goalsTitle}
        description={t.goalsPageDesc}
        tour="goals-header"
        actions={
          <Link
            href="/tabungan"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <PiggyBankIcon className="size-4" />
            {t.viewSavings}
          </Link>
        }
      />

      <div data-tour="goals-stats">
        <GoalStats goals={goals} locale={locale} />
      </div>

      <div data-tour="goals-tabs">
        <TabNav
          label={t.goalsTitle}
          items={TABS.map((tab) => ({
            href:
              tab.value === "active" ? "/goals" : `/goals?status=${tab.value}`,
            label: t[tab.labelKey],
            count: goals.filter((goal) => goal.status === tab.value).length,
            active: status === tab.value,
          }))}
        />
      </div>

      <div data-tour="goals-list">
        <GoalList
          goals={filteredGoals}
          status={status}
          savingsAccounts={savingsAccounts}
          netAvailable={netAvailable}
        />
      </div>
    </div>
  );
}
