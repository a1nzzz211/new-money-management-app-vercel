"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { CategoryName } from "@/components/shared/category-name";
import { Money } from "@/components/shared/money";
import { IncomeDialog } from "@/components/incomes/income-dialog";
import { DeleteIncomeDialog } from "@/components/incomes/delete-income-dialog";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category, MonthlyIncome } from "@/lib/types";
import { namaBulan } from "@/lib/format";
import { scheduleMonthState } from "@/lib/income-schedule";
import {
  BanknoteIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";

interface IncomeListProps {
  incomes: MonthlyIncome[];
  categories: Category[];
  postedRecurringIds: string[];
  month: string;
  today: string;
  kind?: "income" | "expense";
}

export function IncomeList({
  incomes,
  categories,
  postedRecurringIds,
  month,
  today,
  kind = "income",
}: IncomeListProps) {
  const { locale, t } = useI18n();
  const isBill = kind === "expense";
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingIncome, setEditingIncome] =
    React.useState<MonthlyIncome | null>(null);
  const [deletingIncome, setDeletingIncome] =
    React.useState<MonthlyIncome | null>(null);

  const openAdd = () => {
    setEditingIncome(null);
    setDialogOpen(true);
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        {incomes.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BanknoteIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {isBill ? t.noBillSchedules : t.noIncomeSchedules}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {isBill ? t.noBillDesc : t.noIncomeDesc}
              </p>
            </div>
            <Button
              onClick={openAdd}
              size="sm"
              className="mt-2 gap-1.5"
              data-tour="pemasukan-add"
            >
              <PlusIcon className="size-4" />
              {isBill ? t.addBill : t.addIncome}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {incomes.length}
                </span>{" "}
                {isBill
                  ? incomes.length === 1
                    ? t.billScheduleCountOne
                    : t.billScheduleCount
                  : incomes.length === 1
                    ? t.incomeScheduleCountOne
                    : t.incomeScheduleCount}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  onClick={openAdd}
                  size="sm"
                  className="gap-1.5"
                  data-tour="pemasukan-add"
                >
                  <PlusIcon className="size-4" />
                  {isBill ? t.addBill : t.addIncome}
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border bg-card">
              <ul className="divide-y divide-border">
                {[...incomes]
                  .sort((a, b) => a.day_of_month - b.day_of_month)
                  .map((income) => {
                    const category = categories.find(
                      (item) => item.id === income.category_id,
                    );
                    const state = scheduleMonthState(income, {
                      month,
                      today,
                      postedIds: postedRecurringIds,
                    });

                    const statusLabel =
                      state.status === "paused"
                        ? t.paused
                        : state.status === "not-applicable"
                          ? t.notApplicable
                          : state.status === "posted"
                            ? t.posted
                            : state.status === "waiting"
                              ? `${t.waitingDay} ${state.dueDay}`
                              : t.notPosted;

                    const statusTone =
                      state.status === "paused" ||
                      state.status === "not-applicable"
                        ? "bg-muted text-muted-foreground"
                        : state.status === "posted"
                          ? "bg-positive/10 text-positive"
                          : state.status === "waiting"
                            ? "bg-muted text-muted-foreground"
                            : "bg-warning/10 text-warning";

                    return (
                      <li
                        key={income.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex w-14 shrink-0 flex-row items-baseline gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 sm:flex-col sm:items-center sm:gap-0 sm:py-2">
                          <span className="text-base font-semibold tabular-nums">
                            {state.dueDay}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                            {t.dayShort}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {income.name}
                            </p>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${statusTone}`}
                            >
                              {statusLabel}
                            </span>
                            {income.auto_post ? (
                              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {t.automatic}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            {category ? (
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="size-2 rounded-full"
                                  style={{ backgroundColor: category.color }}
                                />
                                <CategoryName name={category.name} />
                              </span>
                            ) : null}
                            <span>
                              {namaBulan(income.start_month.slice(0, 7), locale)}
                              {income.end_month
                                ? ` - ${namaBulan(income.end_month.slice(0, 7), locale)}`
                                : ` - ${t.ongoing}`}
                            </span>
                            {income.notes ? (
                              <span className="truncate">· {income.notes}</span>
                            ) : null}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <p
                            className={`text-base font-semibold tabular-nums ${
                              isBill ? "text-foreground" : "text-positive"
                            }`}
                          >
                            <Money value={Number(income.amount)} />
                          </p>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => {
                                setEditingIncome(income);
                                setDialogOpen(true);
                              }}
                              title={isBill ? t.editBill : t.editIncome}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <PencilIcon className="size-3.5" />
                              <span className="sr-only">
                                {isBill ? t.editBill : t.editIncome}
                              </span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => setDeletingIncome(income)}
                              title={isBill ? t.deleteBill : t.deleteIncome}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2Icon className="size-3.5" />
                              <span className="sr-only">
                                {isBill ? t.deleteBill : t.deleteIncome}
                              </span>
                            </Button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </div>
          </>
        )}
      </div>

      <IncomeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        initialData={editingIncome}
        kind={kind}
      />

      <DeleteIncomeDialog
        open={Boolean(deletingIncome)}
        onOpenChange={(open) => {
          if (!open) setDeletingIncome(null);
        }}
        income={deletingIncome}
        kind={isBill ? "expense" : "income"}
      />
    </>
  );
}
