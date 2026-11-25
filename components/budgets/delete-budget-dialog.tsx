"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CategoryName } from "@/components/shared/category-name";
import { deleteBudget } from "@/lib/actions/budgets";
import type { BudgetWithCategory } from "@/lib/data";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import { namaBulan } from "@/lib/format";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteBudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget: BudgetWithCategory | null;
}

export function DeleteBudgetDialog({
  open,
  onOpenChange,
  budget,
}: DeleteBudgetDialogProps) {
  const { locale, t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!budget) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteBudget(budget.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.budgetDeleted);
      onOpenChange(false);
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && isPending) return; onOpenChange(next); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2Icon className="size-5" />
          </div>
          <AlertDialogTitle>{t.deleteBudgetTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.deleteBudgetDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between font-medium text-foreground">
            <span>
              {budget.category ? (
                <CategoryName name={budget.category.name} />
              ) : (
                t.noCategory
              )}
            </span>
            <span className="font-semibold tabular-nums">
              {budget.limit_mode === "percent" ? (
                `${budget.limit_percent}% ${t.percentOfIncome}`
              ) : (
                <Money value={Number(budget.limit_amount)} />
              )}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{namaBulan(budget.month.slice(0, 7), locale)}</span>
            <span>{t.spendingLimit}</span>
          </div>
        </div>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleDelete}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.deleteBudget}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
