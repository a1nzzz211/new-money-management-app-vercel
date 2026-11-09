"use client";

import {
  ANALYTICS_RANGES,
  type AnalyticsRange,
} from "@/lib/analytics";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

interface TimeframeSelectorProps {
  value: AnalyticsRange;
  onChange: (range: AnalyticsRange) => void;
}

export function TimeframeSelector({ value, onChange }: TimeframeSelectorProps) {
  const { t } = useI18n();
  const rangeLabels: Record<AnalyticsRange, string> = {
    1: t.timeframe1,
    3: t.timeframe3,
    6: t.timeframe6,
    12: t.timeframe12,
  };

  return (
    <div
      role="group"
      aria-label={t.analysisTimeframeAria}
      className="inline-flex items-center gap-0.5 self-start rounded-lg border bg-muted/40 p-0.5"
    >
      {ANALYTICS_RANGES.map((range) => {
        const active = range === value;
        return (
          <button
            key={range}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(range)}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {rangeLabels[range]}
          </button>
        );
      })}
    </div>
  );
}
