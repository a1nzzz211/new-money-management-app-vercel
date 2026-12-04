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
import { reopenDebt } from "@/lib/actions/debts";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, RotateCcwIcon } from "lucide-react";

interface ReopenDebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: Debt | null;
  paymentCount: number;
}

export function ReopenDebtDialog({
  open,
  onOpenChange,
  debt,
  paymentCount,
}: ReopenDebtDialogProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!debt) return null;

  const handleReopen = () => {
    startTransition(async () => {
      const res = await reopenDebt(debt.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.debtMarkedUnpaid);
      onOpenChange(false);
    });
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && isPending) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <RotateCcwIcon className="size-5" />
          </div>
          <AlertDialogTitle>{t.reopenDebtTitle}</AlertDialogTitle>
          <AlertDialogDescription>{t.reopenDebtDesc}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between gap-3 font-medium text-foreground">
            <span className="truncate">{debt.counterparty}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              <Money value={Number(debt.amount)} />
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{t.reopenDebtPaymentsLabel}</span>
            <span className="tabular-nums text-foreground">{paymentCount}</span>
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
            onClick={handleReopen}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.reopen}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
