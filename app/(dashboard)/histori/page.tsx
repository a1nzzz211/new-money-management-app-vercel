import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ensureMonthlyIncomePosted, listTransactions } from "@/lib/data";
import { bulanIni, tanggalValid } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { DateRangeFilter } from "@/components/history/date-range-filter";
import { ExportCsvButton } from "@/components/history/export-csv-button";
import { ExportXlsxButton } from "@/components/history/export-xlsx-button";
import { HistoryTable } from "@/components/history/history-table";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.historyTitle,
    description: t.historyDesc,
  };
}

const PAGE_SIZE = 25;

interface HistoriPageProps {
  searchParams: Promise<{
    from?: string;
    to?: string;
    page?: string;
    sort?: string;
    dir?: string;
  }>;
}

export default async function HistoriPage({ searchParams }: HistoriPageProps) {
  const params = await searchParams;
  const { locale, t } = await getServerI18n();

  let from = tanggalValid(params.from) ?? undefined;
  let to = tanggalValid(params.to) ?? undefined;

  if (from && to && from > to) {
    [from, to] = [to, from];
  }

  let page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const sort = params.sort === "amount" ? "amount" : "date";
  const dir = params.dir === "asc" ? "asc" : "desc";

  const supabase = await createClient();

  // The ledger and exports should include this month's due recurring income.
  await ensureMonthlyIncomePosted(supabase, bulanIni());

  let { rows, count } = await listTransactions(supabase, {
    from,
    to,
    page: page - 1,
    pageSize: PAGE_SIZE,
    sort,
    dir,
  });

  // Land on the last valid page when filters or deletions leave the URL on a
  // page that no longer exists.
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (rows.length === 0 && count > 0 && page > totalPages) {
    page = totalPages;
    ({ rows, count } = await listTransactions(supabase, {
      from,
      to,
      page: page - 1,
      pageSize: PAGE_SIZE,
      sort,
      dir,
    }));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start" data-tour="histori-header">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.historyTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.historyDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-tour="histori-export">
          <ExportCsvButton from={from} to={to} disabled={count === 0} />
          <ExportXlsxButton from={from} to={to} disabled={count === 0} />
        </div>
      </div>

      <div data-tour="histori-filter">
        <DateRangeFilter from={from ?? ""} to={to ?? ""} />
      </div>

      <div data-tour="histori-table">
        <HistoryTable
          transactions={rows}
          totalCount={count}
          currentPage={page}
          pageSize={PAGE_SIZE}
          sort={sort}
          dir={dir}
          locale={locale}
        />
      </div>
    </div>
  );
}
