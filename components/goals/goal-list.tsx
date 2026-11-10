"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { GoalCard } from "@/components/goals/goal-card";
import { GoalDialog } from "@/components/goals/goal-dialog";
import { ContributionDialog } from "@/components/goals/contribution-dialog";
import { DeleteGoalDialog } from "@/components/goals/delete-goal-dialog";
import { updateGoalStatus } from "@/lib/actions/goals";
import { useI18n } from "@/components/providers/i18n-provider";
import type { GoalWithProgress } from "@/lib/data";
import type { GoalStatus, SavingsAccountBalance } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import {
  ArchiveIcon,
  PlusIcon,
  TargetIcon,
  TrophyIcon,
} from "lucide-react";

interface GoalListProps {
  goals: GoalWithProgress[];
  status: GoalStatus;
  savingsAccounts: SavingsAccountBalance[];
  netAvailable: number;
}

const EMPTY_CONFIG = {
  active: {
    icon: TargetIcon,
  },
  achieved: {
    icon: TrophyIcon,
  },
  archived: {
    icon: ArchiveIcon,
  },
} as const;

export function GoalList({
  goals,
  status,
  savingsAccounts,
  netAvailable,
}: GoalListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] =
    React.useState<GoalWithProgress | null>(null);
  const [contributingGoal, setContributingGoal] =
    React.useState<GoalWithProgress | null>(null);
  const [deletingGoal, setDeletingGoal] =
    React.useState<GoalWithProgress | null>(null);
  const [isStatusPending, startStatusTransition] = React.useTransition();

  const emptyConfig = EMPTY_CONFIG[status];
  const EmptyIcon = emptyConfig.icon;
  const emptyTitle =
    status === "active"
      ? t.goalEmptyActiveTitle
      : status === "achieved"
        ? t.goalEmptyAchievedTitle
        : t.goalEmptyArchivedTitle;
  const emptyDescription =
    status === "active"
      ? t.goalEmptyActiveDesc
      : status === "achieved"
        ? t.goalEmptyAchievedDesc
        : t.goalEmptyArchivedDesc;
  const countLabel =
    status === "active"
      ? t.goalCountActive
      : status === "achieved"
        ? t.goalCountAchieved
        : t.goalCountArchived;
  const countLabelOne =
    status === "active"
      ? t.goalCountActiveOne
      : status === "achieved"
        ? t.goalCountAchievedOne
        : t.goalCountArchivedOne;

  const openAdd = () => {
    setEditingGoal(null);
    setDialogOpen(true);
  };

  const openEdit = (goal: GoalWithProgress) => {
    setEditingGoal(goal);
    setDialogOpen(true);
  };

  const handleStatusChange = (goal: GoalWithProgress, next: GoalStatus) => {
    startStatusTransition(async () => {
      const res = await updateGoalStatus(goal.id, next);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(
        next === "active" ? t.goalActivated : t.goalArchived,
      );
    });
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        {goals.length === 0 ? (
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
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="goals-add">
              <PlusIcon className="size-4" />
              {t.createGoal}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t.goalsTitle}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {goals.length}
                  </span>{" "}
                  {goals.length === 1 ? countLabelOne : countLabel}
                </p>
              </div>
              <Button
                onClick={openAdd}
                size="sm"
                className="gap-1.5 self-start sm:self-auto"
                data-tour="goals-add"
              >
                <PlusIcon className="size-4" />
                {t.createGoal}
              </Button>
            </div>

            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  isStatusPending={isStatusPending}
                  onEdit={() => openEdit(goal)}
                  onContribute={() => setContributingGoal(goal)}
                  onDelete={() => setDeletingGoal(goal)}
                  onStatusChange={(next) => handleStatusChange(goal, next)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <GoalDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingGoal}
        savingsAccounts={savingsAccounts}
      />

      <ContributionDialog
        open={Boolean(contributingGoal)}
        onOpenChange={(open) => {
          if (!open) setContributingGoal(null);
        }}
        goal={contributingGoal}
        savingsAccounts={savingsAccounts}
        netAvailable={netAvailable}
      />

      <DeleteGoalDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(open) => {
          if (!open) setDeletingGoal(null);
        }}
        goal={deletingGoal}
      />
    </>
  );
}
