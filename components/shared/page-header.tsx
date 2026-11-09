import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  tour?: string;
}

/** Shared lab-style page header: mono eyebrow, strong title, optional actions. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
  tour,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between",
        className,
      )}
      data-tour={tour}
    >
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <div className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {description}
          </div>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
