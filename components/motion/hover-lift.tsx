"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { EASE_OUT, UI_DURATION } from "@/components/motion/motion-tokens";

export function HoverLift({
  children,
  className,
  lift = 2,
}: {
  children: ReactNode;
  className?: string;
  lift?: number;
}) {
  return (
    <m.div
      className={className}
      whileHover={{ y: -lift }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: UI_DURATION, ease: EASE_OUT }}
    >
      {children}
    </m.div>
  );
}
