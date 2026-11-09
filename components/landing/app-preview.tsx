"use client";

import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeftRightIcon,
  LayoutDashboardIcon,
  PiggyBankIcon,
  TargetIcon,
  type LucideIcon,
} from "lucide-react";
import { MotionProvider } from "@/components/motion/motion-provider";
import { SlidingPill } from "@/components/motion/sliding-pill";
import {
  EASE_OUT,
  SPRING,
  UI_DURATION,
} from "@/components/motion/motion-tokens";
import type {
  PreviewSection,
  PreviewSectionId,
} from "@/lib/landing-preview";
import { cn } from "@/lib/utils";

const ICONS: Record<PreviewSectionId, LucideIcon> = {
  dashboard: LayoutDashboardIcon,
  transactions: ArrowLeftRightIcon,
  budgets: TargetIcon,
  savings: PiggyBankIcon,
};

function HudCorners() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
      <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
      <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
      <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
    </span>
  );
}

export function AppPreview({
  sections,
  label,
}: {
  sections: PreviewSection[];
  label: string;
}) {
  const [activeId, setActiveId] = useState<PreviewSectionId>(sections[0].id);
  const active =
    sections.find((section) => section.id === activeId) ?? sections[0];

  return (
    <MotionProvider>
      <section
        aria-label={label}
        className="relative overflow-hidden rounded-2xl border bg-card shadow-sm"
      >
      <div aria-hidden className="h-0.5 w-full bg-brand-bright" />

      <div className="grid sm:grid-cols-[160px_1fr]">
        <div className="flex gap-1 overflow-x-auto border-b p-2 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-r sm:p-3">
          {sections.map((section) => {
            const Icon = ICONS[section.id];
            const isActive = section.id === active.id;

            return (
              <button
                key={section.id}
                type="button"
                aria-pressed={isActive}
                aria-label={section.label}
                aria-controls="landing-preview-panel"
                onClick={() => setActiveId(section.id)}
                className={cn(
                  "group relative flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-full",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive ? (
                  <SlidingPill
                    layoutId="landing-preview-pill"
                    className="bg-brand-bright/10"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 size-4",
                    isActive && "text-brand",
                  )}
                />
                <span className="relative z-10 hidden sm:inline">
                  {section.label}
                </span>
              </button>
            );
          })}
        </div>

        <div
          id="landing-preview-panel"
          aria-live="polite"
          aria-atomic="true"
          className="flex min-h-[220px] flex-1 flex-col p-4 sm:p-6"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <m.div
              key={active.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: UI_DURATION, ease: EASE_OUT }}
              className="flex flex-1 flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  {active.caption}
                </p>
                <div className="flex items-baseline gap-2">
                  <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                    {active.value}
                  </p>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium",
                      active.delta.startsWith("-")
                        ? "bg-negative/10 text-negative"
                        : "bg-positive/10 text-positive",
                    )}
                  >
                    {active.delta}
                  </span>
                </div>
              </div>

              <div
                aria-hidden
                className="mt-auto flex h-24 items-end gap-1.5 sm:gap-2"
              >
                {active.bars.map((bar, index) => (
                  <m.span
                    key={`${active.id}-${index}`}
                    className="h-full w-full rounded-t-sm bg-brand-bright/70"
                    style={{ transformOrigin: "bottom" }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: bar / 100 }}
                    transition={{ ...SPRING, delay: index * 0.025 }}
                  />
                ))}
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>

        <HudCorners />
      </section>
    </MotionProvider>
  );
}
