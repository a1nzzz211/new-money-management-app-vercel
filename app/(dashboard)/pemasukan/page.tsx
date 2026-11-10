import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  getPostedRecurringIncomeIds,
  getPlannedIncomeTotal,
  getTransactionTotals,
  listCategories,
  listMonthlyIncomes,
} from "@/lib/data";
import { bulanIni, namaBulan } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { IncomeStats } from "@/components/incomes/income-stats";
import { IncomeList } from "@/components/incomes/income-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.incomeTitle,
    description: t.incomeDesc,
  };
}

export default async function PemasukanPage() {
  const month = bulanIni();
  const { locale, t } = await getDashboardI18n();
  const supabase = await createClient();

  // Idempotent: the unique (user, recurring_income, occurred_on) index prevents
  // duplicate postings even when the page is rendered repeatedly.
  await ensureMonthlyIncomePosted(supabase, month);

  const [incomes, bills, categories, plannedTotal, totals, postedRecurringIds] =
    await Promise.all([
      listMonthlyIncomes(supabase, { kind: "income" }),
      listMonthlyIncomes(supabase, { kind: "expense" }),
      listCategories(supabase),
      getPlannedIncomeTotal(supabase, month),
      getTransactionTotals(supabase, { month }),
      getPostedRecurringIncomeIds(supabase, month),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.incomeTitle}
        description={`${t.incomePageDescBefore} ${namaBulan(month, locale)}.`}
        tour="pemasukan-header"
      />

      <div data-tour="pemasukan-stats">
        <IncomeStats
          incomes={incomes}
          plannedTotal={plannedTotal}
          actualThisMonth={totals.income}
          postedRecurringIds={postedRecurringIds}
          locale={locale}
        />
      </div>

      <div data-tour="pemasukan-list">
        <IncomeList
          incomes={incomes}
          categories={categories}
          postedRecurringIds={postedRecurringIds}
        />
      </div>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {t.billsTitle}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t.billsDesc}
          </p>
        </div>
        <IncomeList
          incomes={bills}
          categories={categories}
          postedRecurringIds={postedRecurringIds}
          kind="expense"
        />
      </section>
    </div>
  );
}
