"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/shared/money";
import { deleteDebtPayment } from "@/lib/actions/debts";
import { useI18n } from "@/components/providers/i18n-provider";
import { tanggal } from "@/lib/format";
import type { Debt, DebtPayment } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DebtPaymentHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: Debt | null;
  payments: DebtPayment[];
}

export function DebtPaymentHistory({
  open,
  onOpenChange,
  debt,
  payments,
}: DebtPaymentHistoryProps) {
  const { locale, t } = useI18n();
  const [isPending, startTransition] = React.useTransition();
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  if (!debt) return null;

  const rows = payments.filter((payment) => payment.debt_id === debt.id);

  const handleDelete = (paymentId: string) => {
    startTransition(async () => {
      const res = await deleteDebtPayment(paymentId);
      if (!res.ok) {
        toastError(res.error);
        return;
      }
      setConfirmId(null);
      toast.success(t.paymentCancelled);
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && isPending) return; onOpenChange(next); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.paymentHistoryTitle}</DialogTitle>
          <DialogDescription>
            {debt.counterparty} · {t.remainingDebt}{" "}
            <Money value={Number(debt.amount) - Number(debt.paid_amount)} />
          </DialogDescription>
        </DialogHeader>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {t.noPayments}
          </div>
        ) : (
          <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto">
            {rows.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-2 rounded-lg border bg-card p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold tabular-nums text-foreground">
                    <Money value={Number(payment.amount)} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tanggal(payment.paid_on, locale)}
                    {payment.notes ? ` · ${payment.notes}` : ""}
                  </p>
                </div>

                {confirmId === payment.id ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isPending}
                      onClick={() => handleDelete(payment.id)}
                      className="h-7 text-xs"
                    >
                      {isPending && (
                        <Loader2Icon className="mr-1 size-3.5 animate-spin" />
                      )}
                      {t.delete}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => setConfirmId(null)}
                      className="h-7 text-xs"
                    >
                      {t.cancel}
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setConfirmId(payment.id)}
                    title={t.cancelPayment}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2Icon className="size-3.5" />
                    <span className="sr-only">{t.cancelPayment}</span>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          {t.cancelPaymentNote}
        </p>
      </DialogContent>
    </Dialog>
  );
}
