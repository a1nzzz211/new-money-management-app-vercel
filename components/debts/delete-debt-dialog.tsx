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
import { deleteDebt } from "@/lib/actions/debts";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import { tanggal } from "@/lib/format";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteDebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: Debt | null;
}

export function DeleteDebtDialog({
  open,
  onOpenChange,
  debt,
}: DeleteDebtDialogProps) {
  const { locale, t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!debt) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteDebt(debt.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.debtDeleted);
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
          <AlertDialogTitle>{t.deleteDebtTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.deleteDebtDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between gap-3 font-medium text-foreground">
            <span className="truncate">{debt.counterparty}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              <Money value={Number(debt.amount)} />
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{t.dueDate}</span>
            <span>{tanggal(debt.due_date, locale)}</span>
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
            {t.deleteDebt}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
