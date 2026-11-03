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
import { recordSavingsEntry } from "@/lib/actions/savings";
import { useCurrency } from "@/components/providers/currency-provider";
import { roundForCurrency } from "@/lib/currency";
import { hariIni } from "@/lib/format";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import type { SavingsAccountBalance, SavingsFlow } from "@/lib/types";
import { toast } from "sonner";

interface SavingsEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: SavingsAccountBalance | null;
  flow: SavingsFlow;
  netAvailable: number;
}

function EntryFormContent({
  account,
  flow,
  netAvailable,
  onClose,
}: {
  account: SavingsAccountBalance;
  flow: SavingsFlow;
  netAvailable: number;
  onClose: () => void;
}) {
  const { currency, format, formatIdr, toBase, fromBase } = useCurrency();
  const [amount, setAmount] = React.useState("");
  const [occurredOn, setOccurredOn] = React.useState(hariIni());
  const [description, setDescription] = React.useState("");
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const parsed = parseMoneyInput(amount);
  const max =
    flow === "withdrawal"
      ? roundForCurrency(fromBase(account.balance), currency)
      : roundForCurrency(fromBase(Math.max(netAvailable, 0)), currency);
  const remainingAfterDeposit = Math.max(netAvailable - toBase(parsed), 0);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (parsed <= 0) {
      toast.error("Nominal harus lebih dari 0");
      return;
    }

    if (flow === "withdrawal" && toBase(parsed) > account.balance) {
      toast.error("Penarikan melebihi saldo rekening");
      return;
    }

    if (flow === "deposit" && toBase(parsed) > netAvailable) {
      toast.error("Setoran melebihi arus kas bersih bulan ini");
      return;
    }

    run(async () => {
      const res = await recordSavingsEntry({
        accountId: account.id,
        amount: toBase(parsed),
        flow,
        occurredOn,
        description,
        requestId: requestId.get(),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        flow === "deposit"
          ? "Setoran tabungan berhasil dicatat"
          : "Penarikan tabungan berhasil dicatat",
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-foreground">{account.name}</span>
          <span className="font-semibold text-blue-600 dark:text-blue-400">
            {format(account.balance)}
          </span>
        </div>
        <p className="text-muted-foreground">
          {flow === "deposit"
            ? "Dana berpindah dari kas ke rekening tabungan."
            : "Dana kembali dari rekening tabungan ke kas."}
        </p>
      </div>

      {flow === "deposit" && (
        <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              Arus kas bersih tersedia
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {format(Math.max(netAvailable, 0))}
            </span>
          </div>
          {parsed > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Sisa setelah setoran
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {format(remainingAfterDeposit)}
              </span>
            </div>
          )}
          {netAvailable <= 0 && (
            <p className="text-amber-600 dark:text-amber-400">
              Belum ada arus kas bersih yang bisa disetor bulan ini.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="savings-entry-amount"
          className="text-xs font-medium text-muted-foreground"
        >
          Nominal ({currency})
        </Label>
        <MoneyInput
          id="savings-entry-amount"
          value={amount}
          onValueChange={setAmount}
          max={max}
          disabled={isPending}
          required
          autoFocus
        />
        {flow === "withdrawal" ? (
          <p className="text-xs text-muted-foreground">
            Maksimal {format(account.balance)}. Nominal otomatis disesuaikan
            dengan saldo.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Maksimal {format(Math.max(netAvailable, 0))}. Setoran tidak boleh
            melebihi arus kas bersih bulan ini.
          </p>
        )}
        {parsed > 0 && currency !== "IDR" && (
          <p className="text-xs text-muted-foreground">
            Setara {formatIdr(toBase(parsed))}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="savings-entry-date"
            className="text-xs font-medium text-muted-foreground"
          >
            Tanggal
          </Label>
          <Input
            id="savings-entry-date"
            type="date"
            value={occurredOn}
            onChange={(event) => setOccurredOn(event.target.value)}
            disabled={isPending}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="savings-entry-note"
            className="text-xs font-medium text-muted-foreground"
          >
            Catatan (Opsional)
          </Label>
          <Input
            id="savings-entry-note"
            maxLength={200}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={isPending}
            placeholder="mis. setoran rutin"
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
        <SubmitButton
          pending={isPending}
          pendingText="Menyimpan..."
          disabled={flow === "deposit" && netAvailable <= 0}
        >
          {flow === "deposit" ? "Simpan Setoran" : "Simpan Penarikan"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function SavingsEntryDialog({
  open,
  onOpenChange,
  account,
  flow,
  netAvailable,
}: SavingsEntryDialogProps) {
  if (!account) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {flow === "deposit" ? "Setor ke Tabungan" : "Tarik dari Tabungan"}
          </DialogTitle>
          <DialogDescription>
            {flow === "deposit"
              ? "Catat dana yang Anda sisihkan, dibatasi arus kas bersih bulan ini."
              : "Catat dana yang Anda ambil dari rekening ini."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <EntryFormContent
            key={`${account.id}-${flow}`}
            account={account}
            flow={flow}
            netAvailable={netAvailable}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
