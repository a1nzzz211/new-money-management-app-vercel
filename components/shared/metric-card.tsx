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
          "relative overflow-hidden rounded-xl bg-primary p-4 text-primary-foreground dark:bg-brand-soft dark:text-foreground",
          className,
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary-foreground/60 dark:text-muted-foreground">
                {label}
              </p>
              <div className="mt-2 h-0.5 w-8 rounded-full bg-brand-bright dark:bg-brand" />
            </div>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground/10 dark:bg-brand/15 dark:text-brand">
              <Icon className="size-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
          {note ? (
            <p className="mt-1 text-[11px] text-primary-foreground/60 dark:text-muted-foreground">
              {note}
            </p>
          ) : null}
        </div>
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
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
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
        <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}
