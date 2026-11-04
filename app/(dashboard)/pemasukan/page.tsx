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
import { IncomeStats } from "@/components/incomes/income-stats";
import { IncomeList } from "@/components/incomes/income-list";

export const metadata: Metadata = {
  title: "Pemasukan",
  description: "Atur pemasukan bulanan yang otomatis tercatat setiap bulan.",
};

export default async function PemasukanPage() {
  const month = bulanIni();
  const supabase = await createClient();

  // Idempotent: the unique (user, recurring_income, occurred_on) index prevents
  // duplicate postings even when the page is rendered repeatedly.
  await ensureMonthlyIncomePosted(supabase, month);

  const [incomes, categories, plannedTotal, totals, postedRecurringIds] =
    await Promise.all([
      listMonthlyIncomes(supabase),
      listCategories(supabase, "income"),
      getPlannedIncomeTotal(supabase, month),
      getTransactionTotals(supabase, { month }),
      getPostedRecurringIncomeIds(supabase, month),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div data-tour="pemasukan-header">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Pemasukan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Atur pemasukan rutin untuk {namaBulan(month)}. Pemasukan otomatis
          ditambahkan satu kali per bulan.
        </p>
      </div>

      <div data-tour="pemasukan-stats">
        <IncomeStats
          incomes={incomes}
          plannedTotal={plannedTotal}
          actualThisMonth={totals.income}
        />
      </div>

      <div data-tour="pemasukan-list">
        <IncomeList
          incomes={incomes}
          categories={categories}
          postedRecurringIds={postedRecurringIds}
        />
      </div>
    </div>
  );
}
