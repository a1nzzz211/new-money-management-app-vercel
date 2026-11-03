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
import { roundForCurrency } from "@/lib/currency";
import {
  SAVINGS_ACCOUNT_TYPE_LABELS,
  SAVINGS_ACCOUNT_TYPE_ORDER,
} from "@/lib/savings-labels";
import { CATEGORY_COLORS } from "@/lib/validation";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type {
  SavingsAccountBalance,
  SavingsAccountType,
} from "@/lib/types";
import { toast } from "sonner";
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
      toast.error("Nama rekening wajib diisi");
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
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing
          ? "Rekening tabungan berhasil diperbarui"
          : "Rekening tabungan berhasil dibuat",
      );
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
          Nama Rekening
        </Label>
        <Input
          id="savings-name"
          maxLength={80}
          placeholder="mis. BCA Tahapan, Deposito Mandiri"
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
            Jenis
          </Label>
          <Select
            items={SAVINGS_ACCOUNT_TYPE_ORDER.map((type) => ({
              value: type,
              label: SAVINGS_ACCOUNT_TYPE_LABELS[type],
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
                  {SAVINGS_ACCOUNT_TYPE_LABELS[type]}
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
            Saldo Awal ({currency})
          </Label>
          <MoneyInput
            id="savings-opening"
            value={openingBalance}
            onValueChange={setOpeningBalance}
            disabled={isPending}
          />
          {parsedOpening > 0 && currency !== "IDR" && (
            <p className="text-xs text-muted-foreground">
              Setara {formatIdr(toBase(parsedOpening))}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Warna
        </Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Warna ${option}`}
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
          Catatan (Opsional)
        </Label>
        <Input
          id="savings-notes"
          maxLength={500}
          placeholder="mis. tabungan pendidikan"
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
          {isEditing ? "Simpan Perubahan" : "Buat Rekening"}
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
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Rekening Tabungan" : "Tambah Rekening Tabungan"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui nama, jenis, saldo awal, atau warna rekening."
              : "Catat rekening bank, deposito, atau investasi Anda agar saldo tabungan terlacak."}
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
