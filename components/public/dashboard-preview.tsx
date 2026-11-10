"use client";

import { useState } from "react";
import { m } from "motion/react";
import {
  ArrowLeftRightIcon,
  LayoutDashboardIcon,
  PiggyBankIcon,
  TargetIcon,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { EASE_OUT } from "@/components/motion/motion-tokens";
import { MotionProvider } from "@/components/motion/motion-provider";
import { SlidingPill } from "@/components/motion/sliding-pill";
import { FALLBACK_RATES, formatMoney } from "@/lib/currency";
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

const STRIP = [
  { key: "income", value: 18_500_000, tone: "text-positive" },
  { key: "expense", value: 7_420_000, tone: "text-negative" },
  { key: "savings", value: 6_000_000, tone: "text-info" },
] as const;

function Corners() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
      <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
      <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
      <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
    </span>
  );
}

export function DashboardPreview({
  sections,
  label,
}: {
  sections: PreviewSection[];
  label: string;
}) {
  const { locale, t } = useI18n();
  const [activeId, setActiveId] = useState<PreviewSectionId>(sections[0].id);
  const active =
    sections.find((section) => section.id === activeId) ?? sections[0];
  const stripLabels = {
    income: t.typeIncome,
    expense: t.typeExpense,
    savings: t.navSavings,
  };

  return (
    <MotionProvider>
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-6 -z-10 bg-hud-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />
        <div className="relative overflow-hidden rounded-2xl border bg-card shadow-xl">
          <div className="h-0.5 w-full bg-brand-bright" />
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-brand-bright" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {label}
              </span>
            </div>
            <div className="flex gap-1" aria-hidden>
              <span className="size-1.5 rounded-full bg-muted-foreground/30" />
              <span className="size-1.5 rounded-full bg-muted-foreground/30" />
              <span className="size-1.5 rounded-full bg-muted-foreground/30" />
            </div>
          </div>

          <div className="grid sm:grid-cols-[132px_1fr]">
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
                    onClick={() => setActiveId(section.id)}
                    className={cn(
                      "relative flex min-h-8 shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-full",
                      isActive
                        ? "text-brand"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isActive ? (
                      <SlidingPill
                        layoutId="public-preview-pill"
                        className="bg-brand-soft dark:bg-brand/15"
                      />
                    ) : null}
                    <Icon className="relative z-10 size-3.5" />
                    <span className="relative z-10 hidden sm:inline">
                      {section.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {active.caption}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold tabular-nums">
                  {active.value}
                </span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 font-mono text-[9px] font-medium",
                    active.delta.startsWith("-")
                      ? "bg-negative/10 text-negative"
                      : "bg-positive/10 text-positive",
                  )}
                >
                  {active.delta}
                </span>
              </div>

              <div className="mt-4 flex h-20 items-end gap-1.5" aria-hidden>
                {active.bars.map((bar, index) => (
                  <m.div
                    key={`${active.id}-${index}`}
                    className="h-full w-full rounded-t-sm bg-brand-bright/70"
                    style={{ height: "100%", transformOrigin: "bottom" }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: bar / 100 }}
                    transition={{
                      duration: 0.5,
                      ease: EASE_OUT,
                      delay: index * 0.02,
                    }}
                  />
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3">
                {STRIP.map((item) => (
                  <div key={item.key} className="min-w-0">
                    <p className="truncate text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      {stripLabels[item.key]}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 truncate font-mono text-[11px] font-semibold tabular-nums",
                        item.tone,
                      )}
                    >
                      {formatMoney(item.value, {
                        currency: "IDR",
                        locale,
                        rates: FALLBACK_RATES,
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Corners />
        </div>
      </div>
    </MotionProvider>
  );
}
