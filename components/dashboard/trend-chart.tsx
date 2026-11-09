"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { useReducedMotion } from "motion/react";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { namaBulanPendek } from "@/lib/format";
import type { MonthTotals } from "@/lib/analytics";

interface TrendChartProps {
  data: MonthTotals[];
}

function ChartCursor({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
}: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={6}
      ry={6}
      fill="var(--chart-cursor)"
      stroke="var(--chart-cursor-stroke)"
      strokeWidth={1}
    />
  );
}

export function TrendChart({ data }: TrendChartProps) {
  const { format, formatShort } = useCurrency();
  const { locale, t } = useI18n();
  const reduceMotion = useReducedMotion();

  if (
    !data ||
    data.length === 0 ||
    data.every((d) => d.income === 0 && d.expense === 0)
  ) {
    return (
      <div className="flex h-[280px] w-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        {t.noTrendData}
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: namaBulanPendek(d.month, locale),
    [t.income]: d.income,
    [t.expense]: d.expense,
  }));

  return (
    <div className="h-[300px] w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            className="stroke-muted/40"
          />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatShort(v)}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            cursor={<ChartCursor />}
            formatter={(value: unknown) => [format(Number(value)), ""]}
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              boxShadow: "0 4px 12px rgb(0 0 0 / 0.12)",
              color: "var(--popover-foreground)",
            }}
            labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ paddingBottom: "16px", fontSize: "12px" }}
          />
          <Bar
            dataKey={t.income}
            fill="var(--positive)"
            radius={[6, 6, 2, 2]}
            maxBarSize={32}
            isAnimationActive={!reduceMotion}
            animationBegin={0}
            animationDuration={600}
            animationEasing="ease-out"
          />
          <Bar
            dataKey={t.expense}
            fill="var(--negative)"
            radius={[6, 6, 2, 2]}
            maxBarSize={32}
            isAnimationActive={!reduceMotion}
            animationBegin={0}
            animationDuration={600}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
