"use client";
import { GuardedDialog as Dialog } from "@/components/ui/guarded-dialog";

import * as React from "react";
import Link from "next/link";
import { isBefore, parseISO } from "date-fns";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createGoal, updateGoal } from "@/lib/actions/goals";
import type { GoalWithProgress } from "@/lib/data";
import type { SavingsAccountBalance } from "@/lib/types";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface GoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: GoalWithProgress | null;
  savingsAccounts: SavingsAccountBalance[];
}

function GoalFormContent({
  initialData,
  savingsAccounts,
  onClose,
}: {
  initialData?: GoalWithProgress | null;
  savingsAccounts: SavingsAccountBalance[];
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [targetAmount, setTargetAmount] = React.useState(() =>
    initialData
      ? String(
          roundForCurrency(
            fromBase(Number(initialData.target_amount)),
            currency,
          ),
        )
      : "",
  );
  const [deadline, setDeadline] = React.useState(initialData?.deadline ?? "");
  const [accountId, setAccountId] = React.useState(
    initialData?.savings_account_id &&
      savingsAccounts.some(
        (account) => account.id === initialData.savings_account_id,
      )
      ? initialData.savings_account_id
      : (savingsAccounts[0]?.id ?? ""),
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsedTarget = parseMoneyInput(targetAmount);
  const targetBase = toBase(parsedTarget);
  const deadlinePast =
    Boolean(deadline) &&
    isBefore(parseISO(deadline), parseISO(hariIni()));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error(t.goalNameRequired);
      return;
    }

    if (parsedTarget <= 0) {
      toast.error(t.goalAmountPositive);
      return;
    }

    run(async () => {
      const payload = {
        name: name.trim(),
        targetAmount: targetBase,
        deadline: deadline || "",
        savingsAccountId: accountId,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateGoal(initialData.id, payload)
          : await createGoal(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(isEditing ? t.goalUpdated : t.goalCreated);
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="goal-name"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.goalName}
        </Label>
        <Input
          id="goal-name"
          maxLength={80}
          placeholder={t.goalNamePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          disabled={isPending}
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="goal-target"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.goalAmount}
          </Label>
          <MoneyInput
            id="goal-target"
            value={targetAmount}
            onValueChange={setTargetAmount}
            required
            disabled={isPending}
          />
          {parsedTarget > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              {t.equivalentTo} {formatIdr(targetBase)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="goal-deadline"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.goalDeadlineOptional}
          </Label>
          <DateField
            id="goal-deadline"
            value={deadline}
            onChange={setDeadline}
            disabled={isPending}
            clearable
            clearLabel={t.clearDate}
          />
        </div>
      </div>

      {deadlinePast && (
        <p className="text-xs text-warning ">
          {t.deadlinePastWarning}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.goalAccount}
        </Label>
        {savingsAccounts.length === 0 ? (
          <div className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            {t.noSavingsAccount}{" "}
            <Link href="/tabungan" className="font-medium text-brand hover:underline">
              {t.createAccountFirstLink}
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
          {isEditing ? t.saveChangesExisting : t.createGoal}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function GoalDialog({
  open,
  onOpenChange,
  initialData,
  savingsAccounts,
}: GoalDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editGoalTitle : t.addGoalTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t.editGoalDesc : t.addGoalDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <GoalFormContent
            key={initialData?.id ?? "new-goal"}
            initialData={initialData}
            savingsAccounts={savingsAccounts}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
