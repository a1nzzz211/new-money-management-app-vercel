"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteGoal } from "@/lib/actions/goals";
import { useI18n } from "@/components/providers/i18n-provider";
import type { GoalWithProgress } from "@/lib/data";
import { Money } from "@/components/shared/money";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteGoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: GoalWithProgress | null;
}

export function DeleteGoalDialog({
  open,
  onOpenChange,
  goal,
}: DeleteGoalDialogProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!goal) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteGoal(goal.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.goalDeleted);
      onOpenChange(false);
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && isPending) return; onOpenChange(next); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2Icon className="size-5" />
          </div>
          <AlertDialogTitle>{t.deleteGoalTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.deleteGoalDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between font-medium text-foreground">
            <span>{goal.name}</span>
            <span className="font-semibold tabular-nums">
              <Money value={Number(goal.saved)} />
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{t.fundsCollected}</span>
            <span>{t.goalTargetLabel} <Money value={Number(goal.target_amount)} /></span>
          </div>
        </div>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleDelete}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.deleteGoal}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
