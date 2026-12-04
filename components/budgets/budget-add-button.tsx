"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";
import { BudgetDialog } from "@/components/budgets/budget-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { BudgetWithCategory } from "@/lib/data";
import type { Category } from "@/lib/types";

interface BudgetAddButtonProps {
  month: string;
  categories: Category[];
  existingBudgets: BudgetWithCategory[];
  incomeBase: number;
  savingsAmount: number;
}

export function BudgetAddButton({
  month,
  categories,
  existingBudgets,
  incomeBase,
  savingsAmount,
}: BudgetAddButtonProps) {
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="gap-1.5"
        data-tour="anggaran-add"
      >
        <PlusIcon className="size-4" />
        {t.addBudget}
      </Button>
      <BudgetDialog
        open={open}
        onOpenChange={setOpen}
        month={month}
        categories={categories}
        existingBudgets={existingBudgets}
        incomeBase={incomeBase}
        savingsAmount={savingsAmount}
      />
    </>
  );
}
