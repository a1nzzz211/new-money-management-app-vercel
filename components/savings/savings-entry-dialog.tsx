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
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import { MoneyInput, parseMoneyInput } from "@/components/ui/money-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { recordSavingsEntry } from "@/lib/actions/savings";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { bulanIni, hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { SavingsAccountBalance, SavingsFlow } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface SavingsEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: SavingsAccountBalance | null;
  flow: SavingsFlow;
  netAvailable: number;
}

function EntryFormContent({
  account,
  flow,
  netAvailable,
  onClose,
}: {
  account: SavingsAccountBalance;
  flow: SavingsFlow;
  netAvailable: number;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const [amount, setAmount] = React.useState("");
  const [occurredOn, setOccurredOn] = React.useState(hariIni());
  const [description, setDescription] = React.useState("");
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();
  const isCurrentMonth = occurredOn.slice(0, 7) === bulanIni();

  const parsed = parseMoneyInput(amount);
  const max =
    flow === "withdrawal"
      ? roundForCurrency(fromBase(account.balance), currency)
      : isCurrentMonth
        ? roundForCurrency(fromBase(Math.max(netAvailable, 0)), currency)
        : undefined;
  const remainingAfterDeposit = Math.max(netAvailable - toBase(parsed), 0);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (parsed <= 0) {
      toast.error(t.amountMustBePositive);
      return;
    }

    if (flow === "withdrawal" && toBase(parsed) > account.balance) {
      toast.error(t.withdrawalExceeds);
      return;
    }

    if (isCurrentMonth && flow === "deposit" && toBase(parsed) > netAvailable) {
      toast.error(t.depositExceeds);
      return;
    }

    run(async () => {
      const res = await recordSavingsEntry({
        accountId: account.id,
        amount: toBase(parsed),
        flow,
        occurredOn,
        description,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        flow === "deposit" ? t.depositRecorded : t.withdrawalRecorded,
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-foreground">{account.name}</span>
          <span className="font-semibold text-info ">
            {format(account.balance)}
          </span>
        </div>
        <p className="text-muted-foreground">
          {flow === "deposit" ? t.depositFlowDesc : t.withdrawFlowDesc}
        </p>
      </div>

      {flow === "deposit" && isCurrentMonth && (
        <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              {t.availableNetCashFlow}
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {format(Math.max(netAvailable, 0))}
            </span>
          </div>
          {parsed > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                {t.remainingAfterDeposit}
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {format(remainingAfterDeposit)}
              </span>
            </div>
          )}
          {netAvailable <= 0 && (
            <p className="text-warning ">
              {t.noCashFlowForDeposit}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="savings-entry-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.amountLabel}
        </Label>
        <MoneyInput
          id="savings-entry-amount"
          value={amount}
          onValueChange={setAmount}
          max={max}
          disabled={isPending}
          required
          autoFocus
        />
        {flow === "withdrawal" ? (
          <p className="text-xs text-muted-foreground">
            {t.maxPayment} {format(account.balance)}.{" "}
            {t.autoAdjustedToBalance}
          </p>
        ) : isCurrentMonth ? (
          <p className="text-xs text-muted-foreground">
            {t.maxPayment} {format(Math.max(netAvailable, 0))}.{" "}
            {t.depositNotExceed}
          </p>
        ) : null}
        {parsed > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            {t.equivalentTo} {formatIdr(toBase(parsed))}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="savings-entry-date"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.dateLabel}
          </Label>
          <DateField
            id="savings-entry-date"
            value={occurredOn}
            onChange={setOccurredOn}
            disabled={isPending}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="savings-entry-note"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.notesOptional}
          </Label>
          <Input
            id="savings-entry-note"
            maxLength={200}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={isPending}
            placeholder={t.entryNotePlaceholder}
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
        <SubmitButton
          pending={isPending}
          pendingText={t.saving}
          disabled={flow === "deposit" && isCurrentMonth && netAvailable <= 0}
        >
          {flow === "deposit" ? t.saveDeposit : t.saveWithdrawal}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function SavingsEntryDialog({
  open,
  onOpenChange,
  account,
  flow,
  netAvailable,
}: SavingsEntryDialogProps) {
  const { t } = useI18n();
  if (!account) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {flow === "deposit" ? t.depositToSavings : t.withdrawFromSavings}
          </DialogTitle>
          <DialogDescription>
            {flow === "deposit"
              ? t.depositEntryDesc
              : t.withdrawEntryDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <EntryFormContent
            key={`${account.id}-${flow}`}
            account={account}
            flow={flow}
            netAvailable={netAvailable}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
