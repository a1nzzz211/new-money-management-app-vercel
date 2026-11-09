"use client";

import { useState } from "react";
import { m } from "motion/react";
import {
  EASE_OUT,
  SPRING,
} from "@/components/motion/motion-tokens";
import {
  FALLBACK_RATES,
  formatMoney,
  formatMoneyShort,
} from "@/lib/currency";
import { cn } from "@/lib/utils";

export interface MonthPoint {
  label: string;
  income: number;
  expense: number;
}

const money = (value: number) =>
  formatMoney(value, {
    currency: "IDR",
    locale: "id",
    rates: FALLBACK_RATES,
  });

const short = (value: number) =>
  formatMoneyShort(value, {
    currency: "IDR",
    locale: "id",
    rates: FALLBACK_RATES,
  });

export function LabChart({ data }: { data: MonthPoint[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const active =
    hovered !== null && data[hovered] ? data[hovered] : data[data.length - 1];
  const max = Math.max(
    ...data.flatMap((point) => [point.income, point.expense]),
    1,
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {active.label} 2026
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-lg font-semibold tabular-nums text-positive">
              {money(active.income)}
            </span>
            <span className="text-lg font-semibold tabular-nums text-negative">
              {money(active.expense)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-positive" />
            Pemasukan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-negative" />
            Pengeluaran
          </span>
        </div>
      </div>

      <div className="relative h-[240px] pl-10">
        <div className="absolute inset-y-0 left-0 w-9">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 font-mono text-[9px] tabular-nums text-muted-foreground"
              style={{ top: `${(1 - tick) * 100}%` }}
            >
              {short(max * tick)}
            </span>
          ))}
        </div>

        <div className="absolute inset-y-0 left-10 right-0">
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden
              className="absolute inset-x-0 border-t border-border/50"
              style={{ top: `${(1 - tick) * 100}%` }}
            />
          ))}

          <div className="absolute inset-0 flex items-end gap-2">
            {data.map((point, index) => (
              <div
                key={point.label}
                className="relative flex h-full flex-1 items-end justify-center gap-1"
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                {hovered === index ? (
                  <m.div
                    layoutId="lab-chart-hover"
                    transition={SPRING}
                    className="absolute inset-y-0 -inset-x-1 rounded-lg bg-foreground/[0.04] dark:bg-white/[0.05]"
                  />
                ) : null}
                <m.div
                  className="relative w-1/2 max-w-3 rounded-t-sm bg-positive"
                  style={{ height: "100%", transformOrigin: "bottom" }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: point.income / max }}
                  transition={{ duration: 0.6, ease: EASE_OUT }}
                />
                <m.div
                  className="relative w-1/2 max-w-3 rounded-t-sm bg-negative"
                  style={{ height: "100%", transformOrigin: "bottom" }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: point.expense / max }}
                  transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.04 }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2 flex gap-2 pl-10">
        {data.map((point, index) => (
          <span
            key={point.label}
            className={cn(
              "flex-1 text-center font-mono text-[9px] uppercase tracking-wider transition-colors",
              hovered === index
                ? "text-foreground"
                : "text-muted-foreground",
            )}
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}
