"use client";

import { usePathname } from "next/navigation";
import { ChevronRightIcon } from "lucide-react";
import { NAV_ITEMS } from "@/components/nav";
import { useCurrency } from "@/components/providers/currency-provider";
import { getDictionary } from "@/lib/i18n/dictionaries";

export function TopbarBreadcrumb() {
  const pathname = usePathname();
  const { locale } = useCurrency();
  const t = getDictionary(locale);

  const active = NAV_ITEMS.find((item) =>
    item.href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname.startsWith(item.href),
  );
  const label = pathname.startsWith("/pengaturan")
    ? t.settingsTitle
    : active
      ? t[active.labelKey]
      : t.navDashboard;

  return (
    <div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
      <span className="font-mono text-[10px] uppercase tracking-wider">
        {t.workspace}
      </span>
      <ChevronRightIcon className="size-3" />
      <span className="font-medium text-foreground">{label}</span>
    </div>
  );
}
