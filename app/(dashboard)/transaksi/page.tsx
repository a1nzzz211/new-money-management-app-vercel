import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3Icon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  getTransactionTotals,
  listDebts,
  listGoalsWithProgress,
  listSavingsAccounts,
  listTransactions,
  listCategories,
} from "@/lib/data";
import { netCashFlow } from "@/lib/analytics";
import { bulanIni, bulanValid } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { cn } from "@/lib/utils";
import { TransactionStats } from "@/components/transactions/transaction-stats";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { TRANSACTION_FILTER_TYPES } from "@/lib/validation";
import type { TransactionType } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.transactionsTitle,
    description: t.transactionsDesc,
  };
}

const PAGE_SIZE = 20;

interface TransaksiPageProps {
  searchParams: Promise<{
    month?: string;
    type?: string;
    categoryId?: string;
    search?: string;
    page?: string;
  }>;
}

export default async function TransaksiPage({ searchParams }: TransaksiPageProps) {
  const params = await searchParams;
  const { locale, t } = await getServerI18n();

  const validTypes: TransactionType[] = [...TRANSACTION_FILTER_TYPES];
  const typeFilter = validTypes.includes(params.type as TransactionType)
    ? (params.type as TransactionType)
    : undefined;

  const requestedPage = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  // Ignore invalid `month` values instead of passing them to date helpers.
  const filters = {
    month: bulanValid(params.month) ?? undefined,
    type: typeFilter,
    categoryId: params.categoryId || undefined,
    search: params.search || undefined,
  };
  const hasActiveFilters = Boolean(
    filters.month || filters.type || filters.categoryId || filters.search,
  );

  const supabase = await createClient();

  // Make sure this month's auto-posted income is present before totals and
  // cash-flow checks are calculated.
  await ensureMonthlyIncomePosted(supabase, bulanIni());

  // Fetch categories, the visible page, full-range totals, and the current
  // month's cash flow for the savings/goal deposit cap.
  const [
    categories,
    pageResult,
    totals,
    debts,
    savingsAccounts,
    goals,
    monthTotals,
  ] = await Promise.all([
    listCategories(supabase),
    listTransactions(supabase, {
      ...filters,
      page: requestedPage - 1,
      pageSize: PAGE_SIZE,
    }),
    getTransactionTotals(supabase, filters),
    listDebts(supabase),
    listSavingsAccounts(supabase),
    listGoalsWithProgress(supabase),
    getTransactionTotals(supabase, { month: bulanIni() }),
  ]);
  const netAvailable = netCashFlow(monthTotals);

  // If the requested page is past the end (e.g. after deleting rows), land on
  // the last valid page instead of showing a misleading empty state.
  let { rows: transactions, count: totalCount } = pageResult;
  let page = requestedPage;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (transactions.length === 0 && totalCount > 0 && page > totalPages) {
    page = totalPages;
    ({ rows: transactions, count: totalCount } = await listTransactions(
      supabase,
      { ...filters, page: page - 1, pageSize: PAGE_SIZE },
    ));
  }

  // Archived savings accounts stay readable in history but must not accept new
  // transactions, so hide their categories from the recording form.
  const activeSavingsCategoryIds = new Set(
    savingsAccounts.map((account) => account.category_id),
  );
  const formCategories = categories.filter(
    (category) =>
      category.kind !== "savings" || activeSavingsCategoryIds.has(category.id),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={t.navTransactions}
        title={t.transactionsTitle}
        description={t.transactionsDesc}
        tour="transaksi-header"
        actions={
          <Link
            href="/analisis"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <BarChart3Icon className="size-3.5" />
            {t.dashViewReport}
          </Link>
        }
      />

      {/* Summary Stats */}
      <div data-tour="transaksi-stats">
        <TransactionStats {...totals} filtered={hasActiveFilters} locale={locale} />
      </div>

      {/* Filter Bar */}
      <div data-tour="transaksi-filters">
        <TransactionFilters categories={categories} />
      </div>

      {/* Transaction Table and Actions */}
      <TransactionTable
        transactions={transactions}
        categories={categories}
        formCategories={formCategories}
        debts={debts}
        goals={goals}
        savingsAccounts={savingsAccounts}
        netAvailable={netAvailable}
        totalCount={totalCount}
        currentPage={page}
        pageSize={PAGE_SIZE}
      />
    </div>
  );
}

