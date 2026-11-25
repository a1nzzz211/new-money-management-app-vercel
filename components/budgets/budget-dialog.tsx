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
import { CategoryName } from "@/components/shared/category-name";
import { CategorySelect } from "@/components/shared/category-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createBudget, updateBudget } from "@/lib/actions/budgets";
import { budgetAllocation, effectiveBudgetLimit } from "@/lib/analytics";
import type { BudgetWithCategory } from "@/lib/data";
import type { BudgetLimitMode, BudgetMode, Category } from "@/lib/types";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { namaBulan } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface BudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  categories: Category[];
  existingBudgets: BudgetWithCategory[];
  incomeBase: number;
  savingsAmount: number;
  initialData?: BudgetWithCategory | null;
}

function BudgetFormContent({
  month,
  categories,
  existingBudgets,
  incomeBase,
  savingsAmount,
  initialData,
  onClose,
}: {
  month: string;
  categories: Category[];
  existingBudgets: BudgetWithCategory[];
  incomeBase: number;
  savingsAmount: number;
  initialData?: BudgetWithCategory | null;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { locale, t } = useI18n();
  const isEditing = Boolean(initialData);

  const availableCategories = React.useMemo(() => {
    if (isEditing) return categories;
    const usedIds = new Set(existingBudgets.map((b) => b.category_id));
    return categories.filter((category) => !usedIds.has(category.id));
  }, [categories, existingBudgets, isEditing]);

  const [categoryId, setCategoryId] = React.useState(
    initialData?.category_id ?? availableCategories[0]?.id ?? "",
  );
  const [limitMode, setLimitMode] = React.useState<BudgetLimitMode>(
    initialData?.limit_mode ?? "fixed",
  );
  const [limitAmount, setLimitAmount] = React.useState(() =>
    initialData?.limit_amount
      ? String(
          roundForCurrency(
            fromBase(Number(initialData.limit_amount)),
            currency,
          ),
        )
      : "",
  );
  const [limitPercent, setLimitPercent] = React.useState(
    initialData?.limit_percent ? String(initialData.limit_percent) : "",
  );
  const [enforcement, setEnforcement] = React.useState<"inherit" | BudgetMode>(
    initialData?.enforcement ?? "inherit",
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsedAmount = parseMoneyInput(limitAmount);
  const parsedPercent = Number(limitPercent);
  const percentNominal =
    incomeBase > 0 && parsedPercent > 0
      ? (incomeBase * parsedPercent) / 100
      : 0;
  const monthLabel = namaBulan(
    isEditing && initialData ? initialData.month.slice(0, 7) : month,
    locale,
  );

  // Allocation excludes the current budget while editing, so the user can
  // raise its limit by exactly the amount that is still unassigned.
  const allocation = budgetAllocation(
    existingBudgets,
    incomeBase,
    initialData?.id,
    savingsAmount,
  );
  const candidateLimit =
    limitMode === "percent" ? percentNominal : toBase(parsedAmount);
  const currentLimit = initialData
    ? effectiveBudgetLimit(initialData, incomeBase)
    : 0;
  const exceedsAllocation =
    incomeBase > 0 &&
    candidateLimit > 0 &&
    allocation.allocated + candidateLimit > incomeBase + 0.01;
  // Legacy data may already exceed income; allow reducing it but not raising it.
  const blockedByAllocation =
    exceedsAllocation &&
    (!initialData || candidateLimit > currentLimit + 0.01);
  const blockedByMissingIncome =
    incomeBase <= 0 &&
    (!initialData || candidateLimit > currentLimit + 0.01);
  const remainingAfterAllocation = Math.max(
    allocation.remaining - candidateLimit,
    0,
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isEditing && !categoryId) {
      toast.error(t.chooseExpenseCategory);
      return;
    }

    if (limitMode === "fixed" && parsedAmount <= 0) {
      toast.error(t.budgetAmountPositive);
      return;
    }

    if (limitMode === "percent") {
      if (parsedPercent <= 0 || parsedPercent > 100) {
        toast.error(t.percentRange);
        return;
      }
    }

    if (blockedByMissingIncome) {
      toast.error(
        isEditing ? t.noIncomeEditBudget : t.noIncomeAddBudget,
      );
      return;
    }

    if (blockedByAllocation) {
      toast.error(
        `${t.totalBudgetExceeds} ${format(Math.max(allocation.remaining, 0))}.`,
      );
      return;
    }

    run(async () => {
      const payload = {
        limitMode,
        limitAmount:
          limitMode === "fixed" ? toBase(parsedAmount) : undefined,
        limitPercent: limitMode === "percent" ? parsedPercent : undefined,
        enforcement:
          enforcement === "inherit" ? null : (enforcement as BudgetMode),
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateBudget(initialData.id, payload)
          : await createBudget({
              categoryId,
              month,
              ...payload,
            });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing ? t.budgetUpdated : t.budgetCreated,
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.categoryExpense}
        </Label>
        {isEditing ? (
          <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: initialData?.category?.color ?? "#3b82f6",
              }}
            />
            <span className="text-sm font-medium text-foreground">
              {initialData?.category ? (
                <CategoryName name={initialData.category.name} />
              ) : (
                t.noCategory
              )}
            </span>
          </div>
        ) : availableCategories.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            {t.allCategoriesBudgeted}
          </p>
        ) : (
          <CategorySelect
            categories={availableCategories}
            value={categoryId}
            onValueChange={setCategoryId}
            kind="expense"
            disabled={isPending}
            manageHref="/pengaturan#kategori"
          />
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
        <span className="text-xs text-muted-foreground">{t.period}</span>
        <span className="text-sm font-medium text-foreground">{monthLabel}</span>
      </div>

      <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">
            {t.incomeBaseLabel}
          </span>
          <span className="font-medium tabular-nums text-foreground">
            {format(incomeBase)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">
            {savingsAmount > 0
              ? t.allocationWithSavings
              : isEditing
                ? t.otherCategoryAllocation
                : t.alreadyAllocated}
          </span>
          <span className="font-medium tabular-nums text-foreground">
            {format(allocation.allocated)} (
            {Math.round(allocation.usedPct * 100)}%)
          </span>
        </div>
        {savingsAmount > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              {t.savingsAllocatedBudgetLine}
            </span>
            <span className="font-medium tabular-nums text-foreground">
              {format(savingsAmount)}
            </span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2 border-t pt-1.5">
          <span className="font-medium text-foreground">{t.remainingAllocation}</span>
          <span
            className={`font-semibold tabular-nums ${
              allocation.remaining < 0
                ? "text-negative "
                : "text-positive "
            }`}
          >
            {format(allocation.remaining)}
          </span>
        </div>
        {incomeBase <= 0 && (
          <p className="text-warning ">
            {isEditing ? t.noIncomeKeepReduce : t.noIncomeAddFirst}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.limitType}
        </Label>
        <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setLimitMode("fixed")}
            disabled={isPending}
            className={`rounded-md py-1.5 transition-all ${
              limitMode === "fixed"
                ? "bg-card font-semibold shadow-xs text-brand "
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.fixedLimit}
          </button>
          <button
            type="button"
            onClick={() => setLimitMode("percent")}
            disabled={isPending}
            className={`rounded-md py-1.5 transition-all ${
              limitMode === "percent"
                ? "bg-card font-semibold shadow-xs text-brand "
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.percentOfIncomeLimit}
          </button>
        </div>
      </div>

      {limitMode === "fixed" ? (
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="budget-limit"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.budgetLimit}
          </Label>
          <MoneyInput
            id="budget-limit"
            value={limitAmount}
            onValueChange={setLimitAmount}
            required
            disabled={isPending}
            autoFocus={!isEditing}
          />
          {parsedAmount > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              {t.equivalentTo} {formatIdr(toBase(parsedAmount))}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="budget-percent"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.percentOfIncomeLabel}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="budget-percent"
              type="number"
              min={1}
              max={100}
              step="any"
              value={limitPercent}
              onChange={(event) => setLimitPercent(event.target.value)}
              disabled={isPending}
              className="text-right tabular-nums"
            />
            <span className="text-sm font-medium text-muted-foreground">%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t.incomeThisMonth} {format(incomeBase)}. {t.autoLimit}{" "}
            <span className="font-semibold text-foreground">
              {format(percentNominal)}
            </span>
            .
          </p>
          {incomeBase <= 0 && (
            <p className="text-xs text-warning ">
              {isEditing ? t.noIncomePercentKeep : t.noIncomePercentAdd}
            </p>
          )}
        </div>
      )}

      {candidateLimit > 0 && incomeBase > 0 && (
        <p
          className={
            blockedByAllocation
              ? "text-xs font-medium text-negative "
              : "text-xs text-muted-foreground"
          }
        >
          {blockedByAllocation ? (
            <>
              {t.totalBudgetExceeds} {format(Math.max(allocation.remaining, 0))}.
              {" "}{t.reduceAllocation}
            </>
          ) : (
            <>
              {t.afterBudgetRemaining}{" "}
              <span className="font-semibold text-foreground">
                {format(remainingAfterAllocation)}
              </span>
              .
            </>
          )}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.enforcement}
        </Label>
        <Select
          items={[
            { value: "inherit", label: t.inheritGlobal },
            { value: "flexible", label: t.flexibleAllow },
            { value: "strict", label: t.strictLimit },
          ]}
          value={enforcement}
          onValueChange={(next) =>
            setEnforcement((next as "inherit" | BudgetMode) ?? "inherit")
          }
          disabled={isPending}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            <SelectItem value="inherit">{t.inheritGlobal}</SelectItem>
            <SelectItem value="flexible">{t.flexibleAllow}</SelectItem>
            <SelectItem value="strict">{t.strictLimit}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isEditing && (
        <p className="text-xs text-muted-foreground">
          {t.categoryPeriodLocked}
        </p>
      )}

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
          disabled={
            (!isEditing && availableCategories.length === 0) ||
            blockedByAllocation ||
            blockedByMissingIncome
          }
        >
          {isEditing ? t.saveChangesExisting : t.saveBudget}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function BudgetDialog({
  open,
  onOpenChange,
  month,
  categories,
  existingBudgets,
  incomeBase,
  savingsAmount,
  initialData,
}: BudgetDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editBudgetTitle : t.addBudgetTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t.editBudgetDesc : t.addBudgetDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <BudgetFormContent
            key={initialData?.id ?? `new-${month}`}
            month={month}
            categories={categories}
            existingBudgets={existingBudgets}
            incomeBase={incomeBase}
            savingsAmount={savingsAmount}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
