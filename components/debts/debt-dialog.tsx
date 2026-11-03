"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDebt, updateDebt } from "@/lib/actions/debts";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { hariIni } from "@/lib/format";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";

interface DebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Debt | null;
}

interface FormContentProps {
  initialData?: Debt | null;
  onClose: () => void;
}

function DebtFormContent({ initialData, onClose }: FormContentProps) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const isEditing = Boolean(initialData);

  const [counterparty, setCounterparty] = React.useState(
    initialData?.counterparty ?? "",
  );
  const [amount, setAmount] = React.useState(() =>
    initialData
      ? String(roundForCurrency(fromBase(Number(initialData.amount)), currency))
      : "",
  );
  const [dueDate, setDueDate] = React.useState(
    initialData?.due_date ?? hariIni(),
  );
  const [notes, setNotes] = React.useState(initialData?.notes ?? "");
  const [isPending, startTransition] = React.useTransition();

  const parsedAmount = parseFloat(amount);
  const amountBase = isNaN(parsedAmount) ? 0 : toBase(parsedAmount);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!counterparty.trim()) {
      toast.error("Nama pemberi hutang wajib diisi");
      return;
    }

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Jumlah hutang harus lebih dari 0");
      return;
    }

    if (!dueDate) {
      toast.error("Tanggal jatuh tempo wajib diisi");
      return;
    }

    startTransition(async () => {
      const payload = {
        counterparty: counterparty.trim(),
        amount: amountBase,
        dueDate,
        notes,
      };

      const res =
        isEditing && initialData
          ? await updateDebt(initialData.id, payload)
          : await createDebt(payload);

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(
        isEditing
          ? "Hutang berhasil diperbarui"
          : "Hutang berhasil ditambahkan",
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-counterparty"
          className="text-xs font-medium text-muted-foreground"
        >
          Kepada Siapa
        </Label>
        <Input
          id="debt-counterparty"
          type="text"
          maxLength={120}
          placeholder="mis. Andi, Bank BRI, Teman Kantor"
          value={counterparty}
          onChange={(event) => setCounterparty(event.target.value)}
          required
          disabled={isPending}
          autoFocus
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label
            htmlFor="debt-amount"
            className="text-xs font-medium text-muted-foreground"
          >
            Jumlah Hutang ({currency})
          </Label>
          {!isNaN(parsedAmount) && parsedAmount > 0 && (
            <span className="text-xs font-semibold tabular-nums text-foreground">
              {format(amountBase)}
            </span>
          )}
        </div>
        <Input
          id="debt-amount"
          type="number"
          min="1"
          step="any"
          placeholder="0"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
          disabled={isPending}
        />
        {!isNaN(parsedAmount) && parsedAmount > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            Setara {formatIdr(amountBase)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-due-date"
          className="text-xs font-medium text-muted-foreground"
        >
          Jatuh Tempo
        </Label>
        <Input
          id="debt-due-date"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          required
          disabled={isPending}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-notes"
          className="text-xs font-medium text-muted-foreground"
        >
          Catatan (Opsional)
        </Label>
        <textarea
          id="debt-notes"
          rows={3}
          maxLength={500}
          placeholder="Detail tambahan, mis. untuk biaya kuliah"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          disabled={isPending}
          className="min-h-16 w-full resize-none rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
        />
      </div>

      <DialogFooter className="mt-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onClose}
        >
          Batal
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
          {isEditing ? "Simpan Perubahan" : "Simpan Hutang"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DebtDialog({
  open,
  onOpenChange,
  initialData,
}: DebtDialogProps) {
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Hutang" : "Tambah Hutang"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui detail hutang yang tercatat."
              : "Catat hutang yang harus Anda bayar beserta jatuh temponya."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DebtFormContent
            key={initialData?.id ?? "new-debt"}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
