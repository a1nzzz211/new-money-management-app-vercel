"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { DebtLedger } from "@/components/debts/debt-ledger";
import { DebtDialog } from "@/components/debts/debt-dialog";
import { DeleteDebtDialog } from "@/components/debts/delete-debt-dialog";
import { DebtPaymentDialog } from "@/components/debts/debt-payment-dialog";
import { DebtPaymentHistory } from "@/components/debts/debt-payment-history";
import { reopenDebt, settleDebt } from "@/lib/actions/debts";
import { useI18n } from "@/components/providers/i18n-provider";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import type { Debt, DebtPayment, DebtDirection } from "@/lib/types";
import { CheckCircle2Icon, HandCoinsIcon, PlusIcon } from "lucide-react";

export type DebtTab = "unpaid" | "paid" | "all";

interface DebtListProps {
  debts: Debt[];
  payments: DebtPayment[];
  status: DebtTab;
  direction: DebtDirection;
}

const EMPTY_CONFIG = {
  unpaid: { icon: HandCoinsIcon },
  paid: { icon: CheckCircle2Icon },
  all: { icon: HandCoinsIcon },
} as const;

export function DebtList({
  debts,
  payments,
  status,
  direction,
}: DebtListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingDebt, setEditingDebt] = React.useState<Debt | null>(null);
  const [deletingDebt, setDeletingDebt] = React.useState<Debt | null>(null);
  const [payingDebt, setPayingDebt] = React.useState<Debt | null>(null);
  const [historyDebt, setHistoryDebt] = React.useState<Debt | null>(null);
  const [isStatusPending, startStatusTransition] = React.useTransition();

  const emptyConfig = EMPTY_CONFIG[status];
  const EmptyIcon = emptyConfig.icon;
  const emptyTitle =
    direction === "receivable"
      ? t.debtEmptyReceivableTitle
      : status === "paid"
        ? t.debtEmptyPaidTitle
        : t.debtEmptyUnpaidTitle;
  const emptyDescription =
    direction === "receivable"
      ? t.debtEmptyReceivableDesc
      : status === "paid"
        ? t.debtEmptyPaidDesc
        : t.debtEmptyUnpaidDesc;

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
        toastError(res.error);
        return;
      }

      toast.success(
        isPaid ? t.debtMarkedUnpaid : t.debtSettled,
      );
    });
  };

  const countLabel =
    status === "paid"
      ? t.debtCountPaid
      : status === "unpaid"
        ? t.debtCountActive
        : t.debtCountRecorded;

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
                {emptyTitle}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {emptyDescription}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="hutang-add">
              <PlusIcon className="size-4" />
              {t.addDebt}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t.debtTitle}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {debts.length}
                  </span>{" "}
                  {countLabel}
                </p>
              </div>
              <Button
                onClick={openAdd}
                size="sm"
                className="gap-1.5 self-start sm:self-auto"
                data-tour="hutang-add"
              >
                <PlusIcon className="size-4" />
                {t.addDebt}
              </Button>
            </div>

            <DebtLedger
              debts={debts}
              direction={direction}
              isStatusPending={isStatusPending}
              onEdit={openEdit}
              onDelete={setDeletingDebt}
              onToggleStatus={handleToggleStatus}
              onPay={setPayingDebt}
              onHistory={setHistoryDebt}
            />
          </>
        )}
      </div>

      <DebtDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingDebt}
        defaultDirection={direction}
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
