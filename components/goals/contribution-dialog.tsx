"use client";
import { GuardedDialog as Dialog } from "@/components/ui/guarded-dialog";

import * as React from "react";
import Link from "next/link";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import { MoneyInput, parseMoneyInput } from "@/components/ui/money-input";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { contributeToGoal } from "@/lib/actions/goals";
import type { GoalWithProgress } from "@/lib/data";
import type { SavingsAccountBalance } from "@/lib/types";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { bulanIni, hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface ContributionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: GoalWithProgress | null;
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
}

function ContributionFormContent({
  goal,
  savingsAccounts,
  netAvailable,
  onClose,
}: {
  goal: GoalWithProgress;
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const [amount, setAmount] = React.useState("");
  const [contributedOn, setContributedOn] = React.useState(hariIni());
  const [accountId, setAccountId] = React.useState(
    goal.savings_account_id &&
      savingsAccounts.some((account) => account.id === goal.savings_account_id)
      ? goal.savings_account_id
      : (savingsAccounts[0]?.id ?? ""),
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();
  const isCurrentMonth = contributedOn.slice(0, 7) === bulanIni();

  const target = Number(goal.target_amount);
  const saved = Number(goal.saved);
  const remaining = Math.max(target - saved, 0);
  const progress = target > 0 ? Math.min((saved / target) * 100, 100) : 0;
  const parsedAmount = parseMoneyInput(amount);
  const amountBase = toBase(parsedAmount);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (parsedAmount <= 0) {
      toast.error(t.goalDepositPositive);
      return;
    }

    if (!contributedOn) {
      toast.error(t.chooseContributionDate);
      return;
    }

    if (!accountId) {
      toast.error(t.chooseSavingsAccount);
      return;
    }

    if (isCurrentMonth && amountBase > netAvailable) {
      toast.error(t.depositExceeds);
      return;
    }

    run(async () => {
      const res = await contributeToGoal({
        goalId: goal.id,
        amount: amountBase,
        contributedOn,
        savingsAccountId: accountId,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(t.goalDepositRecordedToast);
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{goal.name}</span>
          <span className="font-semibold text-brand">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {format(saved)} {t.of} {format(target)}
          </span>
          <span>{t.remainingLabel} {format(remaining)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="contribution-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.contributionAmount}
        </Label>
        <MoneyInput
          id="contribution-amount"
          value={amount}
          onValueChange={setAmount}
          max={
            isCurrentMonth
              ? roundForCurrency(fromBase(Math.max(netAvailable, 0)), currency)
              : undefined
          }
          required
          disabled={isPending}
          autoFocus
        />
        {parsedAmount > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            {t.equivalentTo} {formatIdr(amountBase)}
          </p>
        )}
        {isCurrentMonth && (
          <p
            className={
              netAvailable > 0
                ? "text-xs text-muted-foreground"
                : "text-xs text-warning "
            }
          >
            {netAvailable > 0
              ? `${t.netCashFlowThisMonth} ${format(netAvailable)}. ${t.depositNotExceed}`
              : t.noCashFlowForDeposit}
          </p>
        )}
        {amountBase > remaining && remaining > 0 && (
          <p className="text-xs text-warning ">
            {t.goalDepositExceedsRemaining}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="contribution-date"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.contributionDate}
          </Label>
          <DateField
            id="contribution-date"
            value={contributedOn}
            onChange={setContributedOn}
            disabled={isPending}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {t.destinationAccount}
          </Label>
          {savingsAccounts.length === 0 ? (
            <div className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
              <Link
                href="/tabungan"
                className="font-medium text-brand hover:underline"
              >
                {t.createAccountFirst}
              </Link>{" "}
              {t.goalDepositRecordedSuffix}
            </div>
          ) : (
            <Select
              items={savingsAccounts.map((account) => ({
                value: account.id,
                label: account.name,
              }))}
              value={accountId || null}
              onValueChange={(next) => setAccountId((next as string) ?? "")}
              disabled={isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.chooseAccount} />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} side="bottom">
                {savingsAccounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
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
          disabled={savingsAccounts.length === 0}
        >
          {t.saveGoalDeposit}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function ContributionDialog({
  open,
  onOpenChange,
  goal,
  savingsAccounts,
  netAvailable,
}: ContributionDialogProps) {
  const { t } = useI18n();
  if (!goal) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.contributionTitle}</DialogTitle>
          <DialogDescription>
            {t.contributionDescBefore} {goal.name}. {t.contributionDescAfter}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ContributionFormContent
            key={goal.id}
            goal={goal}
            savingsAccounts={savingsAccounts}
            netAvailable={netAvailable}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
