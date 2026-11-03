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
import type {
  Category,
  Debt,
  SavingsAccountBalance,
  SavingsFlow,
  TransactionType,
} from "@/lib/types";
import type { TransactionWithCategory } from "@/lib/data";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { debtRemaining, debtPaidPct } from "@/lib/analytics";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react";

interface TransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  debts?: Debt[];
  savingsAccounts?: SavingsAccountBalance[];
  initialData?: TransactionWithCategory | null;
  onSuccess?: () => void;
}

interface FormContentProps {
  categories: Category[];
  debts: Debt[];
  savingsAccounts: SavingsAccountBalance[];
  initialData?: TransactionWithCategory | null;
  onClose: () => void;
  onSuccess?: () => void;
}

type RecordTab = TransactionType;

const TABS: Array<{
  value: RecordTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  {
    value: "expense",
    label: "Pengeluaran",
    icon: ArrowUpRightIcon,
    activeClass: "text-red-600 dark:text-red-400",
  },
  {
    value: "income",
    label: "Pemasukan",
    icon: ArrowDownLeftIcon,
    activeClass: "text-emerald-600 dark:text-emerald-400",
  },
  {
    value: "savings",
    label: "Tabungan",
    icon: PiggyBankIcon,
    activeClass: "text-blue-600 dark:text-blue-400",
  },
  {
    value: "debt",
    label: "Hutang",
    icon: HandCoinsIcon,
    activeClass: "text-amber-600 dark:text-amber-400",
  },
];

function TransactionFormContent({
  categories,
  debts,
  savingsAccounts,
  initialData,
  onClose,
  onSuccess,
}: FormContentProps) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const isEditing = Boolean(initialData);
  const [tab, setTab] = React.useState<RecordTab>(
    initialData?.type ?? "expense",
  );

  const initialCategoryId = React.useMemo(() => {
    if (initialData?.category_id) return initialData.category_id;
    const defaultCat = categories.find((c) => c.kind === "expense");
    return defaultCat ? defaultCat.id : "";
  }, [initialData, categories]);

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
    initialData?.occurred_on ?? hariIni(),
  );
  const [description, setDescription] = React.useState<string>(
    initialData?.description ?? "",
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const isDebtTab = tab === "debt" && !isEditing;

  const handleTypeChange = (next: RecordTab) => {
    setTab(next);
    if (next === "debt") return;

    const available = categories.filter((c) => c.kind === next);
    if (!available.some((c) => c.id === categoryId)) {
      setCategoryId(available[0]?.id ?? "");
    }
  };

  const selectedAccount =
    tab === "savings"
      ? savingsAccounts.find((account) => account.category_id === categoryId)
      : undefined;

  const parsedAmount = parseMoneyInput(amount);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isDebtTab) return;

    if (parsedAmount <= 0) {
      toast.error("Nominal harus lebih dari 0");
      return;
    }

    if (!categoryId) {
      toast.error("Pilih kategori transaksi");
      return;
    }

    if (!occurredOn) {
      toast.error("Pilih tanggal transaksi");
      return;
    }

    if (
      tab === "savings" &&
      savingsFlow === "withdrawal" &&
      selectedAccount &&
      toBase(parsedAmount) > selectedAccount.balance
    ) {
      toast.error("Penarikan melebihi saldo rekening tabungan");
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Transaksi berhasil diperbarui"
          : "Transaksi berhasil dicatat",
      );
      onClose();
      onSuccess?.();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Jenis Pencatatan
        </Label>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1 text-[11px] font-medium">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleTypeChange(item.value)}
                disabled={isPending || (isEditing && item.value === "debt")}
                className={`flex flex-col items-center justify-center gap-1 rounded-md py-1.5 transition-all sm:flex-row ${
                  active
                    ? `bg-background shadow-xs font-semibold ${item.activeClass}`
                    : "text-muted-foreground hover:text-foreground"
                } disabled:opacity-40`}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {isDebtTab ? (
        <DebtPanel
          debts={debts}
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
              Nominal ({currency})
            </Label>
            <MoneyInput
              id="amount"
              value={amount}
              onValueChange={setAmount}
              max={
                tab === "savings" &&
                savingsFlow === "withdrawal" &&
                selectedAccount
                  ? roundForCurrency(
                      fromBase(selectedAccount.balance),
                      currency,
                    )
                  : undefined
              }
              required
              disabled={isPending}
              autoFocus={!isEditing}
            />
            {parsedAmount > 0 && currency !== "IDR" && (
              <p className="text-xs text-muted-foreground">
                Setara {formatIdr(toBase(parsedAmount))}
              </p>
            )}
            {tab === "savings" &&
              savingsFlow === "withdrawal" &&
              selectedAccount && (
                <p className="text-xs text-muted-foreground">
                  Saldo tersedia: {format(selectedAccount.balance)}
                </p>
              )}
          </div>

          {tab === "savings" && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Arus Tabungan
              </Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setSavingsFlow("deposit")}
                  disabled={isPending}
                  className={`rounded-md py-1.5 transition-all ${
                    savingsFlow === "deposit"
                      ? "bg-background font-semibold text-blue-600 shadow-xs dark:text-blue-400"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Setor
                </button>
                <button
                  type="button"
                  onClick={() => setSavingsFlow("withdrawal")}
                  disabled={isPending}
                  className={`rounded-md py-1.5 transition-all ${
                    savingsFlow === "withdrawal"
                      ? "bg-background font-semibold text-blue-600 shadow-xs dark:text-blue-400"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Tarik
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="category"
              className="text-xs font-medium text-muted-foreground"
            >
              Kategori
            </Label>
            <CategorySelect
              id="category"
              categories={categories}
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
                Tanggal
              </Label>
              <Input
                id="occurredOn"
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                required
                disabled={isPending}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="description"
                className="text-xs font-medium text-muted-foreground"
              >
                Catatan (Opsional)
              </Label>
              <Input
                id="description"
                type="text"
                maxLength={200}
                placeholder="mis. Makan siang"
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
              Batal
            </Button>
            <SubmitButton pending={isPending} pendingText="Menyimpan...">
              {isEditing ? "Simpan Perubahan" : "Simpan Transaksi"}
            </SubmitButton>
          </DialogFooter>
        </>
      )}
    </form>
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
      toast.error("Nama pemberi hutang wajib diisi");
      return;
    }
    if (parsedCreate <= 0) {
      toast.error("Jumlah hutang harus lebih dari 0");
      return;
    }

    run(async () => {
      const res = await createDebt({
        counterparty: counterparty.trim(),
        amount: toBase(parsedCreate),
        dueDate,
        notes,
        cashIn,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success("Hutang berhasil dicatat");
      onClose();
      onSuccess?.();
    });
  };

  const handlePay = (event?: React.FormEvent) => {
    event?.preventDefault();

    if (!selectedDebt) {
      toast.error("Pilih hutang yang akan dibayar");
      return;
    }
    if (parsedPay <= 0) {
      toast.error("Nominal pembayaran harus lebih dari 0");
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success("Pembayaran hutang berhasil dicatat");
      onClose();
      onSuccess?.();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setMode("create")}
          disabled={isPending}
          className={`rounded-md py-1.5 transition-all ${
            mode === "create"
              ? "bg-background font-semibold text-amber-600 shadow-xs dark:text-amber-400"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Catat Hutang
        </button>
        <button
          type="button"
          onClick={() => setMode("pay")}
          disabled={isPending || unpaid.length === 0}
          className={`rounded-md py-1.5 transition-all disabled:opacity-40 ${
            mode === "pay"
              ? "bg-background font-semibold text-amber-600 shadow-xs dark:text-amber-400"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Bayar Hutang
        </button>
      </div>

      {mode === "create" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-counterparty"
              className="text-xs font-medium text-muted-foreground"
            >
              Kepada Siapa
            </Label>
            <Input
              id="debt-counterparty"
              maxLength={120}
              placeholder="mis. Andi, Bank BRI"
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
              Jumlah Hutang ({currency})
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
                Setara {formatIdr(toBase(parsedCreate))}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-due"
              className="text-xs font-medium text-muted-foreground"
            >
              Jatuh Tempo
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
              className="mt-0.5 size-3.5 accent-amber-600"
            />
            <span>
              <span className="font-medium text-foreground">
                Dana pinjaman masuk ke kas
              </span>
              <span className="mt-0.5 block text-muted-foreground">
                Aktifkan jika uang pinjaman benar-benar masuk ke rekening Anda.
                Pinjaman tidak dihitung sebagai pemasukan.
              </span>
            </span>
          </label>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-notes"
              className="text-xs font-medium text-muted-foreground"
            >
              Catatan (Opsional)
            </Label>
            <Input
              id="debt-notes"
              maxLength={500}
              placeholder="Detail tambahan"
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
              Batal
            </Button>
            <SubmitButton
              pending={isPending}
              pendingText="Menyimpan..."
              type="button"
              onClick={() => handleCreate()}
            >
              Simpan Hutang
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
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {progress}% terbayar
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Terbayar {format(Number(selectedDebt.paid_amount))}</span>
                <span>Sisa {format(remaining)}</span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Pilih Hutang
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
                <SelectValue placeholder="Pilih hutang" />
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
                Belum ada hutang yang belum lunas.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-pay-amount"
              className="text-xs font-medium text-muted-foreground"
            >
              Nominal Pembayaran ({currency})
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
                Maksimal {format(remaining)}. Nominal otomatis disesuaikan
                dengan sisa hutang.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="debt-paid-on"
              className="text-xs font-medium text-muted-foreground"
            >
              Tanggal Pembayaran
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
              Batal
            </Button>
            <SubmitButton
              pending={isPending}
              pendingText="Menyimpan..."
              type="button"
              disabled={!selectedDebt || parsedPay <= 0}
              onClick={() => handlePay()}
            >
              Simpan Pembayaran
            </SubmitButton>
          </DialogFooter>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <WalletIcon className="size-3.5" />
        Pembayaran hutang dicatat sebagai arus hutang, bukan pengeluaran biasa.
      </p>
    </div>
  );
}

export function TransactionDialog({
  open,
  onOpenChange,
  categories,
  debts = [],
  savingsAccounts = [],
  initialData,
  onSuccess,
}: TransactionDialogProps) {
  const isEditing = Boolean(initialData);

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
            {isEditing ? "Edit Transaksi" : "Catat Transaksi"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui rincian transaksi yang sudah dicatat."
              : "Catat pengeluaran, pemasukan, tabungan, atau hutang Anda."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <TransactionFormContent
            key={initialData?.id ?? "new-transaction"}
            categories={categories}
            debts={debts}
            savingsAccounts={savingsAccounts}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
