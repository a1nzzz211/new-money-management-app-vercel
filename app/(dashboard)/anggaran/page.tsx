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
import { PageHeader } from "@/components/shared/page-header";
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
      <PageHeader
        eyebrow={t.navBudgets}
        title={t.budgetTitle}
        tour="anggaran-header"
        actions={<MonthPicker />}
        description={
          <>
            {t.budgetPageDescBefore}{" "}
            <span className="font-semibold text-foreground">
              {namaBulan(month, locale)}
            </span>
            . {t.budgetPageDescAfter} (
            <span className="font-semibold text-foreground">
              <Money value={income.base} />
            </span>
            ).
            {income.base > income.actual && (
              <span className="mt-1 block text-xs">
                {t.includedScheduledIncome}{" "}
                <span className="font-medium text-foreground">
                  <Money value={income.base - income.actual} />
                </span>
                .
              </span>
            )}
            {income.base <= 0 && (
              <span className="mt-1 block text-xs text-warning">
                {t.noIncomeThisMonth}
              </span>
            )}
            <span className="mt-1 block text-xs">
              {t.debtPaymentsBudgetNote}
            </span>
          </>
        }
      />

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
