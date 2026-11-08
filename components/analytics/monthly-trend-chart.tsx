"use client";

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { namaBulanPendek, tanggalPendek } from "@/lib/format";
import type { MonthTotals, TrendGranularity } from "@/lib/analytics";

interface MonthlyTrendChartProps {
  data: MonthTotals[];
  range: number;
  granularity: TrendGranularity;
}

export function MonthlyTrendChart({
  data,
  range,
  granularity,
}: MonthlyTrendChartProps) {
  const { format, formatShort } = useCurrency();
  const { locale, t } = useI18n();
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

  const chartData = data.map((d) => ({
    name: isDaily
      ? tanggalPendek(d.month, locale)
      : namaBulanPendek(d.month, locale),
    [t.income]: d.income,
    [t.expense]: d.expense,
    [t.typeSavings]: d.savings,
    [t.netBalance]: d.net,
  }));

  return (
    <div className="h-[320px] w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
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
            minTickGap={isDaily ? 24 : 4}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatShort(value)}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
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
            maxBarSize={isDaily ? 14 : 32}
            isAnimationActive={false}
          />
          <Bar
            dataKey={t.expense}
            fill="var(--negative)"
            radius={[6, 6, 2, 2]}
            maxBarSize={isDaily ? 14 : 32}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey={t.typeSavings}
            stroke="var(--info)"
            strokeWidth={2}
            dot={isDaily ? false : { r: 3 }}
            activeDot={isDaily ? false : { r: 5 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey={t.netBalance}
            stroke="var(--muted-foreground)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
