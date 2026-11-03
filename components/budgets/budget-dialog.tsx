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
import { createBudget, updateBudget } from "@/lib/actions/budgets";
import type { BudgetWithCategory } from "@/lib/data";
import type { BudgetLimitMode, BudgetMode, Category } from "@/lib/types";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { namaBulan } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { toast } from "sonner";

interface BudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  categories: Category[];
  existingBudgets: BudgetWithCategory[];
  incomeBase: number;
  initialData?: BudgetWithCategory | null;
}

function BudgetFormContent({
  month,
  categories,
  existingBudgets,
  incomeBase,
  initialData,
  onClose,
}: {
  month: string;
  categories: Category[];
  existingBudgets: BudgetWithCategory[];
  incomeBase: number;
  initialData?: BudgetWithCategory | null;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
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
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isEditing && !categoryId) {
      toast.error("Pilih kategori pengeluaran");
      return;
    }

    if (limitMode === "fixed" && parsedAmount <= 0) {
      toast.error("Nominal anggaran harus lebih dari 0");
      return;
    }

    if (limitMode === "percent") {
      if (parsedPercent <= 0 || parsedPercent > 100) {
        toast.error("Persentase harus antara 1 dan 100");
        return;
      }
      if (incomeBase <= 0) {
        toast.error(
          "Atur pemasukan bulan ini terlebih dahulu sebelum memakai anggaran persentase",
        );
        return;
      }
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Anggaran berhasil diperbarui"
          : "Anggaran berhasil ditambahkan",
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Kategori Pengeluaran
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
              {initialData?.category?.name ?? "Kategori"}
            </span>
          </div>
        ) : availableCategories.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            Semua kategori pengeluaran sudah memiliki anggaran bulan ini.
          </p>
        ) : (
          <CategorySelect
            categories={availableCategories}
            value={categoryId}
            onValueChange={setCategoryId}
            kind="expense"
            disabled={isPending}
            manageHref="/kategori"
          />
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
        <span className="text-xs text-muted-foreground">Periode</span>
        <span className="text-sm font-medium text-foreground">{monthLabel}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Tipe Batas
        </Label>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setLimitMode("fixed")}
            disabled={isPending}
            className={`rounded-md py-1.5 transition-all ${
              limitMode === "fixed"
                ? "bg-background font-semibold text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Nominal
          </button>
          <button
            type="button"
            onClick={() => setLimitMode("percent")}
            disabled={isPending}
            className={`rounded-md py-1.5 transition-all ${
              limitMode === "percent"
                ? "bg-background font-semibold text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            % dari Pemasukan
          </button>
        </div>
      </div>

      {limitMode === "fixed" ? (
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="budget-limit"
            className="text-xs font-medium text-muted-foreground"
          >
            Batas Anggaran ({currency})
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
              Setara {formatIdr(toBase(parsedAmount))}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="budget-percent"
            className="text-xs font-medium text-muted-foreground"
          >
            Persentase dari Pemasukan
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
            Pemasukan bulan ini {format(incomeBase)}. Batas otomatis{" "}
            <span className="font-semibold text-foreground">
              {format(percentNominal)}
            </span>
            .
          </p>
          {incomeBase <= 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Belum ada pemasukan bulan ini. Tambahkan di halaman Pemasukan
              terlebih dahulu.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Penegakan Anggaran
        </Label>
        <Select
          items={[
            { value: "inherit", label: "Ikuti pengaturan global" },
            { value: "flexible", label: "Fleksibel (boleh melebihi)" },
            { value: "strict", label: "Ketat (batasi transaksi)" },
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
            <SelectItem value="inherit">Ikuti pengaturan global</SelectItem>
            <SelectItem value="flexible">Fleksibel (boleh melebihi)</SelectItem>
            <SelectItem value="strict">Ketat (batasi transaksi)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isEditing && (
        <p className="text-xs text-muted-foreground">
          Kategori dan periode tidak dapat diubah saat mengedit.
        </p>
      )}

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
          disabled={!isEditing && availableCategories.length === 0}
        >
          {isEditing ? "Simpan Perubahan" : "Simpan Anggaran"}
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
  initialData,
}: BudgetDialogProps) {
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Anggaran" : "Tambah Anggaran"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui batas atau mode penegakan anggaran kategori ini."
              : "Tentukan batas pengeluaran nominal atau persentase dari pemasukan."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <BudgetFormContent
            key={initialData?.id ?? `new-${month}`}
            month={month}
            categories={categories}
            existingBudgets={existingBudgets}
            incomeBase={incomeBase}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
