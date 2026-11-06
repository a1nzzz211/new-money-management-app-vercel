import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  getMonthIncomeBase,
  getProfile,
  listBudgetsForMonth,
  listCategories,
  listMonthTransactions,
} from "@/lib/data";
import { budgetStatuses } from "@/lib/analytics";
import { bulanIni, bulanValid, namaBulan } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { Money } from "@/components/shared/money";
import { MonthPicker } from "@/components/shared/month-picker";
import { BudgetStats } from "@/components/budgets/budget-stats";
import { BudgetList } from "@/components/budgets/budget-list";
import { BudgetModeToggle } from "@/components/budgets/budget-mode-toggle";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.budgetTitle,
    description: t.budgetDesc,
  };
}

interface AnggaranPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function AnggaranPage({
  searchParams,
}: AnggaranPageProps) {
  const params = await searchParams;
  const month = bulanValid(params.month) ?? bulanIni();
  const { locale, t } = await getServerI18n();

  const supabase = await createClient();

  const [budgets, monthTxs, categories, profile, income] = await Promise.all([
    listBudgetsForMonth(supabase, month),
    listMonthTransactions(supabase, month),
    listCategories(supabase, "expense"),
    getProfile(supabase),
    getMonthIncomeBase(supabase, month),
  ]);

  const globalMode = profile?.budget_mode ?? "flexible";
  const statuses = budgetStatuses(budgets, monthTxs, income.base, globalMode);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" data-tour="anggaran-header">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t.budgetTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.budgetPageDescBefore}{" "}
            <span className="font-semibold text-foreground">
              {namaBulan(month, locale)}
            </span>
            . {t.budgetPageDescAfter} (
            <span className="font-semibold text-foreground">
              <Money value={income.base} />
            </span>
            ).
          </p>
          {income.base > income.actual && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t.includedScheduledIncome}{" "}
              <span className="font-medium text-foreground">
                <Money value={income.base - income.actual} />
              </span>
              .
            </p>
          )}
          {income.base <= 0 && (
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
              {t.noIncomeThisMonth}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {t.debtPaymentsBudgetNote}
          </p>
        </div>
        <MonthPicker />
      </div>

      <div data-tour="anggaran-mode">
        <BudgetModeToggle mode={globalMode} />
      </div>

      <div data-tour="anggaran-stats">
        <BudgetStats statuses={statuses} incomeBase={income.base} locale={locale} />
      </div>

      <div data-tour="anggaran-list">
        <BudgetList
          statuses={statuses}
          categories={categories}
          month={month}
          incomeBase={income.base}
        />
      </div>
    </div>
  );
}
