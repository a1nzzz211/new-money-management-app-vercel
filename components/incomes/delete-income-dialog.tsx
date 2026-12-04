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
import { deleteMonthlyIncome } from "@/lib/actions/incomes";
import { useI18n } from "@/components/providers/i18n-provider";
import type { MonthlyIncome } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteIncomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  income: MonthlyIncome | null;
  kind?: "income" | "expense";
}

export function DeleteIncomeDialog({
  open,
  onOpenChange,
  income,
  kind = "income",
}: DeleteIncomeDialogProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!income) return null;

  const isBill = kind === "expense";

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteMonthlyIncome(income.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(isBill ? t.billDeleted : t.incomeDeleted);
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
          <AlertDialogTitle>
            {isBill ? t.deleteBillTitle : t.deleteIncomeTitle}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isBill ? t.deleteBillDesc : t.deleteIncomeDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-lg border bg-muted/30 p-3 text-xs">
          <p className="font-medium text-foreground">{income.name}</p>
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
            {isBill ? t.deleteBill : t.deleteIncome}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
