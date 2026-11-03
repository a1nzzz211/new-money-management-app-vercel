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
import { payDebt } from "@/lib/actions/debts";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { debtPaidPct, debtRemaining } from "@/lib/analytics";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";

interface DebtPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: Debt | null;
}

function PaymentFormContent({
  debt,
  onClose,
}: {
  debt: Debt;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const [amount, setAmount] = React.useState("");
  const [paidOn, setPaidOn] = React.useState(hariIni());
  const [notes, setNotes] = React.useState("");
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const remaining = debtRemaining(debt);
  const progress = Math.round(debtPaidPct(debt) * 100);
  const parsed = parseMoneyInput(amount);
  const maxDisplay = roundForCurrency(fromBase(remaining), currency);
  const afterPayment = Math.max(remaining - toBase(parsed), 0);
  const afterProgress = Math.round(
    Math.min(
      ((Number(debt.paid_amount) + toBase(parsed)) / Number(debt.amount)) * 100,
      100,
    ),
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (parsed <= 0) {
      toast.error("Nominal pembayaran harus lebih dari 0");
      return;
    }

    if (toBase(parsed) > remaining) {
      toast.error("Nominal pembayaran melebihi sisa hutang/tagihan");
      return;
    }

    run(async () => {
      const res = await payDebt({
        debtId: debt.id,
        amount: toBase(parsed),
        paidOn,
        notes,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success("Pembayaran hutang/tagihan berhasil dicatat");
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{debt.counterparty}</span>
          <span className="font-semibold text-amber-600 dark:text-amber-400">
            {progress}% terbayar
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-amber-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            Terbayar {format(Number(debt.paid_amount))} dari{" "}
            {format(Number(debt.amount))}
          </span>
          <span>Sisa {format(remaining)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-payment-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          Nominal Pembayaran ({currency})
        </Label>
        <MoneyInput
          id="debt-payment-amount"
          value={amount}
          onValueChange={setAmount}
          max={maxDisplay}
          disabled={isPending}
          required
          autoFocus
        />
        <p className="text-xs text-muted-foreground">
          Maksimal {format(remaining)}. Nominal otomatis disesuaikan dengan sisa
          hutang/tagihan.
        </p>
        {parsed > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            Setara {formatIdr(toBase(parsed))}
          </p>
        )}
        {parsed > 0 && (
          <p className="text-xs text-muted-foreground">
            Setelah pembayaran: sisa {format(afterPayment)} ·{" "}
            {afterProgress}% terbayar
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Pembayaran otomatis masuk kategori Hutang/Tagihan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="debt-payment-date"
            className="text-xs font-medium text-muted-foreground"
          >
            Tanggal Pembayaran
          </Label>
          <Input
            id="debt-payment-date"
            type="date"
            value={paidOn}
            onChange={(event) => setPaidOn(event.target.value)}
            disabled={isPending}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="debt-payment-notes"
            className="text-xs font-medium text-muted-foreground"
          >
            Catatan (Opsional)
          </Label>
          <Input
            id="debt-payment-notes"
            maxLength={500}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            disabled={isPending}
            placeholder="mis. cicilan pertama"
          />
        </div>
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
          Simpan Pembayaran
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function DebtPaymentDialog({
  open,
  onOpenChange,
  debt,
}: DebtPaymentDialogProps) {
  if (!debt) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bayar Hutang/Tagihan</DialogTitle>
          <DialogDescription>
            Catat pembayaran sebagian atau pelunasan hutang/tagihan ini.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <PaymentFormContent
            key={debt.id}
            debt={debt}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
