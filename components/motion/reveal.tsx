"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { EASE_OUT, SHOWCASE_DURATION } from "@/components/motion/motion-tokens";

export function Reveal({
  children,
  delay = 0,
  y = 12,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: SHOWCASE_DURATION, delay, ease: EASE_OUT }}
    >
      {children}
    </m.div>
  );
}
