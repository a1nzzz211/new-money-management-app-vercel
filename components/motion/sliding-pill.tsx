"use client";

import { m } from "motion/react";
import { SPRING } from "@/components/motion/motion-tokens";
import { cn } from "@/lib/utils";

export function SlidingPill({
  layoutId,
  className,
}: {
  layoutId: string;
  className?: string;
}) {
  return (
    <m.span
      aria-hidden
      layoutId={layoutId}
      transition={SPRING}
      className={cn("absolute inset-0 rounded-lg bg-brand/10", className)}
    />
  );
}
