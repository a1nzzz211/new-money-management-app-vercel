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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" data-tour="goals-header">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.goalsTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.goalsPageDesc}
          </p>
        </div>
        <Link
          href="/tabungan"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
        >
          <PiggyBankIcon className="size-4" />
          {t.viewSavings}
        </Link>
      </div>

      <div data-tour="goals-stats">
        <GoalStats goals={goals} locale={locale} />
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1" data-tour="goals-tabs">
        {TABS.map((tab) => {
          const count = goals.filter((goal) => goal.status === tab.value).length;
          const isActive = status === tab.value;

          return (
            <Link
              key={tab.value}
              href={
                tab.value === "active" ? "/goals" : `/goals?status=${tab.value}`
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
                {count}
              </span>
            </Link>
          );
        })}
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
