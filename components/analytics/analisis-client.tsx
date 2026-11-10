"use client";

import * as React from "react";
import Link from "next/link";
import {
  DEFAULT_ANALYTICS_RANGE,
  parseAnalyticsRange,
  type AnalyticsRange,
  type AnalyticsSnapshot,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { TimeframeSelector } from "@/components/analytics/timeframe-selector";
import { AnalyticsStats } from "@/components/analytics/analytics-stats";
import { MonthlyTrendChart } from "@/components/analytics/monthly-trend-chart";
import { CategoryRanking } from "@/components/analytics/category-ranking";
import { ReportHeadline } from "@/components/analytics/report-headline";
import { useI18n } from "@/components/providers/i18n-provider";
import { ArrowRightIcon, BarChart3Icon, PrinterIcon } from "lucide-react";

interface AnalisisClientProps {
  initialRange: AnalyticsRange;
  snapshots: Record<AnalyticsRange, AnalyticsSnapshot>;
}

export function AnalisisClient({
  initialRange,
  snapshots,
}: AnalisisClientProps) {
  const { t } = useI18n();
  const [range, setRange] = React.useState<AnalyticsRange>(initialRange);

  const selectRange = React.useCallback((next: AnalyticsRange) => {
    setRange(next);

    const url = new URL(window.location.href);
    if (next === DEFAULT_ANALYTICS_RANGE) {
      url.searchParams.delete("range");
    } else {
      url.searchParams.set("range", String(next));
    }
    window.history.replaceState(null, "", url.toString());
  }, []);

  React.useEffect(() => {
    const syncFromUrl = () => {
      const value = new URLSearchParams(window.location.search).get("range");
      setRange(parseAnalyticsRange(value));
    };
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const snapshot = snapshots[range];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.reportsTitle}
        tour="analisis-header"
        description={
          <>
            {t.reportsSummaryBefore}{" "}
            <span className="font-semibold text-foreground">
              {range} {t.monthsSuffix}
            </span>
            .
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div data-tour="analisis-range">
              <TimeframeSelector value={range} onChange={selectRange} />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => window.print()}
            >
              <PrinterIcon className="size-3.5" />
              {t.printReport}
            </Button>
          </div>
        }
      />

      {!snapshot.hasTransactions ? (
        <div className="flex min-h-[360px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <BarChart3Icon className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {t.analysisEmptyTitle}
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {t.analysisEmptyDesc}
            </p>
          </div>
          <Link
            href="/transaksi"
            className={cn(buttonVariants({ size: "sm" }), "mt-2 gap-1.5")}
          >
            {t.addTransaction}
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      ) : (
        <>
          <ReportHeadline
            range={range}
            topCategory={snapshot.categories[0] ?? null}
            dailyAverage={snapshot.dailyAverage}
            savingsRate={snapshot.savingsRate}
            adherence={snapshot.adherence}
          />

          <div data-tour="analisis-stats">
            <AnalyticsStats
              income={snapshot.totals.income}
              expense={snapshot.totals.expense}
              savings={snapshot.totals.savings}
              debtOut={snapshot.totals.debtOut}
              net={snapshot.totals.net}
            />
          </div>

          <Card data-tour="analisis-trend">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                {t.cashFlowTrend}
              </CardTitle>
              <CardDescription>
                {t.cashFlowTrendDescBefore}{" "}
                {snapshot.granularity === "day" ? t.dayUnit : t.monthUnit}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MonthlyTrendChart
                data={snapshot.series}
                range={range}
                granularity={snapshot.granularity}
              />
            </CardContent>
          </Card>

          <Card data-tour="analisis-category">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                {t.expenseDistribution}
              </CardTitle>
              <CardDescription>{t.expenseDistributionDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryRanking data={snapshot.categories} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
