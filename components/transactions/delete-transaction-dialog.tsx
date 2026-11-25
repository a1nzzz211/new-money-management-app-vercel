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
import { deleteTransaction } from "@/lib/actions/transactions";
import { useI18n } from "@/components/providers/i18n-provider";
import type { TransactionWithCategory } from "@/lib/data";
import { Money } from "@/components/shared/money";
import { categoryDisplayName } from "@/lib/category-labels";
import { tanggal } from "@/lib/format";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: TransactionWithCategory | null;
  onSuccess?: () => void;
}

export function DeleteTransactionDialog({
  open,
  onOpenChange,
  transaction,
  onSuccess,
}: DeleteTransactionDialogProps) {
  const { locale, t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!transaction) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteTransaction(transaction.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.transactionDeleted);
      onOpenChange(false);
      onSuccess?.();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && isPending) return; onOpenChange(next); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-negative/10 text-negative">
            <Trash2Icon className="size-5" />
          </div>
          <AlertDialogTitle>{t.deleteTransactionTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.deleteTransactionDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1">
          <div className="flex justify-between font-medium text-foreground">
            <span>
              {transaction.description ||
                (transaction.category
                  ? categoryDisplayName(transaction.category.name, locale)
                  : t.transactionFallback)}
            </span>
            <span className="font-mono tabular-nums font-semibold">
              <Money value={Number(transaction.amount)} />
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>
              {transaction.category
                ? categoryDisplayName(transaction.category.name, locale)
                : t.noCategory}
            </span>
            <span>{tanggal(transaction.occurred_on, locale)}</span>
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
            {isPending && (
              <Loader2Icon className="mr-1.5 size-4 animate-spin" />
            )}
            {t.deleteTransaction}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
