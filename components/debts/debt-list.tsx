"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { DebtCard } from "@/components/debts/debt-card";
import { DebtDialog } from "@/components/debts/debt-dialog";
import { DeleteDebtDialog } from "@/components/debts/delete-debt-dialog";
import { DebtPaymentDialog } from "@/components/debts/debt-payment-dialog";
import { DebtPaymentHistory } from "@/components/debts/debt-payment-history";
import { reopenDebt, settleDebt } from "@/lib/actions/debts";
import { toast } from "sonner";
import type { Debt, DebtPayment } from "@/lib/types";
import { CheckCircle2Icon, HandCoinsIcon, PlusIcon } from "lucide-react";

export type DebtTab = "unpaid" | "paid" | "all";

interface DebtListProps {
  debts: Debt[];
  payments: DebtPayment[];
  status: DebtTab;
}

const EMPTY_CONFIG = {
  unpaid: {
    title: "Belum ada hutang/tagihan tercatat",
    description:
      "Catat hutang/tagihan yang harus Anda bayar agar jatuh temponya tidak terlewat.",
    icon: HandCoinsIcon,
  },
  paid: {
    title: "Belum ada hutang/tagihan lunas",
    description: "Hutang/Tagihan yang sudah Anda lunasi akan muncul di sini.",
    icon: CheckCircle2Icon,
  },
  all: {
    title: "Belum ada hutang/tagihan tercatat",
    description:
      "Catat hutang/tagihan yang harus Anda bayar agar jatuh temponya tidak terlewat.",
    icon: HandCoinsIcon,
  },
} as const;

export function DebtList({ debts, payments, status }: DebtListProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingDebt, setEditingDebt] = React.useState<Debt | null>(null);
  const [deletingDebt, setDeletingDebt] = React.useState<Debt | null>(null);
  const [payingDebt, setPayingDebt] = React.useState<Debt | null>(null);
  const [historyDebt, setHistoryDebt] = React.useState<Debt | null>(null);
  const [isStatusPending, startStatusTransition] = React.useTransition();

  const emptyConfig = EMPTY_CONFIG[status];
  const EmptyIcon = emptyConfig.icon;

  const openAdd = () => {
    setEditingDebt(null);
    setDialogOpen(true);
  };

  const openEdit = (debt: Debt) => {
    setEditingDebt(debt);
    setDialogOpen(true);
  };

  const handleToggleStatus = (debt: Debt) => {
    const isPaid = debt.status === "paid";

    startStatusTransition(async () => {
      const res = isPaid ? await reopenDebt(debt.id) : await settleDebt(debt.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(
        isPaid
          ? "Hutang/Tagihan ditandai belum lunas"
          : "Hutang/Tagihan berhasil dilunasi",
      );
    });
  };

  const countLabel =
    status === "paid"
      ? "hutang/tagihan lunas"
      : status === "unpaid"
        ? "hutang/tagihan aktif"
        : "hutang/tagihan tercatat";

  return (
    <>
      <div className="flex flex-col gap-4">
        {debts.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <EmptyIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {emptyConfig.title}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {emptyConfig.description}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="hutang-add">
              <PlusIcon className="size-4" />
              Tambah Hutang/Tagihan
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {debts.length}
                </span>{" "}
                {countLabel}
              </p>
              <Button
                onClick={openAdd}
                size="sm"
                className="gap-1.5 self-start sm:self-auto"
                data-tour="hutang-add"
              >
                <PlusIcon className="size-4" />
                Tambah Hutang/Tagihan
              </Button>
            </div>

            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {debts.map((debt) => (
                <DebtCard
                  key={debt.id}
                  debt={debt}
                  isStatusPending={isStatusPending}
                  onEdit={() => openEdit(debt)}
                  onDelete={() => setDeletingDebt(debt)}
                  onToggleStatus={() => handleToggleStatus(debt)}
                  onPay={() => setPayingDebt(debt)}
                  onHistory={() => setHistoryDebt(debt)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <DebtDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingDebt}
      />

      <DebtPaymentDialog
        open={Boolean(payingDebt)}
        onOpenChange={(open) => {
          if (!open) setPayingDebt(null);
        }}
        debt={payingDebt}
      />

      <DebtPaymentHistory
        open={Boolean(historyDebt)}
        onOpenChange={(open) => {
          if (!open) setHistoryDebt(null);
        }}
        debt={historyDebt}
        payments={payments}
      />

      <DeleteDebtDialog
        open={Boolean(deletingDebt)}
        onOpenChange={(open) => {
          if (!open) setDeletingDebt(null);
        }}
        debt={deletingDebt}
      />
    </>
  );
}
