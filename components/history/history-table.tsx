"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { TransactionWithCategory } from "@/lib/data";
import { useI18n } from "@/components/providers/i18n-provider";
import { Money } from "@/components/shared/money";
import { tanggal } from "@/lib/format";
import type { AppLocale } from "@/lib/types";
import {
  ArrowDownLeftIcon,
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HandCoinsIcon,
  HistoryIcon,
  PiggyBankIcon,
} from "lucide-react";

type SortColumn = "date" | "amount";

interface HistoryTableProps {
  transactions: TransactionWithCategory[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  sort: SortColumn;
  dir: "asc" | "desc";
  locale: AppLocale;
}

export function HistoryTable({
  transactions,
  totalCount,
  currentPage,
  pageSize,
  sort,
  dir,
  locale,
}: HistoryTableProps) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleSort = (column: SortColumn) => {
    const params = new URLSearchParams(searchParams.toString());
    const nextDir = sort === column && dir === "asc" ? "desc" : "asc";

    params.set("sort", column);
    params.set("dir", nextDir);
    params.delete("page");

    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    router.push(`${pathname}?${params.toString()}`);
  };

  const fromRecord = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const toRecord = Math.min(currentPage * pageSize, totalCount);

  const renderSortIcon = (column: SortColumn) => {
    if (sort !== column) return <ArrowUpDownIcon className="size-3" />;
    return dir === "asc" ? (
      <ArrowUpIcon className="size-3" />
    ) : (
      <ArrowDownIcon className="size-3" />
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {totalCount > 0 ? (
            <span>
              {t.historyShowing}{" "}
              <span className="font-semibold text-foreground">
                {fromRecord}–{toRecord}
              </span>{" "}
              {t.recordsOf}{" "}
              <span className="font-semibold text-foreground">
                {totalCount}
              </span>{" "}
              {t.historyTransactions}
            </span>
          ) : (
            <span>{t.historyNoRange}</span>
          )}
        </p>
      </div>

      {transactions.length === 0 ? (
        <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <HistoryIcon className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {t.noTransactionsTitle}
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {t.historyNoRange}. {t.historyDesc}
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card ">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead
                  className="w-[120px] font-mono text-[10px] uppercase tracking-[0.12em]"
                  aria-sort={
                    sort === "date"
                      ? dir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("date")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    {t.historyDate}
                    {renderSortIcon("date")}
                  </button>
                </TableHead>
                <TableHead className="w-[110px] font-mono text-[10px] uppercase tracking-[0.12em]">
                  {t.historyType}
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                  {t.historyCategory}
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                  {t.historyNotes}
                </TableHead>
                <TableHead
                  className="w-[150px] text-right font-mono text-[10px] uppercase tracking-[0.12em]"
                  aria-sort={
                    sort === "amount"
                      ? dir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("amount")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    {t.historyAmount}
                    {renderSortIcon("amount")}
                  </button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((tx) => {
                const isIncome = tx.type === "income";
                const isSavings = tx.type === "savings";
                const isDebt = tx.type === "debt";
                const isSavingsWithdrawal =
                  isSavings && tx.savings_flow === "withdrawal";
                const isDebtPayment = isDebt && tx.debt_flow === "payment";

                return (
                  <TableRow key={tx.id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {tanggal(tx.occurred_on, locale)}
                    </TableCell>

                    <TableCell>
                      {isIncome ? (
                        <Badge
                          variant="secondary"
                          className="gap-1 border-transparent bg-positive/10 text-xs font-medium text-positive "
                        >
                          <ArrowDownLeftIcon className="size-3" />
                          {t.typeIncome}
                        </Badge>
                      ) : isSavings ? (
                        <Badge
                          variant="secondary"
                          className="gap-1 border-transparent bg-info/10 text-xs font-medium text-info "
                        >
                          <PiggyBankIcon className="size-3" />
                          {isSavingsWithdrawal ? t.withdrawal : t.deposit}
                        </Badge>
                      ) : isDebt ? (
                        <Badge
                          variant="secondary"
                          className="gap-1 border-transparent bg-warning/10 text-xs font-medium text-warning "
                        >
                          <HandCoinsIcon className="size-3" />
                          {isDebtPayment ? t.debtPayment : t.loan}
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="gap-1 border-transparent bg-negative/10 text-xs font-medium text-negative "
                        >
                          <ArrowUpRightIcon className="size-3" />
                          {t.typeExpense}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: tx.category?.color ?? "#94a3b8",
                          }}
                        />
                        <span className="truncate">
                          {tx.category?.name ?? t.noCategory}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="block max-w-[280px] truncate text-sm text-foreground">
                        {tx.description?.trim() || "-"}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isIncome
                            ? "text-positive "
                            : isSavings
                              ? "text-info "
                              : isDebt
                                ? "text-warning "
                                : "text-foreground"
                        }`}
                      >
                        {isIncome ||
                        isSavingsWithdrawal ||
                        (isDebt && !isDebtPayment)
                          ? "+"
                          : "-"}
                        <Money value={Number(tx.amount)} />
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-3" data-tour="histori-pagination">
          <p className="text-xs text-muted-foreground">
            {t.historyPage} {currentPage} {t.recordsOf} {totalPages}
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="gap-1 text-xs"
            >
              <ChevronLeftIcon className="size-3.5" />
              {t.historyPrevious}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="gap-1 text-xs"
            >
              {t.historyNext}
              <ChevronRightIcon className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
