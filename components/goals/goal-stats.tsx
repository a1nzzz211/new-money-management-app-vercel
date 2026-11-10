import { MetricCard } from "@/components/shared/metric-card";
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
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <MetricCard
        label={t.totalCollected}
        value={<Money value={totalSaved} />}
        icon={PiggyBankIcon}
        tone="positive"
      />
      <MetricCard
        label={t.goalTargetLabel}
        value={<Money value={activeTarget} />}
        icon={TargetIcon}
        tone="neutral"
      />
      <MetricCard
        className="col-span-2 sm:col-span-1"
        label={t.averageProgress}
        value={`${averageProgress.toFixed(0)}%`}
        icon={TrendingUpIcon}
        tone="info"
      />
    </div>
  );
}
