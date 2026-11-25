"use client";

import * as React from "react";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { namaBulanPendek, tanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MonthTotals, TrendGranularity } from "@/lib/analytics";

interface MonthlyTrendChartProps {
  data: MonthTotals[];
  range: number;
  granularity: TrendGranularity;
}

/**
 * Dependency-free trend chart. Income/expense are bars; savings and net are
 * SVG lines on the same scale. Keeps the 320px footprint of the old chart
 * without shipping a charting library.
 */
export function MonthlyTrendChart({
  data,
  range,
  granularity,
}: MonthlyTrendChartProps) {
  const { format, formatShort } = useCurrency();
  const { locale, t } = useI18n();
  const [active, setActive] = React.useState<number | null>(null);
  const isDaily = granularity === "day";
  const hasData =
    data.length > 0 &&
    data.some((d) => d.income > 0 || d.expense > 0 || d.savings > 0);

  if (!hasData) {
    return (
      <div className="flex h-[320px] w-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        {t.noTrendDataBefore} {range} {t.noTrendDataAfter}
      </div>
    );
  }

  const points = data.map((item) => ({
    ...item,
    label: isDaily
      ? tanggalPendek(item.month, locale)
      : namaBulanPendek(item.month, locale),
  }));
  const values = points.flatMap((point) => [
    point.income,
    point.expense,
    point.savings,
    point.net,
  ]);
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const zeroFromBottom = (max / span) * 100;
  const y = (value: number) => ((max - value) / span) * 100;
  const barHeight = (value: number) => (Math.abs(value) / span) * 100;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(points.length / (isDaily ? 7 : 12)));
  const activePoint =
    active !== null ? points[active] : points[points.length - 1];

  const linePoints = (key: "savings" | "net") =>
    points
      .map(
        (point, index) =>
          `${((index + 0.5) / points.length) * 100},${y(point[key])}`,
      )
      .join(" ");

  return (
    <div className="w-full pt-2">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {activePoint?.label}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
            <span className="tabular-nums text-positive">
              {format(activePoint?.income ?? 0)}
            </span>
            <span className="tabular-nums text-negative">
              {format(activePoint?.expense ?? 0)}
            </span>
            <span className="tabular-nums text-info">
              {format(activePoint?.savings ?? 0)}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {format(activePoint?.net ?? 0)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-positive" />
            {t.income}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-negative" />
            {t.expense}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-info" />
            {t.typeSavings}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-muted-foreground" />
            {t.netBalance}
          </span>
        </div>
      </div>

      <div className="relative h-[260px] pl-12">
        <div className="absolute inset-y-0 left-0 w-11">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 font-mono text-[9px] tabular-nums text-muted-foreground"
              style={{ top: `${tick * 100}%` }}
            >
              {formatShort(max - tick * span)}
            </span>
          ))}
        </div>

        <div className="absolute inset-y-0 left-12 right-0">
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden
              className="absolute inset-x-0 border-t border-border/50"
              style={{ top: `${tick * 100}%` }}
            />
          ))}

          {min < 0 ? (
            <div
              aria-hidden
              className="absolute inset-x-0 border-t border-border"
              style={{ top: `${y(0)}%` }}
            />
          ) : null}

          <div className="absolute inset-0">
            <div className="absolute inset-0 flex items-stretch gap-1">
              {points.map((point, index) => (
                <button
                  key={point.month}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  aria-label={`${point.label}: ${t.income} ${format(point.income)}, ${t.expense} ${format(point.expense)}, ${t.typeSavings} ${format(point.savings)}, ${t.netBalance} ${format(point.net)}`}
                  className={cn(
                    "relative h-full flex-1 cursor-default rounded-sm outline-none transition-colors focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-brand/40",
                    active === index && "bg-muted/40",
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute left-0 w-1/2 rounded-t-sm bg-positive/80"
                    style={{
                      bottom: `${zeroFromBottom}%`,
                      height: `${barHeight(point.income)}%`,
                      minHeight: point.income > 0 ? 1 : 0,
                    }}
                  />
                  <span
                    aria-hidden
                    className="absolute right-0 w-1/2 rounded-t-sm bg-negative/80"
                    style={{
                      bottom: `${zeroFromBottom}%`,
                      height: `${barHeight(point.expense)}%`,
                      minHeight: point.expense > 0 ? 1 : 0,
                    }}
                  />
                </button>
              ))}
            </div>

            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <polyline
                points={linePoints("savings")}
                fill="none"
                stroke="var(--info)"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={linePoints("net")}
                fill="none"
                stroke="var(--muted-foreground)"
                strokeWidth={2}
                strokeDasharray="5 4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="mt-2 flex gap-1 pl-12">
        {points.map((point, index) => (
          <span
            key={point.month}
            className={cn(
              "flex-1 text-center font-mono text-[9px] uppercase tracking-wider transition-colors",
              active === index ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {index % labelStep === 0 || index === points.length - 1
              ? point.label
              : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
