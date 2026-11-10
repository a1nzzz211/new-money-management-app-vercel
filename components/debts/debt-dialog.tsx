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
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Debt, DebtDirection } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface DebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Debt | null;
  defaultDirection?: DebtDirection;
}

function DebtFormContent({
  initialData,
  defaultDirection = "payable",
  onClose,
}: {
  initialData?: Debt | null;
  defaultDirection?: DebtDirection;
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  const [counterparty, setCounterparty] = React.useState(
    initialData?.counterparty ?? "",
  );
  const [direction, setDirection] = React.useState<DebtDirection>(
    initialData?.direction ?? defaultDirection,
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
      toast.error(t.counterpartyRequired);
      return;
    }

    if (parsedAmount <= 0) {
      toast.error(t.debtAmountPositive);
      return;
    }

    if (!dueDate) {
      toast.error(t.dueDateRequired);
      return;
    }

    run(async () => {
      const payload = {
        direction,
        counterparty: counterparty.trim(),
        amount: toBase(parsedAmount),
        dueDate,
        notes,
        cashIn: direction === "payable" ? cashIn : false,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateDebt(initialData.id, payload)
          : await createDebt(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing ? t.debtUpdated : t.debtAdded,
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      {!isEditing && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {t.debtDirectionLabel}
          </Label>
          <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setDirection("payable")}
              disabled={isPending}
              className={`rounded-md px-2.5 py-1.5 transition-all ${
                direction === "payable"
                  ? "bg-card font-semibold text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.debtPayable}
            </button>
            <button
              type="button"
              onClick={() => setDirection("receivable")}
              disabled={isPending}
              className={`rounded-md px-2.5 py-1.5 transition-all ${
                direction === "receivable"
                  ? "bg-card font-semibold text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.debtReceivable}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {direction === "receivable"
              ? t.debtReceivableDesc
              : t.debtPayableDesc}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-counterparty"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.counterparty}
        </Label>
        <Input
          id="debt-counterparty"
          maxLength={120}
          placeholder={t.counterpartyPlaceholderLong}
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
            {t.debtAmount} ({currency})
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
              {t.equivalentTo} {formatIdr(toBase(parsedAmount))}
            </p>
          )}
          {isEditing && Number(initialData?.paid_amount ?? 0) > 0 && (
            <p className="text-xs text-muted-foreground">
              {t.paidAmount}{" "}
              {formatIdr(Number(initialData?.paid_amount ?? 0))}.{" "}
              {t.alreadyPaidNote}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="debt-due-date"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.dueDate}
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

      {!isEditing && direction === "payable" && (
        <label className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
          <input
            type="checkbox"
            checked={cashIn}
            onChange={(event) => setCashIn(event.target.checked)}
            disabled={isPending}
            className="mt-0.5 size-3.5 accent-brand"
          />
          <span>
            <span className="font-medium text-foreground">
              {t.cashIn}
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              {t.cashInFullDesc}
            </span>
          </span>
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="debt-notes"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.notesOptional}
        </Label>
        <textarea
          id="debt-notes"
          rows={3}
          maxLength={500}
          placeholder={t.debtNotesPlaceholderLong}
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
          {t.cancel}
        </Button>
        <SubmitButton pending={isPending} pendingText={t.saving}>
          {isEditing ? t.saveChangesExisting : t.saveDebt}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function DebtDialog({
  open,
  onOpenChange,
  initialData,
  defaultDirection = "payable",
}: DebtDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editDebtTitle : t.addDebtTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t.editDebtDesc : t.addDebtDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DebtFormContent
            key={initialData?.id ?? `new-debt-${defaultDirection}`}
            initialData={initialData}
            defaultDirection={defaultDirection}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
