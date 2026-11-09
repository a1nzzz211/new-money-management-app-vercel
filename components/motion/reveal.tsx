"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  EASE_OUT_CSS,
  SHOWCASE_DURATION,
} from "@/components/motion/motion-tokens";
import { cn } from "@/lib/utils";

/**
 * Scroll reveal without a motion runtime. The CSS fallback keeps content
 * visible when scripting is off, and reduced motion reveals it immediately.
 */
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
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal
      className={cn(
        "transition-[opacity,transform] motion-reduce:transition-none",
        visible ? "translate-y-0 opacity-100" : "opacity-0",
        className,
      )}
      style={{
        transitionDuration: `${SHOWCASE_DURATION}s`,
        transitionTimingFunction: EASE_OUT_CSS,
        transitionDelay: `${delay}s`,
        transform: visible ? undefined : `translateY(${y}px)`,
      }}
    >
      {children}
    </div>
  );
}
