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
import { tanggal } from "@/lib/format";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";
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
  const [isPending, startTransition] = React.useTransition();

  if (!debt) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteDebt(debt.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Hutang/Tagihan berhasil dihapus");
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
          <AlertDialogTitle>Hapus Hutang/Tagihan?</AlertDialogTitle>
          <AlertDialogDescription>
            Apakah Anda yakin ingin menghapus catatan hutang/tagihan ini? Tindakan ini
            tidak dapat dibatalkan.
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
            <span>Jatuh tempo</span>
            <span>{tanggal(debt.due_date)}</span>
          </div>
        </div>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleDelete}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            Hapus Hutang/Tagihan
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
