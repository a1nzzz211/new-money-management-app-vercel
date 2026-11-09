"use client";

import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  isBefore,
  parseISO,
} from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { requiredPerMonth } from "@/lib/analytics";
import type { GoalWithProgress } from "@/lib/data";
import type { GoalStatus } from "@/lib/types";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import { tanggal, hariIni } from "@/lib/format";
import {
  ArchiveIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

interface GoalCardProps {
  goal: GoalWithProgress;
  isStatusPending: boolean;
  onEdit: () => void;
  onContribute: () => void;
  onDelete: () => void;
  onStatusChange: (status: GoalStatus) => void;
}

const STATUS_CONFIG = {
  active: {
    badge: "bg-brand/10 text-brand",
  },
  achieved: {
    badge: "bg-positive/10 text-positive ",
  },
  archived: {
    badge: "bg-muted text-muted-foreground",
  },
} as const;

export function GoalCard({
  goal,
  isStatusPending,
  onEdit,
  onContribute,
  onDelete,
  onStatusChange,
}: GoalCardProps) {
  const { locale, t } = useI18n();
  const target = Number(goal.target_amount);
  const saved = Number(goal.saved);
  const isAchieved = goal.status === "achieved" || saved >= target;
  const displayStatus =
    goal.status === "archived" ? "archived" : isAchieved ? "achieved" : "active";
  const config = STATUS_CONFIG[displayStatus];
  const statusLabel =
    displayStatus === "active"
      ? t.tabActive
      : displayStatus === "achieved"
        ? t.tabAchieved
        : t.archivedBadge;
  const progress = target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
  const remaining = Math.max(target - saved, 0);

  const today = parseISO(hariIni());
  const deadline = goal.deadline ? parseISO(goal.deadline) : null;
  const deadlinePast = deadline ? isBefore(deadline, today) : false;
  const daysLeft = deadline ? differenceInCalendarDays(deadline, today) : 0;
  const monthsLeft = deadline
    ? Math.max(1, differenceInCalendarMonths(deadline, today))
    : 0;
  const suggested =
    deadline && !isAchieved && !deadlinePast
      ? requiredPerMonth(target, saved, monthsLeft)
      : null;

  const deadlineLabel = deadline
    ? isAchieved
      ? t.tabAchieved
      : deadlinePast
        ? t.deadlinePassed
        : daysLeft === 0
          ? t.deadlineToday
          : daysLeft <= 31
            ? `${daysLeft} ${t.daysLeftSuffix}`
            : `${Math.floor(daysLeft / 30)} ${t.monthsLeftSuffix}`
    : null;

  const statusAction =
    goal.status === "archived"
      ? {
          next: "active" as const,
          label: t.activateAccount,
          icon: RotateCcwIcon,
        }
      : {
          next: "archived" as const,
          label: t.archiveAccount,
          icon: ArchiveIcon,
        };

  const canContribute = goal.status === "active" && !isAchieved;
  const StatusActionIcon = statusAction.icon;
  const progressColor = isAchieved
    ? "bg-positive"
    : goal.status === "archived"
      ? "bg-muted-foreground"
      : "bg-brand";

  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5", progressColor)}
      />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {goal.name}
          </p>
          <Badge
            variant="secondary"
            className={`mt-1 border-transparent text-xs font-medium ${config.badge}`}
          >
            {statusLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            title={t.editGoal}
            className="text-muted-foreground hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="sr-only">{t.editGoal}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onStatusChange(statusAction.next)}
            disabled={isStatusPending}
            title={statusAction.label}
            className="text-muted-foreground hover:text-foreground"
          >
            <StatusActionIcon className="size-3.5" />
            <span className="sr-only">{statusAction.label}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title={t.deleteGoal}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            <span className="sr-only">{t.deleteGoal}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.collected}
            </p>
            <p className="text-base font-bold tabular-nums text-foreground">
              <Money value={saved} />
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.goalTargetLabel}
            </p>
            <p className="text-base font-bold tabular-nums text-foreground">
              <Money value={target} />
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${progressColor}`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {isAchieved ? (
                t.goalAchievedLabel
              ) : (
                <>
                  {t.remainingLabel} <Money value={remaining} />
                </>
              )}
            </span>
            <span className="font-mono text-xs font-semibold text-foreground">
              {progress}%
            </span>
          </div>
        </div>

        {goal.deadline && deadlineLabel && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">
              {t.deadline} {tanggal(goal.deadline, locale)}
            </span>
            <span
              className={
                deadlinePast && !isAchieved
                  ? "font-medium text-negative "
                  : "font-medium text-foreground"
              }
            >
              {deadlineLabel}
            </span>
          </div>
        )}

        {suggested !== null && suggested > 0 && (
          <p className="text-xs text-muted-foreground">
            {t.estimateSetAsideBefore}{" "}
            <span className="font-semibold text-foreground">
              <Money value={suggested} />
            </span>{" "}
            {t.estimateSetAsideAfter}
          </p>
        )}

        {goal.unlinkedContributions > 0 && (
          <p className="rounded-md bg-warning/10 px-2 py-1.5 text-xs text-warning ">
            {goal.unlinkedContributions}{" "}
            {t.unlinkedContributionsSuffix}
          </p>
        )}

        {canContribute && (
          <Button
            onClick={onContribute}
            size="sm"
            className="mt-auto w-full gap-1.5"
          >
            <PlusIcon className="size-4" />
            {t.addContribution}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
