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
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { debtPaidPct, debtRemaining } from "@/lib/analytics";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Debt } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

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
  const { t } = useI18n();
  const [amount, setAmount] = React.useState(() =>
    String(roundForCurrency(fromBase(debtRemaining(debt)), currency)),
  );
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
      toast.error(t.paymentAmountPositive);
      return;
    }

    if (toBase(parsed) > remaining) {
      toast.error(t.paymentExceedsRemaining);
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
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(t.paymentRecorded);
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{debt.counterparty}</span>
          <span className="font-semibold text-warning ">
            {progress}% {t.paidSuffix}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-warning transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {t.paidAmount} {format(Number(debt.paid_amount))} {t.of}{" "}
            {format(Number(debt.amount))}
          </span>
          <span>{t.remainingLabel} {format(remaining)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-payment-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.paymentAmount} ({currency})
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
          {t.maxPayment} {format(remaining)}. {t.maxPaymentHint}
        </p>
        {parsed > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            {t.equivalentTo} {formatIdr(toBase(parsed))}
          </p>
        )}
        {parsed > 0 && (
          <p className="text-xs text-muted-foreground">
            {t.afterPayment}: {t.remainingLabel} {format(afterPayment)} ·{" "}
            {afterProgress}% {t.paidSuffix}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {t.debtPaymentCategoryNote}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="debt-payment-date"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.paymentDate}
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
            {t.notesOptional}
          </Label>
          <Input
            id="debt-payment-notes"
            maxLength={500}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            disabled={isPending}
            placeholder={t.paymentNotesPlaceholder}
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
          {t.cancel}
        </Button>
        <SubmitButton pending={isPending} pendingText={t.saving}>
          {t.savePayment}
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
  const { t } = useI18n();
  if (!debt) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.payDebt}</DialogTitle>
          <DialogDescription>
            {t.payDebtDesc}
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
