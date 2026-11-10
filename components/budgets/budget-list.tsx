"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { BudgetCard } from "@/components/budgets/budget-card";
import { BudgetDialog } from "@/components/budgets/budget-dialog";
import { DeleteBudgetDialog } from "@/components/budgets/delete-budget-dialog";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetStatus } from "@/lib/analytics";
import type { BudgetWithCategory } from "@/lib/data";
import type { BudgetMode, Category } from "@/lib/types";
import { PlusIcon, TargetIcon } from "lucide-react";

interface BudgetListProps {
  statuses: BudgetStatus[];
  categories: Category[];
  month: string;
  incomeBase: number;
  globalMode: BudgetMode;
}

export function BudgetList({
  statuses,
  categories,
  month,
  incomeBase,
  globalMode,
}: BudgetListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] =
    React.useState<BudgetWithCategory | null>(null);
  const [deletingBudget, setDeletingBudget] =
    React.useState<BudgetWithCategory | null>(null);

  const existingBudgets = React.useMemo(
    () => statuses.map((status) => status.budget),
    [statuses],
  );

  const openAdd = () => {
    setEditingBudget(null);
    setDialogOpen(true);
  };

  const openEdit = (budget: BudgetWithCategory) => {
    setEditingBudget(budget);
    setDialogOpen(true);
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        {statuses.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <TargetIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t.noBudgetsMonth}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {t.noBudgetsDesc}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="anggaran-add">
              <PlusIcon className="size-4" />
              {t.addBudget}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t.budgetPerCategory}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {statuses.length}
                  </span>{" "}
                  {statuses.length === 1
                    ? t.budgetedCategoriesOne
                    : t.budgetedCategories}
                </p>
              </div>
              <Button
                onClick={openAdd}
                size="sm"
                className="gap-1.5 self-start sm:self-auto"
                data-tour="anggaran-add"
              >
                <PlusIcon className="size-4" />
                {t.addBudget}
              </Button>
            </div>

            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {statuses.map((status) => (
                <BudgetCard
                  key={status.budget.id}
                  status={status}
                  globalMode={globalMode}
                  onEdit={() => openEdit(status.budget)}
                  onDelete={() => setDeletingBudget(status.budget)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <BudgetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        month={month}
        categories={categories}
        existingBudgets={existingBudgets}
        incomeBase={incomeBase}
        initialData={editingBudget}
      />

      <DeleteBudgetDialog
        open={Boolean(deletingBudget)}
        onOpenChange={(open) => {
          if (!open) setDeletingBudget(null);
        }}
        budget={deletingBudget}
      />
    </>
  );
}
