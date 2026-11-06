"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/nav";
import { useCurrency } from "@/components/providers/currency-provider";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { LinkProgress } from "@/components/layout/link-progress";
import { BrandLogo } from "@/components/layout/brand-logo";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { locale } = useCurrency();
  const t = getDictionary(locale);

  return (
    <nav className="flex flex-col gap-1">
      <div className="mb-4 flex items-center gap-2 px-2">
        <BrandLogo className="size-8" />
        <span className="text-sm font-semibold">Ainzz&apos;s Planner</span>
      </div>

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
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {t[item.labelKey]}
            <LinkProgress />
          </Link>
        );
      })}
    </nav>
  );
}
