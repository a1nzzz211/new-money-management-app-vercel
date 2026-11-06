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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createSavingsAccount,
  updateSavingsAccount,
} from "@/lib/actions/savings";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import {
  SAVINGS_ACCOUNT_TYPE_ORDER,
  savingsAccountTypeLabel,
} from "@/lib/savings-labels";
import { CATEGORY_COLORS } from "@/lib/validation";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type {
  SavingsAccountBalance,
  SavingsAccountType,
} from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { cn } from "@/lib/utils";

interface SavingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: SavingsAccountBalance | null;
}

function SavingsFormContent({
  initialData,
  onClose,
}: {
  initialData?: SavingsAccountBalance | null;
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
  const { locale, t } = useI18n();
  const isEditing = Boolean(initialData);

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [accountType, setAccountType] = React.useState<SavingsAccountType>(
    initialData?.account_type ?? "bank",
  );
  const [openingBalance, setOpeningBalance] = React.useState(() =>
    initialData
      ? String(
          roundForCurrency(
            fromBase(Number(initialData.opening_balance)),
            currency,
          ),
        )
      : "",
  );
  const [color, setColor] = React.useState(initialData?.color ?? "#3b82f6");
  const [notes, setNotes] = React.useState(initialData?.notes ?? "");
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsedOpening = parseMoneyInput(openingBalance);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error(t.accountNameRequired);
      return;
    }

    run(async () => {
      const payload = {
        name: name.trim(),
        accountType,
        openingBalance: toBase(parsedOpening),
        color,
        notes,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateSavingsAccount(initialData.id, payload)
          : await createSavingsAccount(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(isEditing ? t.accountUpdated : t.accountCreated);
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="savings-name"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.accountName}
        </Label>
        <Input
          id="savings-name"
          maxLength={80}
          placeholder={t.accountNamePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={isPending}
          required
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {t.accountType}
          </Label>
          <Select
            items={SAVINGS_ACCOUNT_TYPE_ORDER.map((type) => ({
              value: type,
              label: savingsAccountTypeLabel(type, locale),
            }))}
            value={accountType}
            onValueChange={(next) =>
              setAccountType((next as SavingsAccountType) ?? "bank")
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              {SAVINGS_ACCOUNT_TYPE_ORDER.map((type) => (
                <SelectItem key={type} value={type}>
                  {savingsAccountTypeLabel(type, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="savings-opening"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.openingBalance} ({currency})
          </Label>
          <MoneyInput
            id="savings-opening"
            value={openingBalance}
            onValueChange={setOpeningBalance}
            disabled={isPending}
          />
          {parsedOpening > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              {t.equivalentTo} {formatIdr(toBase(parsedOpening))}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.color}
        </Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`${t.color} ${option}`}
              aria-pressed={color === option}
              onClick={() => setColor(option)}
              disabled={isPending}
              className={cn(
                "size-6 rounded-full border-2 transition-transform",
                color === option
                  ? "scale-110 border-foreground"
                  : "border-transparent",
              )}
              style={{ backgroundColor: option }}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="savings-notes"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.notesOptional}
        </Label>
        <Input
          id="savings-notes"
          maxLength={500}
          placeholder={t.accountNotesPlaceholder}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          disabled={isPending}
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
          {isEditing ? t.saveChangesExisting : t.createAccount}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function SavingsDialog({
  open,
  onOpenChange,
  initialData,
}: SavingsDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editAccountTitle : t.addAccountTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t.editAccountDesc : t.addAccountDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <SavingsFormContent
            key={initialData?.id ?? "new-savings"}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
