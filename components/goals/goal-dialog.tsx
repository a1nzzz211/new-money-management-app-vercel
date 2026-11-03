"use client";
import { GuardedDialog as Dialog } from "@/components/ui/guarded-dialog";

import * as React from "react";
import Link from "next/link";
import { isBefore, parseISO, startOfDay } from "date-fns";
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
import { createGoal, updateGoal } from "@/lib/actions/goals";
import type { GoalWithProgress } from "@/lib/data";
import type { SavingsAccountBalance } from "@/lib/types";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";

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
    isBefore(parseISO(deadline), startOfDay(new Date()));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error("Nama Target wajib diisi");
      return;
    }

    if (parsedTarget <= 0) {
      toast.error("Target nominal harus lebih dari 0");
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Target berhasil diperbarui"
          : "Target berhasil dibuat",
      );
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
          Nama Target
        </Label>
        <Input
          id="goal-name"
          maxLength={80}
          placeholder="mis. Dana Darurat, Liburan Bali"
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
            Target Nominal ({currency})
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
              Setara {formatIdr(targetBase)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="goal-deadline"
            className="text-xs font-medium text-muted-foreground"
          >
            Batas Waktu (Opsional)
          </Label>
          <Input
            id="goal-deadline"
            type="date"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
            disabled={isPending}
          />
        </div>
      </div>

      {deadlinePast && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Batas waktu sudah lewat. Target tetap dapat disimpan, tetapi akan
          ditandai sebagai terlewat.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Rekening Tabungan Tujuan
        </Label>
        {savingsAccounts.length === 0 ? (
          <div className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            Belum ada rekening tabungan.{" "}
            <Link href="/tabungan" className="font-medium text-primary hover:underline">
              Buat rekening dulu
            </Link>{" "}
            agar setoran Target tercatat ke tabungan.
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
              <SelectValue placeholder="Pilih rekening" />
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
          Batal
        </Button>
        <SubmitButton pending={isPending} pendingText="Menyimpan...">
          {isEditing ? "Simpan Perubahan" : "Buat Target"}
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
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Target" : "Buat Target"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui nama, nominal target, rekening, atau batas waktu."
              : "Rencanakan target finansial. Target tidak dihitung sebagai pengeluaran sampai Anda menyetor dana."}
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
