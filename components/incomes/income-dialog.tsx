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
  createMonthlyIncome,
  updateMonthlyIncome,
} from "@/lib/actions/incomes";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { bulanIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { Category, MonthlyIncome } from "@/lib/types";
import { toast } from "sonner";

interface IncomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  initialData?: MonthlyIncome | null;
}

function IncomeFormContent({
  categories,
  initialData,
  onClose,
}: {
  categories: Category[];
  initialData?: MonthlyIncome | null;
  onClose: () => void;
}) {
  const { currency, formatIdr, toBase, fromBase } = useCurrency();
  const isEditing = Boolean(initialData);

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [amount, setAmount] = React.useState(() =>
    initialData
      ? String(
          roundForCurrency(fromBase(Number(initialData.amount)), currency),
        )
      : "",
  );
  const [categoryId, setCategoryId] = React.useState(
    initialData?.category_id ?? categories[0]?.id ?? "",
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
      toast.error("Nama pemasukan wajib diisi");
      return;
    }
    if (parsedAmount <= 0) {
      toast.error("Nominal pemasukan harus lebih dari 0");
      return;
    }
    if (!categoryId) {
      toast.error("Pilih kategori pemasukan");
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 28) {
      toast.error("Tanggal harus antara 1 dan 28");
      return;
    }
    if (!startMonth) {
      toast.error("Pilih bulan mulai");
      return;
    }
    if (endMonth && endMonth < startMonth) {
      toast.error("Bulan selesai tidak boleh sebelum bulan mulai");
      return;
    }

    run(async () => {
      const payload = {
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Pemasukan bulanan berhasil diperbarui"
          : "Pemasukan bulanan berhasil ditambahkan",
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      {isEditing && (
        <p className="rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
          Perubahan jadwal berlaku untuk posting berikutnya. Untuk mengoreksi
          transaksi bulan ini, edit nominalnya di halaman Transaksi.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="income-name"
          className="text-xs font-medium text-muted-foreground"
        >
          Nama Pemasukan
        </Label>
        <Input
          id="income-name"
          maxLength={120}
          placeholder="mis. Gaji Bulanan, Freelance"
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
            Nominal ({currency})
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
              Setara {formatIdr(toBase(parsedAmount))}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            Kategori
          </Label>
          <CategorySelect
            categories={categories}
            value={categoryId}
            onValueChange={setCategoryId}
            kind="income"
            disabled={isPending}
            manageHref="/kategori"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-day"
            className="text-xs font-medium text-muted-foreground"
          >
            Tanggal Masuk
          </Label>
          <Input
            id="income-day"
            type="number"
            min={1}
            max={28}
            value={dayOfMonth}
            onChange={(event) => setDayOfMonth(event.target.value)}
            disabled={isPending}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-start"
            className="text-xs font-medium text-muted-foreground"
          >
            Mulai Bulan
          </Label>
          <Input
            id="income-start"
            type="month"
            value={startMonth}
            onChange={(event) => setStartMonth(event.target.value)}
            disabled={isPending}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="income-end"
            className="text-xs font-medium text-muted-foreground"
          >
            Selesai (Opsional)
          </Label>
          <Input
            id="income-end"
            type="month"
            value={endMonth}
            onChange={(event) => setEndMonth(event.target.value)}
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
          <span className="font-medium text-foreground">Jadwal aktif</span>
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
              Posting otomatis tiap bulan
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              Sistem menambahkan transaksi pemasukan satu kali per bulan. Jika
              dimatikan, jadwal hanya dipakai sebagai dasar anggaran persentase.
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="income-notes"
          className="text-xs font-medium text-muted-foreground"
        >
          Catatan (Opsional)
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
          Batal
        </Button>
        <SubmitButton pending={isPending} pendingText="Menyimpan...">
          {isEditing ? "Simpan Perubahan" : "Simpan Pemasukan"}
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
}: IncomeDialogProps) {
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Pemasukan Bulanan" : "Tambah Pemasukan Bulanan"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui nominal, jadwal, atau status pemasukan bulanan."
              : "Atur pemasukan rutin agar otomatis tercatat setiap bulan dan menjadi dasar anggaran persentase."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <IncomeFormContent
            key={initialData?.id ?? "new-income"}
            categories={categories}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
