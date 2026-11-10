import Link from "next/link";
import { cn } from "@/lib/utils";

export interface TabNavItem {
  href: string;
  label: string;
  count?: number;
  active: boolean;
}

/** Lab-style link tabs used by savings, goals, and debts. */
export function TabNav({
  items,
  label,
}: {
  items: TabNavItem[];
  label?: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex w-fit flex-wrap items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            item.active
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
          {typeof item.count === "number" ? (
            <span
              className={cn(
                "rounded-full px-1.5 font-mono text-[10px] tabular-nums",
                item.active
                  ? "bg-foreground/10 text-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {item.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
