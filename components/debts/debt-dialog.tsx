"use client";
import { GuardedDialog as Dialog } from "@/components/ui/guarded-dialog";

import * as React from "react";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput, parseMoneyInput } from "@/components/ui/money-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createDebt, updateDebt } from "@/lib/actions/debts";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";

interface DebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Debt | null;
}

function DebtFormContent({
  initialData,
  onClose,
}: {
  initialData?: Debt | null;
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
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
  const [cashIn, setCashIn] = React.useState(false);
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsedAmount = parseMoneyInput(amount);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!counterparty.trim()) {
      toast.error("Nama pemberi hutang/tagihan wajib diisi");
      return;
    }

    if (parsedAmount <= 0) {
      toast.error("Jumlah hutang/tagihan harus lebih dari 0");
      return;
    }

    if (!dueDate) {
      toast.error("Tanggal jatuh tempo wajib diisi");
      return;
    }

    run(async () => {
      const payload = {
        counterparty: counterparty.trim(),
        amount: toBase(parsedAmount),
        dueDate,
        notes,
        cashIn,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateDebt(initialData.id, payload)
          : await createDebt(payload);

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Hutang/Tagihan berhasil diperbarui"
          : "Hutang/Tagihan berhasil ditambahkan",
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
          maxLength={120}
          placeholder="mis. Andi, Bank BRI, Teman Kantor"
          value={counterparty}
          onChange={(event) => setCounterparty(event.target.value)}
          required
          disabled={isPending}
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="debt-amount"
            className="text-xs font-medium text-muted-foreground"
          >
            Jumlah Hutang/Tagihan ({currency})
          </Label>
          <MoneyInput
            id="debt-amount"
            value={amount}
            onValueChange={setAmount}
            required
            disabled={isPending}
          />
          {parsedAmount > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              Setara {formatIdr(toBase(parsedAmount))}
            </p>
          )}
          {isEditing && Number(initialData?.paid_amount ?? 0) > 0 && (
            <p className="text-xs text-muted-foreground">
              Sudah dibayar {formatIdr(Number(initialData?.paid_amount ?? 0))}.
              Jumlah hutang/tagihan tidak boleh lebih kecil dari nilai ini.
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
      </div>

      {!isEditing && (
        <label className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
          <input
            type="checkbox"
            checked={cashIn}
            onChange={(event) => setCashIn(event.target.checked)}
            disabled={isPending}
            className="mt-0.5 size-3.5 accent-amber-600"
          />
          <span>
            <span className="font-medium text-foreground">
              Dana pinjaman masuk ke kas
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              Aktifkan jika uang pinjaman benar-benar masuk ke rekening Anda.
              Pinjaman bukan pemasukan dan tidak memengaruhi anggaran.
            </span>
          </span>
        </label>
      )}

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
        <SubmitButton pending={isPending} pendingText="Menyimpan...">
          {isEditing ? "Simpan Perubahan" : "Simpan Hutang/Tagihan"}
        </SubmitButton>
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
            {isEditing ? "Edit Hutang/Tagihan" : "Tambah Hutang/Tagihan"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui detail hutang/tagihan yang tercatat."
              : "Catat hutang/tagihan yang harus Anda bayar beserta jatuh temponya."}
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
