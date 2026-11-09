import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * First-paint reveal for above-the-fold content. Unlike `Reveal`, this renders
 * no Motion initial style, so the server HTML is visible even before hydration.
 */
export function RevealCss({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const style: CSSProperties | undefined = delay
    ? { animationDelay: `${delay}s` }
    : undefined;

  return (
    <div data-reveal className={cn("animate-reveal", className)} style={style}>
      {children}
    </div>
  );
}
