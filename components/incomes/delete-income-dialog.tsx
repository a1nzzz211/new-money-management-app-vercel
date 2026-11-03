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
import type { MonthlyIncome } from "@/lib/types";
import { toast } from "sonner";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteIncomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  income: MonthlyIncome | null;
}

export function DeleteIncomeDialog({
  open,
  onOpenChange,
  income,
}: DeleteIncomeDialogProps) {
  const [isPending, startTransition] = React.useTransition();

  if (!income) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteMonthlyIncome(income.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Pemasukan bulanan berhasil dihapus");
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
          <AlertDialogTitle>Hapus Pemasukan Bulanan?</AlertDialogTitle>
          <AlertDialogDescription>
            Jadwal akan berhenti diposting. Transaksi pemasukan yang sudah
            tercatat tetap tersimpan di halaman Transaksi.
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
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleDelete}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            Hapus
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
