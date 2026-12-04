"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { postMonthlyIncome } from "@/lib/actions/incomes";
import { useI18n } from "@/components/providers/i18n-provider";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Money } from "@/components/shared/money";
import { Loader2Icon, PlayIcon } from "lucide-react";

export interface DueItem {
  name: string;
  amount: number;
  kind: "income" | "expense";
}

interface PostDueButtonProps {
  due: DueItem[];
  month: string;
  today: string;
}

function DueGroup({
  label,
  items,
}: {
  label: string;
  items: DueItem[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => (
          <li
            key={`${item.name}-${index}`}
            className="flex items-center gap-2 text-xs"
          >
            <span className="truncate font-medium text-foreground">
              {item.name}
            </span>
            <span
              aria-hidden
              className="flex-1 border-b-2 border-dotted border-muted-foreground/60"
            />
            <Money
              value={item.amount}
              className="shrink-0 font-medium text-foreground"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PostDueButton({ due, month, today }: PostDueButtonProps) {
  const { t } = useI18n();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [isPosting, startPosting] = React.useTransition();

  const incomeDue = due.filter((item) => item.kind === "income");
  const billDue = due.filter((item) => item.kind === "expense");

  const runPost = () => {
    startPosting(async () => {
      const res = await postMonthlyIncome(month, today);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      if (res.created === 0) {
        toast.info(t.noScheduleDue);
        return;
      }

      toast.success(
        `${res.created} ${res.created === 1 ? t.postedCountOne : t.postedCount}`,
      );
    });
  };

  const handleClick = () => {
    if (due.length > 0) {
      setConfirmOpen(true);
      return;
    }

    runPost();
  };

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handleClick}
        disabled={isPosting}
        className="gap-1.5"
        data-tour="pemasukan-post"
      >
        {isPosting ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <PlayIcon className="size-4" />
        )}
        {t.postDue}
      </Button>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (!next && isPosting) return;
          setConfirmOpen(next);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.postDueConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.postDueConfirmDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex max-h-56 flex-col gap-3 overflow-y-auto rounded-lg border bg-muted/30 p-3">
            <DueGroup label={t.postDueGroupIncome} items={incomeDue} />
            <DueGroup label={t.postDueGroupBills} items={billDue} />
          </div>

          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPosting}
              onClick={() => setConfirmOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              disabled={isPosting}
              onClick={() => {
                setConfirmOpen(false);
                runPost();
              }}
            >
              {isPosting && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
              {t.postDueConfirmAction}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
