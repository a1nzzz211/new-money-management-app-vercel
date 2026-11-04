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
import { Money } from "@/components/shared/money";
import { MonthPicker } from "@/components/shared/month-picker";
import { BudgetStats } from "@/components/budgets/budget-stats";
import { BudgetList } from "@/components/budgets/budget-list";
import { BudgetModeToggle } from "@/components/budgets/budget-mode-toggle";

export const metadata: Metadata = {
  title: "Anggaran",
  description: "Atur batas pengeluaran bulanan per kategori.",
};

interface AnggaranPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function AnggaranPage({
  searchParams,
}: AnggaranPageProps) {
  const params = await searchParams;
  const month = bulanValid(params.month) ?? bulanIni();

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
            Anggaran
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola batas pengeluaran Anda untuk bulan{" "}
            <span className="font-semibold text-foreground">
              {namaBulan(month)}
            </span>
            . Total anggaran tidak dapat melebihi dasar pemasukan bulan ini (
            <span className="font-semibold text-foreground">
              <Money value={income.base} />
            </span>
            ).
          </p>
          {income.base > income.actual && (
            <p className="mt-1 text-xs text-muted-foreground">
              Termasuk{" "}
              <span className="font-medium text-foreground">
                <Money value={income.base - income.actual} />
              </span>{" "}
              pemasukan terjadwal yang belum tercatat.
            </p>
          )}
          {income.base <= 0 && (
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
              Belum ada pemasukan bulan ini. Catat pemasukan sebelum menambahkan
              anggaran baru.
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Pembayaran hutang/tagihan dihitung dalam pemakaian anggaran kategori
            Hutang/Tagihan.
          </p>
        </div>
        <MonthPicker />
      </div>

      <div data-tour="anggaran-mode">
        <BudgetModeToggle mode={globalMode} />
      </div>

      <div data-tour="anggaran-stats">
        <BudgetStats statuses={statuses} incomeBase={income.base} />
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
