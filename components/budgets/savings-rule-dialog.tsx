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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createSavingsRule,
  updateSavingsRule,
} from "@/lib/actions/savings-rules";
import {
  savingsAllocationExceeds,
  savingsRulePercentTotal,
  savingsTarget,
} from "@/lib/analytics";
import { formatPercent } from "@/lib/format";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { savingsAccountTypeLabel } from "@/lib/savings-labels";
import { useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { SavingsRuleWithAccount } from "@/lib/data";
import type { SavingsAccount } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface SavingsRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Array<Pick<SavingsAccount, "id" | "name" | "account_type" | "color">>;
  rules: SavingsRuleWithAccount[];
  incomeBase: number;
  budgetTotal: number;
  month: string;
  initialData?: SavingsRuleWithAccount | null;
}

function SavingsRuleFormContent({
  accounts,
  rules,
  incomeBase,
  budgetTotal,
  month,
  initialData,
  onClose,
}: {
  accounts: Array<Pick<SavingsAccount, "id" | "name" | "account_type" | "color">>;
  rules: SavingsRuleWithAccount[];
  incomeBase: number;
  budgetTotal: number;
  month: string;
  initialData?: SavingsRuleWithAccount | null;
  onClose: () => void;
}) {
  const { locale, t } = useI18n();
  const { format } = useCurrency();
  const isEditing = Boolean(initialData);
  const { isPending, run } = useSubmitGuard();

  const [accountId, setAccountId] = React.useState(
    initialData?.account_id ?? accounts[0]?.id ?? "",
  );
  const [percent, setPercent] = React.useState(
    initialData ? String(initialData.percent) : "",
  );
  const [autoDeposit, setAutoDeposit] = React.useState(
    initialData?.auto_deposit ?? true,
  );

  const parsedPercent = Number(percent);
  const valid = parsedPercent > 0 && parsedPercent <= 100;
  const target = valid ? savingsTarget(parsedPercent, incomeBase) : 0;
  const countsTowardCap = initialData ? initialData.is_active : true;
  const otherPercent = savingsRulePercentTotal(
    rules.map((rule) => ({
      id: rule.id,
      percent: rule.percent,
      is_active: rule.is_active,
      account_archived: rule.account.is_archived,
    })),
    initialData?.id,
  );
  const expensePercent =
    incomeBase > 0 ? (budgetTotal / incomeBase) * 100 : 0;
  const availablePercent = Math.max(
    100 - otherPercent - expensePercent,
    0,
  );
  const over =
    countsTowardCap &&
    valid &&
    incomeBase > 0 &&
    savingsAllocationExceeds(
      budgetTotal,
      otherPercent + parsedPercent,
      incomeBase,
    );
  const percentError = percent !== "" && (!valid || over);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isEditing && !accountId) {
      toast.error(t.savingsRuleNoAccounts);
      return;
    }
    if (!valid) {
      toast.error(t.savingsRulePercentRange);
      return;
    }
    if (over) {
      toast.error(t.savingsRuleOverPercent);
      return;
    }

    run(async () => {
      const payload = {
        accountId: isEditing ? initialData!.account_id : accountId,
        percent: parsedPercent,
        autoDeposit,
      };

      const res =
        isEditing && initialData
          ? await updateSavingsRule(initialData.id, payload, month)
          : await createSavingsRule(payload, month);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(
        isEditing ? t.savingsRuleUpdated : t.savingsRuleAdded,
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.savingsRuleAccount}
        </Label>
        {isEditing && initialData ? (
          <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-2">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: initialData.account.color }}
            />
            <span className="text-sm font-medium text-foreground">
              {initialData.account.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {savingsAccountTypeLabel(
                initialData.account.account_type,
                locale,
              )}
            </span>
          </div>
        ) : (
          <Select
            items={accounts.map((account) => ({
              value: account.id,
              label: `${account.name} · ${savingsAccountTypeLabel(
                account.account_type,
                locale,
              )}`,
            }))}
            value={accountId}
            onValueChange={(next) => setAccountId(next ?? "")}
            disabled={isPending}
          >
            <SelectTrigger
              className="w-full"
              aria-label={t.savingsRuleAccount}
              autoFocus
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name} ·{" "}
                  {savingsAccountTypeLabel(account.account_type, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="savings-rule-percent"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.savingsRulePercent}
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id="savings-rule-percent"
            type="number"
            inputMode="decimal"
            min={0.01}
            max={100}
            step="0.01"
            value={percent}
            onChange={(event) => setPercent(event.target.value)}
            disabled={isPending}
            required
            autoFocus={isEditing}
            aria-invalid={percentError}
            aria-describedby="savings-rule-percent-hint"
            className="text-right tabular-nums"
          />
          <span className="text-sm font-medium text-muted-foreground">%</span>
        </div>
        <p
          id="savings-rule-percent-hint"
          className="text-xs text-muted-foreground"
        >
          {t.savingsRulePercentHint} · {t.savingsRuleRemainingPercent}:{" "}
          {formatPercent(availablePercent, locale)}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {t.savingsRuleExpenseShare}:{" "}
          {formatPercent(expensePercent, locale)} ·{" "}
          {t.savingsRuleSavingsShare}:{" "}
          {formatPercent(otherPercent, locale)}
        </p>
        {over ? (
          <p className="text-xs font-medium text-negative">
            {t.savingsRuleOverPercent}
          </p>
        ) : null}
      </div>

      <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">
            {t.savingsRuleIncomePreview}
          </span>
          <span className="font-semibold tabular-nums text-foreground">
            {format(target)}
          </span>
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2">
        <div className="min-w-0">
          <p
            id="savings-rule-auto-label"
            className="text-xs font-medium text-foreground"
          >
            {t.savingsRuleAuto}
          </p>
          <p
            id="savings-rule-auto-hint"
            className="mt-0.5 text-[11px] text-muted-foreground"
          >
            {t.savingsRuleAutoHint}
          </p>
        </div>
        <Switch
          checked={autoDeposit}
          onCheckedChange={setAutoDeposit}
          disabled={isPending}
          aria-labelledby="savings-rule-auto-label"
          aria-describedby="savings-rule-auto-hint"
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
          {isEditing ? t.saveChangesExisting : t.savingsRuleAdd}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function SavingsRuleDialog({
  open,
  onOpenChange,
  accounts,
  rules,
  incomeBase,
  budgetTotal,
  month,
  initialData,
}: SavingsRuleDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.savingsRuleEditTitle : t.savingsRuleAddTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t.savingsRuleEditDesc : t.savingsRuleAddDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <SavingsRuleFormContent
            key={initialData?.id ?? "new-savings-rule"}
            accounts={accounts}
            rules={rules}
            incomeBase={incomeBase}
            budgetTotal={budgetTotal}
            month={month}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
