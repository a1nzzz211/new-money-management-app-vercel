import { cn } from "@/lib/utils";

/** Thin corner marks used by the lab surfaces. */
export function HudCorners({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
      <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
      <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
      <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
    </span>
  );
}
