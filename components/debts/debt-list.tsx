"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { DebtLedger } from "@/components/debts/debt-ledger";
import { DebtDialog } from "@/components/debts/debt-dialog";
import { DeleteDebtDialog } from "@/components/debts/delete-debt-dialog";
import { ReopenDebtDialog } from "@/components/debts/reopen-debt-dialog";
import { DebtPaymentDialog } from "@/components/debts/debt-payment-dialog";
import { DebtPaymentHistory } from "@/components/debts/debt-payment-history";
import { settleDebt } from "@/lib/actions/debts";
import { useI18n } from "@/components/providers/i18n-provider";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import type { Debt, DebtPayment } from "@/lib/types";
import { CheckCircle2Icon, HandCoinsIcon, PlusIcon } from "lucide-react";

export type DebtTab = "unpaid" | "paid" | "all";

interface DebtListProps {
  debts: Debt[];
  payments: DebtPayment[];
  status: DebtTab;
}

const EMPTY_CONFIG = {
  unpaid: { icon: HandCoinsIcon },
  paid: { icon: CheckCircle2Icon },
  all: { icon: HandCoinsIcon },
} as const;

export function DebtList({ debts, payments, status }: DebtListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingDebt, setEditingDebt] = React.useState<Debt | null>(null);
  const [deletingDebt, setDeletingDebt] = React.useState<Debt | null>(null);
  const [reopeningDebt, setReopeningDebt] = React.useState<Debt | null>(null);
  const [payingDebt, setPayingDebt] = React.useState<Debt | null>(null);
  const [historyDebt, setHistoryDebt] = React.useState<Debt | null>(null);
  const [isStatusPending, startStatusTransition] = React.useTransition();

  const emptyConfig = EMPTY_CONFIG[status];
  const EmptyIcon = emptyConfig.icon;
  const emptyTitle =
    status === "paid" ? t.debtEmptyPaidTitle : t.debtEmptyUnpaidTitle;
  const emptyDescription =
    status === "paid" ? t.debtEmptyPaidDesc : t.debtEmptyUnpaidDesc;

  const openAdd = () => {
    setEditingDebt(null);
    setDialogOpen(true);
  };

  const openEdit = (debt: Debt) => {
    setEditingDebt(debt);
    setDialogOpen(true);
  };

  const handleSettle = (debt: Debt) => {
    startStatusTransition(async () => {
      const res = await settleDebt(debt.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.debtSettled);
    });
  };

  const reopeningPaymentCount = reopeningDebt
    ? payments.filter((payment) => payment.debt_id === reopeningDebt.id).length
    : 0;

  const countLabel =
    status === "paid"
      ? t.debtCountPaid
      : status === "unpaid"
        ? t.debtCountActive
        : t.debtCountRecorded;
  const countLabelOne =
    status === "paid"
      ? t.debtCountPaidOne
      : status === "unpaid"
        ? t.debtCountActiveOne
        : t.debtCountRecordedOne;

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
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {debts.length}
                </span>{" "}
                {debts.length === 1 ? countLabelOne : countLabel}
              </p>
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
              isStatusPending={isStatusPending}
              onEdit={openEdit}
              onDelete={setDeletingDebt}
              onSettle={handleSettle}
              onReopen={setReopeningDebt}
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

      <ReopenDebtDialog
        open={Boolean(reopeningDebt)}
        onOpenChange={(open) => {
          if (!open) setReopeningDebt(null);
        }}
        debt={reopeningDebt}
        paymentCount={reopeningPaymentCount}
      />
    </>
  );
}
