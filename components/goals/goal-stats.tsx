import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { GoalWithProgress } from "@/lib/data";
import type { AppLocale } from "@/lib/types";
import { PiggyBankIcon, TargetIcon, TrendingUpIcon } from "lucide-react";

interface GoalStatsProps {
  goals: GoalWithProgress[];
  locale: AppLocale;
}

export function GoalStats({ goals, locale }: GoalStatsProps) {
  const t = getDictionary(locale);
  const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.saved), 0);
  const activeTarget = goals
    .filter((goal) => goal.status === "active")
    .reduce((sum, goal) => sum + Number(goal.target_amount), 0);

  const averageProgress =
    goals.length > 0
      ? goals.reduce((sum, goal) => {
          const target = Number(goal.target_amount);
          const saved = Number(goal.saved);
          const pct = target > 0 ? Math.min(saved / target, 1) * 100 : 0;
          return sum + pct;
        }, 0) / goals.length
      : 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.totalCollected}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-positive/10 text-positive ">
              <PiggyBankIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-positive  sm:text-lg">
            <Money value={totalSaved} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.goalTargetLabel}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <TargetIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            <Money value={activeTarget} />
          </p>
        </CardContent>
      </Card>

      <Card className="col-span-2 sm:col-span-1">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.averageProgress}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-info/10 text-info ">
              <TrendingUpIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-info  sm:text-lg">
            {averageProgress.toFixed(0)}%
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
