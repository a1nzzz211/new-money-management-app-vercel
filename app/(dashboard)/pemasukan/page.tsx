import type { Metadata } from "next";
import { AlertTriangleIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePostedDetailed,
  getPostedRecurringIncomeIds,
  getTransactionTotals,
  listCategories,
  listMonthlyIncomes,
} from "@/lib/data";
import { hariIni, namaBulan } from "@/lib/format";
import { dueSchedules } from "@/lib/income-schedule";
import { getDashboardI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { IncomeStats } from "@/components/incomes/income-stats";
import { IncomeList } from "@/components/incomes/income-list";
import { PostDueButton } from "@/components/incomes/post-due-button";
import { AutoPostCacheInvalidator } from "@/components/transactions/auto-post-cache";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.incomeTitle,
    description: t.incomeDesc,
  };
}

export default async function PemasukanPage() {
  const today = hariIni();
  const month = today.slice(0, 7);
  const { locale, t } = await getDashboardI18n();
  const supabase = await createClient();

  // Idempotent: the RPC's month guard and the unique index prevent duplicate
  // postings even when the page is rendered repeatedly.
  const postResult = await ensureMonthlyIncomePostedDetailed(
    supabase,
    month,
    today,
  );

  const [incomes, bills, categories, totals, postedRecurringIds] =
    await Promise.all([
      listMonthlyIncomes(supabase, { kind: "income" }),
      listMonthlyIncomes(supabase, { kind: "expense" }),
      listCategories(supabase),
      getTransactionTotals(supabase, { month }),
      getPostedRecurringIncomeIds(supabase, month),
    ]);

  // Same filter the posting RPC runs with p_include_manual: true, so the
  // confirmation lists every row the action can record.
  const due = dueSchedules([...incomes, ...bills], {
    month,
    today,
    postedIds: postedRecurringIds,
  }).map((schedule) => ({
    name: schedule.name,
    amount: schedule.amount,
    kind: schedule.kind,
  }));

  return (
    <div className="flex flex-col gap-6">
      <AutoPostCacheInvalidator posted={postResult.created > 0} />
      {postResult.error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-negative/30 bg-negative/5 p-3"
        >
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-negative" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">
              {t.errorLoadTitle}
            </p>
            <p className="text-xs text-muted-foreground">{t.errorLoadDesc}</p>
          </div>
        </div>
      ) : null}
      <PageHeader
        title={t.incomeTitle}
        description={`${t.incomePageDescBefore} ${namaBulan(month, locale)}.`}
        tour="pemasukan-header"
        actions={
          incomes.length + bills.length > 0 ? (
            <PostDueButton due={due} month={month} today={today} />
          ) : undefined
        }
      />

      <div data-tour="pemasukan-stats">
        <IncomeStats
          incomes={incomes}
          actualThisMonth={totals.income}
          postedRecurringIds={postedRecurringIds}
          month={month}
          today={today}
          locale={locale}
        />
      </div>

      <div data-tour="pemasukan-list">
        <IncomeList
          incomes={incomes}
          categories={categories}
          postedRecurringIds={postedRecurringIds}
          month={month}
          today={today}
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
          month={month}
          today={today}
          kind="expense"
        />
      </section>
    </div>
  );
}
