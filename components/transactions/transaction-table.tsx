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
import type {
  AppLocale,
  Category,
  Debt,
  SavingsAccountBalance,
} from "@/lib/types";
import type { GoalWithProgress, TransactionWithCategory } from "@/lib/data";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/components/providers/i18n-provider";
import { Money } from "@/components/shared/money";
import { categoryDisplayName } from "@/lib/category-labels";
import { tanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CopyIcon,
  HandCoinsIcon,
  VaultIcon,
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

function TypeIcon({ tx }: { tx: TransactionWithCategory }) {
  const isIncome = tx.type === "income";
  const isSavings = tx.type === "savings";
  const isDebt = tx.type === "debt";
  const Icon = isIncome
    ? ArrowDownLeftIcon
    : isSavings
      ? VaultIcon
      : isDebt
        ? HandCoinsIcon
        : ArrowUpRightIcon;
  const tone = isIncome
    ? "bg-positive/10 text-positive"
    : isSavings
      ? "bg-info/10 text-info"
      : isDebt
        ? "bg-warning/10 text-warning"
        : "bg-negative/10 text-negative";

  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg",
        tone,
      )}
    >
      <Icon className="size-4" />
    </div>
  );
}

function TypeBadge({
  tx,
  t,
}: {
  tx: TransactionWithCategory;
  t: Dictionary;
}) {
  const isIncome = tx.type === "income";
  const isSavings = tx.type === "savings";
  const isDebt = tx.type === "debt";
  const isSavingsWithdrawal = isSavings && tx.savings_flow === "withdrawal";
  const isDebtPayment = isDebt && tx.debt_flow === "payment";
  const isRecurringIncome = isIncome && Boolean(tx.recurring_income_id);

  if (isIncome) {
    return (
      <Badge
        variant="secondary"
        className="gap-1 border-transparent bg-positive/10 text-xs font-medium text-positive"
      >
        <ArrowDownLeftIcon className="size-3" />
        {isRecurringIncome ? t.recurringIncome : t.typeIncome}
      </Badge>
    );
  }

  if (isSavings) {
    return (
      <Badge
        variant="secondary"
        className="gap-1 border-transparent bg-info/10 text-xs font-medium text-info"
      >
        <VaultIcon className="size-3" />
        {isSavingsWithdrawal ? t.withdrawal : t.deposit}
      </Badge>
    );
  }

  if (isDebt) {
    return (
      <Badge
        variant="secondary"
        className="gap-1 border-transparent bg-warning/10 text-xs font-medium text-warning"
      >
        <HandCoinsIcon className="size-3" />
        {isDebtPayment ? t.debtPayment : t.loan}
      </Badge>
    );
  }

  return (
    <Badge
      variant="secondary"
      className="gap-1 border-transparent bg-negative/10 text-xs font-medium text-negative"
    >
      <ArrowUpRightIcon className="size-3" />
      {t.typeExpense}
    </Badge>
  );
}

function Amount({
  tx,
  className,
}: {
  tx: TransactionWithCategory;
  className?: string;
}) {
  const isIncome = tx.type === "income";
  const isSavings = tx.type === "savings";
  const isDebt = tx.type === "debt";
  const isSavingsWithdrawal = isSavings && tx.savings_flow === "withdrawal";
  const isDebtPayment = isDebt && tx.debt_flow === "payment";
  const positive =
    isIncome || isSavingsWithdrawal || (isDebt && !isDebtPayment);
  const tone = isIncome
    ? "text-positive"
    : isSavings
      ? "text-info"
      : isDebt
        ? "text-warning"
        : "text-foreground";

  return (
    <span
      className={cn(
        "font-mono text-sm font-semibold tabular-nums",
        tone,
        className,
      )}
    >
      {positive ? "+" : "-"}
      <Money value={Number(tx.amount)} />
    </span>
  );
}

function RowActions({
  tx,
  t,
  onEdit,
  onDelete,
  onDuplicate,
}: {
  tx: TransactionWithCategory;
  t: Dictionary;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const isDebt = tx.type === "debt";
  const isRecurringIncome =
    tx.type === "income" && Boolean(tx.recurring_income_id);

  if (isDebt) {
    return (
      <Link
        href="/hutang"
        className="text-xs font-medium text-brand hover:underline"
      >
        {t.manage}
      </Link>
    );
  }

  if (isRecurringIncome) {
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onEdit}
          title={t.correctTransaction}
          className="text-muted-foreground hover:text-foreground"
        >
          <PencilIcon className="size-3.5" />
          <span className="sr-only">{t.correct}</span>
        </Button>
        <Link
          href="/pemasukan"
          title={t.manageSchedule}
          className="text-xs font-medium text-brand hover:underline"
        >
          {t.schedule}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {tx.type === "expense" || tx.type === "income" ? (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onDuplicate}
          title={t.repeatTransaction}
          className="text-muted-foreground hover:text-foreground"
        >
          <CopyIcon className="size-3.5" />
          <span className="sr-only">{t.repeatTransaction}</span>
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onEdit}
        title={t.editTransaction}
        className="text-muted-foreground hover:text-foreground"
      >
        <PencilIcon className="size-3.5" />
        <span className="sr-only">{t.editTransaction}</span>
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onDelete}
        title={t.deleteTransaction}
        className="text-muted-foreground hover:text-destructive"
      >
        <Trash2Icon className="size-3.5" />
        <span className="sr-only">{t.deleteTransaction}</span>
      </Button>
    </div>
  );
}

function CategoryLine({
  tx,
  locale,
  t,
}: {
  tx: TransactionWithCategory;
  locale: AppLocale;
  t: Dictionary;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: tx.category?.color ?? "#94a3b8" }}
      />
      <span className="truncate">
        {tx.category
          ? categoryDisplayName(tx.category.name, locale)
          : t.noCategory}
      </span>
    </span>
  );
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

  const [dialogOpen, setDialogOpen] = React.useState(
    () => searchParams.get("add") === "1",
  );
  const [editingTx, setEditingTx] =
    React.useState<TransactionWithCategory | null>(null);
  const [duplicatingTx, setDuplicatingTx] =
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
    setDuplicatingTx(null);
    setDialogOpen(true);
  };

  const openEdit = (tx: TransactionWithCategory) => {
    setDuplicatingTx(null);
    setEditingTx(tx);
    setDialogOpen(true);
  };

  const openDuplicate = (tx: TransactionWithCategory) => {
    setEditingTx(null);
    setDuplicatingTx(tx);
    setDialogOpen(true);
  };

  // `/transaksi?add=1` seeds the dialog from the URL; the topbar button uses a
  // window event when the ledger is already the current page.
  React.useEffect(() => {
    const openFromShortcut = () => {
      setEditingTx(null);
      setDuplicatingTx(null);
      setDialogOpen(true);
    };
    window.addEventListener("quick-add", openFromShortcut);
    return () => window.removeEventListener("quick-add", openFromShortcut);
  }, []);

  React.useEffect(() => {
    if (searchParams.get("add") !== "1") return;

    const url = new URL(window.location.href);
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url.toString());
  }, [searchParams]);

  const openDelete = (tx: TransactionWithCategory) => {
    setDeletingTx(tx);
  };

  const fromRecord = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const toRecord = Math.min(currentPage * pageSize, totalCount);

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand">
              {t.ledgerEyebrow}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {totalCount > 0 ? (
                <>
                  {t.showingRecords}{" "}
                  <span className="font-semibold text-foreground">
                    {fromRecord}–{toRecord}
                  </span>{" "}
                  {t.recordsOf}{" "}
                  <span className="font-semibold text-foreground">
                    {totalCount}
                  </span>{" "}
                  {t.historyTransactions}
                </>
              ) : (
                t.noMatchingTransactions
              )}
            </p>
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

        {transactions.length === 0 ? (
          <div
            className="flex min-h-[320px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center"
            data-tour="transaksi-table"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ReceiptIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t.noTransactionsTitle}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {t.noTransactionsDesc}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5">
              <PlusIcon className="size-4" />
              {t.recordFirstTransaction}
            </Button>
          </div>
        ) : (
          <>
            <div data-tour="transaksi-table">
              <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[110px] font-mono text-[10px] uppercase tracking-[0.12em]">
                        {t.dateColumn}
                      </TableHead>
                      <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                        {t.descriptionCategory}
                      </TableHead>
                      <TableHead className="w-[120px] font-mono text-[10px] uppercase tracking-[0.12em]">
                        {t.typeColumn}
                      </TableHead>
                      <TableHead className="w-[150px] text-right font-mono text-[10px] uppercase tracking-[0.12em]">
                        {t.amountColumn}
                      </TableHead>
                      <TableHead className="w-[100px] text-right font-mono text-[10px] uppercase tracking-[0.12em]">
                        {t.actionsColumn}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => {
                      const name =
                        tx.description?.trim() ||
                        (tx.category
                          ? categoryDisplayName(tx.category.name, locale)
                          : t.noDescription);

                      return (
                        <TableRow
                          key={tx.id}
                          className="group hover:bg-muted/30"
                        >
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {tanggalPendek(tx.occurred_on, locale)}
                          </TableCell>
                          <TableCell>
                            <div className="flex max-w-[360px] items-center gap-3">
                              <TypeIcon tx={tx} />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {name}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  <CategoryLine
                                    tx={tx}
                                    locale={locale}
                                    t={t}
                                  />
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <TypeBadge tx={tx} t={t} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Amount tx={tx} />
                          </TableCell>
                          <TableCell
                            className="text-right"
                            data-tour="transaksi-row-actions"
                          >
                            <div className="flex items-center justify-end gap-1 md:opacity-60 md:transition-opacity md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                              <RowActions
                                tx={tx}
                                t={t}
                                onEdit={() => openEdit(tx)}
                                onDelete={() => openDelete(tx)}
                                onDuplicate={() => openDuplicate(tx)}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-col gap-2 md:hidden">
                {transactions.map((tx) => {
                  const name =
                    tx.description?.trim() ||
                    (tx.category
                      ? categoryDisplayName(tx.category.name, locale)
                      : t.noDescription);

                  return (
                    <article
                      key={tx.id}
                      className="rounded-xl border bg-card p-3"
                    >
                      <div className="flex items-start gap-3">
                        <TypeIcon tx={tx} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-medium">
                              {name}
                            </p>
                            <Amount tx={tx} className="shrink-0" />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            <CategoryLine tx={tx} locale={locale} t={t} />
                            <span className="font-mono">
                              {tanggalPendek(tx.occurred_on, locale)}
                            </span>
                            <TypeBadge tx={tx} t={t} />
                          </div>
                        </div>
                      </div>
                      <div
                        className="mt-3 flex items-center justify-end border-t pt-2"
                        data-tour="transaksi-row-actions"
                      >
                        <RowActions
                          tx={tx}
                          t={t}
                          onEdit={() => openEdit(tx)}
                          onDelete={() => openDelete(tx)}
                          onDuplicate={() => openDuplicate(tx)}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {totalPages > 1 && (
              <div
                className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between"
                data-tour="transaksi-pagination"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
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
                  <span className="px-2 font-mono text-xs text-muted-foreground">
                    {currentPage} / {totalPages}
                  </span>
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
          </>
        )}
      </div>

      <TransactionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        newTransactionCategories={formCategories}
        debts={debts}
        goals={goals}
        savingsAccounts={savingsAccounts}
        netAvailable={netAvailable}
        initialData={editingTx ?? duplicatingTx}
        duplicate={Boolean(duplicatingTx)}
      />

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
