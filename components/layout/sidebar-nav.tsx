"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/nav";
import { useCurrency } from "@/components/providers/currency-provider";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { LinkProgress } from "@/components/layout/link-progress";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SlidingPill } from "@/components/motion/sliding-pill";

export function SidebarNav({
  onNavigate,
  layoutId = "app-sidebar",
}: {
  onNavigate?: () => void;
  layoutId?: string;
}) {
  const pathname = usePathname();
  const { locale } = useCurrency();
  const t = getDictionary(locale);

  return (
    <nav className="flex flex-col gap-1" aria-label={t.workspace}>
      <div className="mb-3 flex flex-col gap-2 px-2">
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
          {t.workspace}
        </p>
        <div className="flex items-center gap-2">
          <BrandLogo className="size-8" />
          <span className="text-sm font-semibold tracking-tight">
            Ainzz&apos;s Planner
          </span>
        </div>
      </div>
      <div className="mb-2 h-px bg-border" />

      {NAV_ITEMS.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
              active
                ? "text-brand"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {active ? (
              <SlidingPill
                layoutId={layoutId}
                className="bg-brand-soft dark:bg-brand/15"
              />
            ) : null}
            <Icon className="relative z-10 size-4" />
            <span className="relative z-10">{t[item.labelKey]}</span>
            <LinkProgress />
          </Link>
        );
      })}
    </nav>
  );
}
