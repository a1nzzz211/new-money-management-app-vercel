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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput, parseMoneyInput } from "@/components/ui/money-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CategorySelect } from "@/components/shared/category-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createTransaction,
  updateTransaction,
} from "@/lib/actions/transactions";
import { createDebt, payDebt } from "@/lib/actions/debts";
import { contributeToGoal } from "@/lib/actions/goals";
import type {
  Category,
  Debt,
  SavingsAccountBalance,
  SavingsFlow,
  TransactionType,
} from "@/lib/types";
import type { GoalWithProgress, TransactionWithCategory } from "@/lib/data";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { roundForCurrency } from "@/lib/currency";
import { debtRemaining, debtPaidPct } from "@/lib/analytics";
import { hariIni, tanggalPendek } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  TargetIcon,
  WalletIcon,
} from "lucide-react";

interface TransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  newTransactionCategories?: Category[];
  debts?: Debt[];
  goals?: GoalWithProgress[];
  savingsAccounts?: SavingsAccountBalance[];
  netAvailable?: number;
  initialData?: TransactionWithCategory | null;
  duplicate?: boolean;
  onSuccess?: () => void;
}

interface FormContentProps {
  categories: Category[];
  newTransactionCategories: Category[];
  debts: Debt[];
  goals: GoalWithProgress[];
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
  initialData?: TransactionWithCategory | null;
  duplicate?: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type RecordTab = TransactionType | "goals";

const TABS: Array<{
  value: RecordTab;
  labelKey: "typeExpense" | "typeIncome" | "typeSavings" | "typeGoal" | "typeDebt";
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  {
    value: "expense",
    labelKey: "typeExpense",
    icon: ArrowUpRightIcon,
    activeClass: "text-negative ",
  },
  {
    value: "income",
    labelKey: "typeIncome",
    icon: ArrowDownLeftIcon,
    activeClass: "text-positive ",
  },
  {
    value: "savings",
    labelKey: "typeSavings",
    icon: PiggyBankIcon,
    activeClass: "text-info ",
  },
  {
    value: "goals",
    labelKey: "typeGoal",
    icon: TargetIcon,
    activeClass: "text-brand",
  },
  {
    value: "debt",
    labelKey: "typeDebt",
    icon: HandCoinsIcon,
    activeClass: "text-warning ",
  },
];

function TransactionFormContent({
  categories,
  newTransactionCategories,
  debts,
  goals,
  savingsAccounts,
  netAvailable,
  initialData,
  duplicate = false,
  onClose,
  onSuccess,
}: FormContentProps) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const isEditing = Boolean(initialData) && !duplicate;
  const isRecurringIncome =
    !duplicate && Boolean(initialData?.recurring_income_id);
  const [tab, setTab] = React.useState<RecordTab>(
    initialData?.type ?? "expense",
  );

  // Editing may need the current category even when its savings account has
  // been archived; new transactions only see currently selectable categories.
  const selectableCategories = React.useMemo(() => {
    if (!isEditing) return newTransactionCategories;
    const activeIds = new Set(newTransactionCategories.map((c) => c.id));
    return categories.filter(
      (category) =>
        category.id === initialData?.category_id || activeIds.has(category.id),
    );
  }, [categories, newTransactionCategories, initialData?.category_id, isEditing]);

  const initialCategoryId = React.useMemo(() => {
    if (initialData?.category_id) return initialData.category_id;
    const defaultCat = selectableCategories.find((c) => c.kind === "expense");
    return defaultCat ? defaultCat.id : "";
  }, [initialData, selectableCategories]);

  const [categoryId, setCategoryId] = React.useState<string>(initialCategoryId);
  const [amount, setAmount] = React.useState<string>(() =>
    initialData
      ? String(
          roundForCurrency(fromBase(Number(initialData.amount)), currency),
        )
      : "",
  );
  const [savingsFlow, setSavingsFlow] = React.useState<SavingsFlow>(
    initialData?.savings_flow ?? "deposit",
  );
  const [occurredOn, setOccurredOn] = React.useState<string>(
    duplicate ? hariIni() : initialData?.occurred_on ?? hariIni(),
  );
  const [description, setDescription] = React.useState<string>(
    initialData?.description ?? "",
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const isDebtTab = tab === "debt" && !isEditing;
  const isGoalTab = tab === "goals" && !isEditing;

  const handleTypeChange = (next: RecordTab) => {
    setTab(next);
    if (next === "debt" || next === "goals") return;

    const available = selectableCategories.filter((c) => c.kind === next);
    if (!available.some((c) => c.id === categoryId)) {
      setCategoryId(available[0]?.id ?? "");
    }
  };

  const selectedAccount =
    tab === "savings"
      ? savingsAccounts.find((account) => account.category_id === categoryId)
      : undefined;

  const isEditingSavingsDeposit =
    isEditing &&
    initialData?.type === "savings" &&
    (initialData.savings_flow ?? "deposit") === "deposit";

  const parsedAmount = parseMoneyInput(amount);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isDebtTab || isGoalTab) return;

    if (parsedAmount <= 0) {
      toast.error(t.amountMustBePositive);
      return;
    }

    if (!categoryId) {
      toast.error(t.chooseTransactionCategory);
      return;
    }

    if (!occurredOn) {
      toast.error(t.chooseTransactionDate);
      return;
    }

    if (
      tab === "savings" &&
      savingsFlow === "withdrawal" &&
      selectedAccount &&
      toBase(parsedAmount) > selectedAccount.balance
    ) {
      toast.error(t.withdrawalExceeds);
      return;
    }

    if (
      tab === "savings" &&
      savingsFlow === "deposit" &&
      !isEditing &&
      toBase(parsedAmount) > netAvailable
    ) {
      toast.error(t.depositExceeds);
      return;
    }

    run(async () => {
      const payload = {
        type: tab as "income" | "expense" | "savings",
        categoryId,
        amount: toBase(parsedAmount),
        occurredOn,
        description: description.trim(),
        savingsFlow:
          tab === "savings" ? savingsFlow : undefined,
        requestId: requestId.get(),
      };

      const res =
        isEditing && initialData
          ? await updateTransaction(initialData.id, payload)
          : await createTransaction(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing ? t.transactionUpdated : t.transactionRecorded,
      );
      onClose();
      onSuccess?.();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.entryType}
        </Label>
        <div className="grid grid-cols-5 gap-1 rounded-lg border bg-muted/40 p-0.5 text-[10px] font-medium sm:text-xs">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleTypeChange(item.value)}
                disabled={
                  isPending ||
                  isRecurringIncome ||
                  (isEditing && (item.value === "debt" || item.value === "goals"))
                }
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-0.5 py-1.5 text-center leading-tight transition-all sm:flex-row ${
                  active
                    ? `bg-card font-semibold shadow-xs ${item.activeClass}`
                    : "text-muted-foreground hover:text-foreground"
                } disabled:opacity-40`}
              >
                <Icon className="size-3.5" />
                {t[item.labelKey]}
              </button>
            );
          })}
        </div>
        {isRecurringIncome && (
          <p className="rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
            {t.recurringIncomeLocked}
          </p>
        )}
      </div>

      {isDebtTab ? (
        <DebtPanel
          debts={debts}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      ) : isGoalTab ? (
        <GoalPanel
          goals={goals}
          savingsAccounts={savingsAccounts}
          netAvailable={netAvailable}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="amount"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.amountLabel}
            </Label>
            <MoneyInput
              id="amount"
              value={amount}
              onValueChange={setAmount}
              max={
                tab === "savings" && savingsFlow === "withdrawal" && selectedAccount
                  ? roundForCurrency(
                      fromBase(selectedAccount.balance),
                      currency,
                    )
                  : tab === "savings" && savingsFlow === "deposit" && !isEditing
                    ? roundForCurrency(fromBase(Math.max(netAvailable, 0)), currency)
                    : undefined
              }
              required
              disabled={isPending}
              autoFocus={!isEditing}
            />
            {parsedAmount > 0 && currency !== "IDR" && (
              <p className="text-xs text-muted-foreground">
                {t.equivalentTo} {formatIdr(toBase(parsedAmount))}
              </p>
            )}
            {tab === "savings" &&
              savingsFlow === "withdrawal" &&
              selectedAccount && (
                <p className="text-xs text-muted-foreground">
                  {t.availableBalance} {format(selectedAccount.balance)}
                </p>
              )}
            {tab === "savings" && savingsFlow === "deposit" && (
              <p
                className={
                  netAvailable > 0 || isEditingSavingsDeposit
                    ? "text-xs text-muted-foreground"
                    : "text-xs text-warning "
                }
              >
                {isEditingSavingsDeposit
                  ? t.savingsEditChecked
                  : netAvailable > 0
                    ? `${t.netCashFlowThisMonth} ${format(netAvailable)}. ${t.depositNotExceed}`
                    : t.noCashFlowForDeposit}
              </p>
            )}
          </div>

          {tab === "savings" && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {t.savingsFlow}
              </Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setSavingsFlow("deposit")}
                  disabled={isPending}
                  className={`rounded-md py-1.5 transition-all ${
                    savingsFlow === "deposit"
                      ? "bg-card font-semibold shadow-xs text-info "
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.depositAction}
                </button>
                <button
                  type="button"
                  onClick={() => setSavingsFlow("withdrawal")}
                  disabled={isPending}
                  className={`rounded-md py-1.5 transition-all ${
                    savingsFlow === "withdrawal"
                      ? "bg-card font-semibold shadow-xs text-info "
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.withdrawalAction}
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="category"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.categoryLabel}
            </Label>
            <CategorySelect
              id="category"
              categories={selectableCategories}
              value={categoryId}
              onValueChange={setCategoryId}
              kind={
                isDebtTab
                  ? undefined
                  : (tab as "income" | "expense" | "savings")
              }
              disabled={isPending}
              manageHref={tab === "savings" ? "/tabungan" : "/kategori"}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="occurredOn"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.dateLabel}
              </Label>
              <Input
                id="occurredOn"
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                required
                disabled={isPending || isRecurringIncome}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="description"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.notesOptional}
              </Label>
              <Input
                id="description"
                type="text"
                maxLength={200}
                placeholder={t.descriptionPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isPending}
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
              {isEditing ? t.saveChanges : t.saveTransaction}
            </SubmitButton>
          </DialogFooter>
        </>
      )}
    </form>
  );
}

function GoalPanel({
  goals,
  savingsAccounts,
  netAvailable,
  onClose,
  onSuccess,
}: {
  goals: GoalWithProgress[];
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { locale, t } = useI18n();
  const activeGoals = React.useMemo(
    () => goals.filter((goal) => goal.status === "active"),
    [goals],
  );

  const [goalId, setGoalId] = React.useState(activeGoals[0]?.id ?? "");
  const [amount, setAmount] = React.useState("");
  const [contributedOn, setContributedOn] = React.useState(hariIni());
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const goal = activeGoals.find((item) => item.id === goalId);
  const account = goal
    ? (savingsAccounts.find(
        (item) => item.id === goal.savings_account_id,
      ) ?? savingsAccounts[0])
    : undefined;

  const target = goal ? Number(goal.target_amount) : 0;
  const saved = goal ? Number(goal.saved) : 0;
  const remaining = Math.max(target - saved, 0);
  const progress =
    target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
  const parsedAmount = parseMoneyInput(amount);
  const amountBase = toBase(parsedAmount);

  const handleContribute = () => {
    if (!goal) {
      toast.error(t.chooseGoalFirst);
      return;
    }

    if (!account) {
      toast.error(t.createAccountFirst);
      return;
    }

    if (parsedAmount <= 0) {
      toast.error(t.goalDepositPositive);
      return;
    }

    if (!contributedOn) {
      toast.error(t.chooseContributionDate);
      return;
    }

    if (amountBase > netAvailable) {
      toast.error(t.depositExceeds);
      return;
    }

    run(async () => {
      const res = await contributeToGoal({
        goalId: goal.id,
        amount: amountBase,
        contributedOn,
        savingsAccountId: account.id,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(`${t.goalDepositFor} ${goal.name} ${t.goalDepositSuccessSuffix}`);
      onClose();
      onSuccess?.();
    });
  };

  if (activeGoals.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
        <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <TargetIcon className="size-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            {t.noActiveGoals}
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {t.goalDepositRecordedSuffix}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          render={<Link href="/goals" />}
          className="gap-1.5"
        >
          <TargetIcon className="size-4" />
          {t.createGoal}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.chooseGoal}
        </Label>
        <Select
          items={activeGoals.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
          value={goalId || null}
          onValueChange={(next) => setGoalId((next as string) ?? "")}
          disabled={isPending}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t.chooseGoal} />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            {activeGoals.map((item) => {
              const itemTarget = Number(item.target_amount);
              const itemPct =
                itemTarget > 0
                  ? Math.min(
                      Math.round((Number(item.saved) / itemTarget) * 100),
                      100,
                    )
                  : 0;
              return (
                <SelectItem key={item.id} value={item.id}>
                  <span className="flex w-full items-center justify-between gap-3">
                    <span className="truncate">{item.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {itemPct}%
                    </span>
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {goal && (
        <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium text-foreground">
              {goal.name}
            </span>
            <span className="shrink-0 font-semibold text-brand">
              {progress}% {t.achievedSuffix}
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
          {goal.deadline && (
            <p className="text-xs text-muted-foreground">
              {t.deadlineFull} {tanggalPendek(goal.deadline, locale)}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="goal-contribution-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.contributionAmount}
        </Label>
        <MoneyInput
          id="goal-contribution-amount"
          value={amount}
          onValueChange={setAmount}
          max={roundForCurrency(fromBase(Math.max(netAvailable, 0)), currency)}
          disabled={isPending || !account}
          required
          autoFocus
        />
        {parsedAmount > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            {t.equivalentTo} {formatIdr(amountBase)}
          </p>
        )}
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
        {amountBase > remaining && remaining > 0 && (
          <p className="text-xs text-warning ">
            {t.goalDepositExceedsRemaining}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="goal-contribution-date"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.contributionDate}
        </Label>
        <Input
          id="goal-contribution-date"
          type="date"
          value={contributedOn}
          onChange={(event) => setContributedOn(event.target.value)}
          disabled={isPending}
          required
        />
      </div>

      <div className="rounded-lg border bg-muted/30 p-3 text-xs">
        <p className="font-medium text-foreground">
          {t.autoSavingsCategory}
        </p>
        {account ? (
          <p className="mt-0.5 text-muted-foreground">
            {t.goalDepositRecorded}{" "}
            <span className="font-medium text-foreground">{account.name}</span>.
            {" "}{t.goalDepositCategory}
          </p>
        ) : (
          <p className="mt-0.5 text-muted-foreground">
            {t.noSavingsAccount}{" "}
            <Link
              href="/tabungan"
              className="font-medium text-brand hover:underline"
            >
              {t.createAccountFirstLink}
            </Link>{" "}
            {t.goalDepositRecordedSuffix}
          </p>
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
        <SubmitButton
          pending={isPending}
          pendingText={t.saving}
          type="button"
          disabled={!goal || !account || parsedAmount <= 0}
          onClick={handleContribute}
        >
          {t.saveGoalDeposit}
        </SubmitButton>
      </DialogFooter>
    </div>
  );
}

function DebtPanel({
  debts,
  onClose,
  onSuccess,
}: {
  debts: Debt[];
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const { t } = useI18n();
  const [mode, setMode] = React.useState<"create" | "pay">("create");
  const [counterparty, setCounterparty] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [dueDate, setDueDate] = React.useState(hariIni());
  const [notes, setNotes] = React.useState("");
  const [cashIn, setCashIn] = React.useState(false);

  const unpaid = React.useMemo(
    () => debts.filter((debt) => debt.status === "unpaid"),
    [debts],
  );
  const [debtId, setDebtId] = React.useState(unpaid[0]?.id ?? "");
  const [payAmount, setPayAmount] = React.useState("");
  const [paidOn, setPaidOn] = React.useState(hariIni());

  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const selectedDebt = unpaid.find((debt) => debt.id === debtId);
  const remaining = selectedDebt ? debtRemaining(selectedDebt) : 0;
  const progress = selectedDebt ? Math.round(debtPaidPct(selectedDebt) * 100) : 0;
  const parsedPay = parseMoneyInput(payAmount);
  const parsedCreate = parseMoneyInput(amount);

  const handleCreate = (event?: React.FormEvent) => {
    event?.preventDefault();

    if (!counterparty.trim()) {
      toast.error(t.counterpartyRequired);
      return;
    }
    if (parsedCreate <= 0) {
      toast.error(t.debtAmountPositive);
      return;
    }

    run(async () => {
      const res = await createDebt({
        counterparty: counterparty.trim(),
        amount: toBase(parsedCreate),
        dueDate,
        notes,
        cashIn,
        direction: "payable",
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(t.debtRecorded);
      onClose();
      onSuccess?.();
    });
  };

  const handlePay = (event?: React.FormEvent) => {
    event?.preventDefault();

    if (!selectedDebt) {
      toast.error(t.chooseDebtToPay);
      return;
    }
    if (parsedPay <= 0) {
      toast.error(t.paymentAmountPositive);
      return;
    }

    run(async () => {
      const res = await payDebt({
        debtId: selectedDebt.id,
        amount: toBase(parsedPay),
        paidOn,
        notes: "",
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(t.paymentRecorded);
      onClose();
      onSuccess?.();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
        <button
          type="button"
          onClick={() => setMode("create")}
          disabled={isPending}
          className={`rounded-md py-1.5 transition-all ${
            mode === "create"
              ? "bg-card font-semibold shadow-xs text-warning "
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t.addTransaction}
        </button>
        <button
          type="button"
          onClick={() => setMode("pay")}
          disabled={isPending || unpaid.length === 0}
          className={`rounded-md py-1.5 transition-all disabled:opacity-40 ${
            mode === "pay"
              ? "bg-card font-semibold shadow-xs text-warning "
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t.payDebt}
        </button>
      </div>

      {mode === "create" ? (
        <div className="flex flex-col gap-4">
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
              placeholder={t.counterpartyPlaceholder}
              value={counterparty}
              onChange={(event) => setCounterparty(event.target.value)}
              disabled={isPending}
              required
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-amount"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.debtAmount}
            </Label>
            <MoneyInput
              id="debt-amount"
              value={amount}
              onValueChange={setAmount}
              disabled={isPending}
              required
            />
            {parsedCreate > 0 && currency !== "IDR" && (
              <p className="text-xs text-muted-foreground">
                {t.equivalentTo} {formatIdr(toBase(parsedCreate))}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-due"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.dueDate}
            </Label>
            <Input
              id="debt-due"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              disabled={isPending}
              required
            />
          </div>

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
                {t.cashInDesc}
              </span>
            </span>
          </label>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-notes"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.notesOptional}
            </Label>
            <Input
              id="debt-notes"
              maxLength={500}
              placeholder={t.debtNotesPlaceholder}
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
            <SubmitButton
              pending={isPending}
              pendingText={t.saving}
              type="button"
              onClick={() => handleCreate()}
            >
              {t.saveDebt}
            </SubmitButton>
          </DialogFooter>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {selectedDebt && (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">
                  {selectedDebt.counterparty}
                </span>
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
                <span>{t.paidAmount} {format(Number(selectedDebt.paid_amount))}</span>
                <span>{t.remainingLabel} {format(remaining)}</span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {t.chooseDebt}
            </Label>
            <Select
              items={unpaid.map((debt) => ({
                value: debt.id,
                label: `${debt.counterparty} · ${format(debtRemaining(debt))}`,
              }))}
              value={debtId || null}
              onValueChange={(next) => setDebtId((next as string) ?? "")}
              disabled={isPending || unpaid.length === 0}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.chooseDebtPlaceholder} />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} side="bottom">
                {unpaid.map((debt) => (
                  <SelectItem key={debt.id} value={debt.id}>
                    <span className="flex w-full items-center justify-between gap-3">
                      <span className="truncate">{debt.counterparty}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {format(debtRemaining(debt))}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {unpaid.length === 0 && (
              <p className="text-xs text-muted-foreground">
                {t.noUnpaidDebts}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-pay-amount"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.paymentAmount}
            </Label>
            <MoneyInput
              id="debt-pay-amount"
              value={payAmount}
              onValueChange={setPayAmount}
              max={
                selectedDebt
                  ? roundForCurrency(fromBase(remaining), currency)
                  : undefined
              }
              disabled={isPending || !selectedDebt}
              required
            />
            {selectedDebt && (
              <p className="text-xs text-muted-foreground">
                {t.maxPayment} {format(remaining)}. {t.maxPaymentHint}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-paid-on"
              className="text-xs font-medium text-muted-foreground"
            >
              {t.paymentDate}
            </Label>
            <Input
              id="debt-paid-on"
              type="date"
              value={paidOn}
              onChange={(event) => setPaidOn(event.target.value)}
              disabled={isPending}
              required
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
            <SubmitButton
              pending={isPending}
              pendingText={t.saving}
              type="button"
              disabled={!selectedDebt || parsedPay <= 0}
              onClick={() => handlePay()}
            >
              {t.savePayment}
            </SubmitButton>
          </DialogFooter>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <WalletIcon className="size-3.5" />
        {t.debtFlowNote}
      </p>
    </div>
  );
}

export function TransactionDialog({
  open,
  onOpenChange,
  categories,
  newTransactionCategories = categories,
  debts = [],
  goals = [],
  savingsAccounts = [],
  netAvailable = 0,
  initialData,
  duplicate = false,
  onSuccess,
}: TransactionDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData) && !duplicate;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onOpenChange(false);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {duplicate
              ? t.repeatTransactionTitle
              : isEditing
                ? t.editTransaction
                : t.addTransaction}
          </DialogTitle>
          <DialogDescription>
            {duplicate
              ? t.repeatTransactionDesc
              : isEditing
                ? t.editTransactionDesc
                : t.addTransactionDesc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <TransactionFormContent
            key={
              duplicate
                ? `duplicate-${initialData?.id ?? "new"}`
                : initialData?.id ?? "new-transaction"
            }
            categories={categories}
            newTransactionCategories={newTransactionCategories}
            debts={debts}
            goals={goals}
            savingsAccounts={savingsAccounts}
            netAvailable={netAvailable}
            initialData={initialData}
            duplicate={duplicate}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
