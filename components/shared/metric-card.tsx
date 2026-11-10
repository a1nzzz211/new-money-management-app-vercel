import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  brand: {
    icon: "bg-brand/10 text-brand",
    value: "text-foreground",
  },
  positive: {
    icon: "bg-positive/10 text-positive",
    value: "text-positive",
  },
  negative: {
    icon: "bg-negative/10 text-negative",
    value: "text-negative",
  },
  warning: {
    icon: "bg-warning/10 text-warning",
    value: "text-warning",
  },
  info: {
    icon: "bg-info/10 text-info",
    value: "text-info",
  },
  neutral: {
    icon: "bg-muted text-muted-foreground",
    value: "text-foreground",
  },
} as const;

export type MetricTone = keyof typeof TONES;

interface MetricCardProps {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon: LucideIcon;
  tone?: MetricTone;
  focal?: boolean;
  className?: string;
}

/** Compact lab metric. Use `focal` for the one metric that should lead the page. */
export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "brand",
  focal = false,
  className,
}: MetricCardProps) {
  const config = TONES[tone];

  if (focal) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border bg-card p-5",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {label}
            </p>
            <div className="mt-2 h-0.5 w-8 rounded-full bg-brand" />
          </div>
          <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-4" />
          </div>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        {note ? (
          <p className="mt-1.5 text-xs text-muted-foreground">{note}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-card p-4",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <div
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            config.icon,
          )}
        >
          <Icon className="size-3.5" />
        </div>
      </div>
      <p
        className={cn(
          "mt-3 text-lg font-semibold tabular-nums",
          config.value,
        )}
      >
        {value}
      </p>
      {note ? (
        <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}
