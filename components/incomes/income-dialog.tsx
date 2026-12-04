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
import { MonthField } from "@/components/ui/month-field";
import { Label } from "@/components/ui/label";
import { MoneyInput, parseMoneyInput } from "@/components/ui/money-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CategorySelect } from "@/components/shared/category-select";
import {
  createMonthlyIncome,
  updateMonthlyIncome,
} from "@/lib/actions/incomes";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { bulanIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Category, MonthlyIncome } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface IncomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  initialData?: MonthlyIncome | null;
  kind?: "income" | "expense";
}

function IncomeFormContent({
  categories,
  initialData,
  kind = "income",
  onClose,
}: {
  categories: Category[];
  initialData?: MonthlyIncome | null;
  kind?: "income" | "expense";
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const isEditing = Boolean(initialData);
  const isBill = kind === "expense";
  const availableCategories = React.useMemo(
    () => categories.filter((category) => category.kind === kind),
    [categories, kind],
  );

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [amount, setAmount] = React.useState(() =>
    initialData
      ? String(
          roundForCurrency(fromBase(Number(initialData.amount)), currency),
        )
      : "",
  );
  const [categoryId, setCategoryId] = React.useState(
    initialData?.category_id ?? availableCategories[0]?.id ?? "",
  );
  const [dayOfMonth, setDayOfMonth] = React.useState(
    String(initialData?.day_of_month ?? 1),
  );
  const [startMonth, setStartMonth] = React.useState(
    initialData?.start_month.slice(0, 7) ?? bulanIni(),
  );
  const [endMonth, setEndMonth] = React.useState(
    initialData?.end_month?.slice(0, 7) ?? "",
  );
  const [isActive, setIsActive] = React.useState(
    initialData?.is_active ?? true,
  );
  const [autoPost, setAutoPost] = React.useState(
    initialData?.auto_post ?? true,
  );
  const [notes, setNotes] = React.useState(initialData?.notes ?? "");
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsedAmount = parseMoneyInput(amount);
  const day = Number(dayOfMonth);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error(isBill ? t.billNameRequired : t.incomeNameRequired);
      return;
    }
    if (parsedAmount <= 0) {
      toast.error(isBill ? t.billAmountPositive : t.incomeAmountPositive);
      return;
    }
    if (!categoryId) {
      toast.error(isBill ? t.chooseBillCategory : t.chooseIncomeCategory);
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      toast.error(t.incomeDayRange);
      return;
    }
    if (!startMonth) {
      toast.error(t.chooseStartMonth);
      return;
    }
    if (endMonth && endMonth < startMonth) {
      toast.error(t.endBeforeStart);
      return;
    }

    run(async () => {
      const payload = {
        kind,
        name: name.trim(),
        amount: toBase(parsedAmount),
        categoryId,
        dayOfMonth: day,
        startMonth,
        endMonth,
        isActive,
        autoPost,
        notes,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateMonthlyIncome(initialData.id, payload)
          : await createMonthlyIncome(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? isBill
            ? t.billUpdated
            : t.incomeUpdated
          : isBill
            ? t.billCreated
            : t.incomeCreated,
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      {isEditing && (
        <p className="rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
          {t.scheduleChangeNote}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="income-name"
          className="text-xs font-medium text-muted-foreground"
        >
          {isBill ? t.billName : t.incomeName}
        </Label>
        <Input
          id="income-name"
          maxLength={120}
          placeholder={isBill ? t.billNamePlaceholder : t.incomeNamePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={isPending}
          required
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-amount"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.amountLabel}
          </Label>
          <MoneyInput
            id="income-amount"
            value={amount}
            onValueChange={setAmount}
            disabled={isPending}
            required
          />
          {parsedAmount > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              {t.equivalentTo} {formatIdr(toBase(parsedAmount))}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {t.categoryLabel}
          </Label>
          <CategorySelect
            categories={availableCategories}
            value={categoryId}
            onValueChange={setCategoryId}
            kind={kind}
            disabled={isPending}
            manageHref="/pengaturan#kategori"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-day"
            className="text-xs font-medium text-muted-foreground"
          >
            {isBill ? t.billDay : t.incomeDay}
          </Label>
          <Input
            id="income-day"
            type="number"
            min={1}
            max={31}
            value={dayOfMonth}
            onChange={(event) => setDayOfMonth(event.target.value)}
            disabled={isPending}
          />
          {Number(dayOfMonth) > 28 ? (
            <p className="text-[11px] text-muted-foreground">
              {t.dayClampHint}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-start"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.startMonth}
          </Label>
          <MonthField
            id="income-start"
            value={startMonth}
            onChange={setStartMonth}
            disabled={isPending}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-end"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.endMonth}
          </Label>
          <MonthField
            id="income-end"
            value={endMonth}
            onChange={setEndMonth}
            disabled={isPending}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            disabled={isPending}
            className="size-3.5 accent-emerald-600"
          />
          <span className="font-medium text-foreground">{t.scheduleActive}</span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={autoPost}
            onChange={(event) => setAutoPost(event.target.checked)}
            disabled={isPending}
            className="mt-0.5 size-3.5 accent-emerald-600"
          />
          <span>
            <span className="font-medium text-foreground">
              {t.autoPost}
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              {t.autoPostDesc}
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="income-notes"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.notesOptional}
        </Label>
        <Input
          id="income-notes"
          maxLength={500}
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
          {isEditing
            ? t.saveChangesExisting
            : isBill
              ? t.saveBill
              : t.saveIncome}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function IncomeDialog({
  open,
  onOpenChange,
  categories,
  initialData,
  kind = "income",
}: IncomeDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);
  const isBill = kind === "expense";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? isBill
                ? t.editMonthlyBill
                : t.editMonthlyIncome
              : isBill
                ? t.addMonthlyBill
                : t.addMonthlyIncome}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? isBill
                ? t.editBillDesc
                : t.editIncomeDesc
              : isBill
                ? t.addBillDesc
                : t.addIncomeDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <IncomeFormContent
            key={initialData?.id ?? `new-${kind}`}
            categories={categories}
            initialData={initialData}
            kind={kind}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
