"use client";

import * as React from "react";
import Link from "next/link";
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
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { DeleteTransactionDialog } from "@/components/transactions/delete-transaction-dialog";
import type { Category, Debt, SavingsAccountBalance } from "@/lib/types";
import type { GoalWithProgress, TransactionWithCategory } from "@/lib/data";
import { useI18n } from "@/components/providers/i18n-provider";
import { Money } from "@/components/shared/money";
import { tanggal } from "@/lib/format";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  PencilIcon,
  Trash2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  ReceiptIcon,
} from "lucide-react";

interface TransactionTableProps {
  transactions: TransactionWithCategory[];
  categories: Category[];
  formCategories: Category[];
  debts: Debt[];
  goals: GoalWithProgress[];
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
  totalCount: number;
  currentPage: number;
  pageSize: number;
}

export function TransactionTable({
  transactions,
  categories,
  formCategories,
  debts,
  goals,
  savingsAccounts,
  netAvailable,
  totalCount,
  currentPage,
  pageSize,
}: TransactionTableProps) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTx, setEditingTx] =
    React.useState<TransactionWithCategory | null>(null);
  const [deletingTx, setDeletingTx] =
    React.useState<TransactionWithCategory | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    router.push(`${pathname}?${params.toString()}`);
  };

  const openAdd = () => {
    setEditingTx(null);
    setDialogOpen(true);
  };

  const openEdit = (tx: TransactionWithCategory) => {
    setEditingTx(tx);
    setDialogOpen(true);
  };

  const openDelete = (tx: TransactionWithCategory) => {
    setDeletingTx(tx);
  };

  const fromRecord = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const toRecord = Math.min(currentPage * pageSize, totalCount);

  return (
    <>
      <div className="flex flex-col gap-4">
        {/* Quick Add Bar & Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {totalCount > 0 ? (
              <span>
                {t.showingRecords}{" "}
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
              <span>{t.noMatchingTransactions}</span>
            )}
          </div>

          <Button
            onClick={openAdd}
            size="sm"
            className="gap-1.5 self-start sm:self-auto"
            data-tour="transaksi-add"
          >
            <PlusIcon className="size-4" />
            {t.addTransaction}
          </Button>
        </div>

        {/* Transaction Table / Cards */}
        {transactions.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center bg-card/50" data-tour="transaksi-table">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ReceiptIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t.noTransactionsTitle}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm">
                {t.noTransactionsDesc}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5">
              <PlusIcon className="size-4" />
              {t.recordFirstTransaction}
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border bg-card overflow-hidden" data-tour="transaksi-table">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-[120px] font-mono text-[10px] uppercase tracking-[0.12em]">
                    {t.dateColumn}
                  </TableHead>
                  <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                    {t.descriptionCategory}
                  </TableHead>
                  <TableHead className="w-[110px] font-mono text-[10px] uppercase tracking-[0.12em]">
                    {t.typeColumn}
                  </TableHead>
                  <TableHead className="w-[150px] text-right font-mono text-[10px] uppercase tracking-[0.12em]">
                    {t.amountColumn}
                  </TableHead>
                  <TableHead className="w-[120px] text-right font-mono text-[10px] uppercase tracking-[0.12em]">
                    {t.actionsColumn}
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
                  const isRecurringIncome =
                    isIncome && Boolean(tx.recurring_income_id);

                  return (
                    <TableRow key={tx.id} className="hover:bg-muted/30">
                      {/* Date */}
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {tanggal(tx.occurred_on, locale)}
                      </TableCell>

                      {/* Description & Category */}
                      <TableCell>
                        <div className="flex flex-col gap-1 max-w-[300px]">
                          <span className="font-medium text-foreground truncate text-sm">
                            {tx.description?.trim() ||
                              tx.category?.name ||
                              t.noDescription}
                          </span>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span
                              className="size-2 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  tx.category?.color ?? "#94a3b8",
                              }}
                            />
                            <span className="truncate">
                              {tx.category?.name ?? t.noCategory}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      {/* Type Badge */}
                      <TableCell>
                        {isIncome ? (
                          <Badge
                            variant="secondary"
                            className="bg-positive/10 text-positive  border-transparent text-xs gap-1 font-medium"
                          >
                            <ArrowDownLeftIcon className="size-3" />
                            {isRecurringIncome ? t.recurringIncome : t.typeIncome}
                          </Badge>
                        ) : isSavings ? (
                          <Badge
                            variant="secondary"
                            className="bg-info/10 text-info  border-transparent text-xs gap-1 font-medium"
                          >
                            <PiggyBankIcon className="size-3" />
                            {isSavingsWithdrawal ? t.withdrawal : t.deposit}
                          </Badge>
                        ) : isDebt ? (
                          <Badge
                            variant="secondary"
                            className="bg-warning/10 text-warning  border-transparent text-xs gap-1 font-medium"
                          >
                            <HandCoinsIcon className="size-3" />
                            {isDebtPayment
                              ? t.debtPayment
                              : t.loan}
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-negative/10 text-negative  border-transparent text-xs gap-1 font-medium"
                          >
                            <ArrowUpRightIcon className="size-3" />
                            {t.typeExpense}
                          </Badge>
                        )}
                      </TableCell>

                      {/* Amount */}
                      <TableCell className="text-right">
                        <span
                          className={`font-semibold tabular-nums text-sm ${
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

                      {/* Actions */}
                      <TableCell className="text-right" data-tour="transaksi-row-actions">
                        {isDebt ? (
                          <Link
                            href="/hutang"
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            {t.manage}
                          </Link>
                        ) : isRecurringIncome ? (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEdit(tx)}
                              title={t.correctTransaction}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <PencilIcon className="size-3.5" />
                              <span className="sr-only">{t.correct}</span>
                            </Button>
                            <Link
                              href="/pemasukan"
                              title={t.manageSchedule}
                              className="text-xs font-medium text-primary hover:underline"
                            >
                              {t.schedule}
                            </Link>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEdit(tx)}
                              title={t.editTransaction}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <PencilIcon className="size-3.5" />
                              <span className="sr-only">{t.editTransaction}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openDelete(tx)}
                              title={t.deleteTransaction}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2Icon className="size-3.5" />
                              <span className="sr-only">{t.deleteTransaction}</span>
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t pt-3" data-tour="transaksi-pagination">
            <p className="text-xs text-muted-foreground">
              {t.pageLabel} {currentPage} {t.recordsOf} {totalPages}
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
                {t.previous}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                className="gap-1 text-xs"
              >
                {t.next}
                <ChevronRightIcon className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <TransactionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        newTransactionCategories={formCategories}
        debts={debts}
        goals={goals}
        savingsAccounts={savingsAccounts}
        netAvailable={netAvailable}
        initialData={editingTx}
      />

      {/* Delete Dialog */}
      <DeleteTransactionDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
        transaction={deletingTx}
      />
    </>
  );
}
