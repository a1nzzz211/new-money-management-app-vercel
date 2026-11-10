"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Capture from anywhere: the ledger page opens its dialog through the URL, and
 * the same page responds to a window event so a second press does not navigate.
 */
export function QuickAddButton() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();

  const open = React.useCallback(() => {
    if (pathname === "/transaksi") {
      window.dispatchEvent(new Event("quick-add"));
      return;
    }
    router.push("/transaksi?add=1");
  }, [pathname, router]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
        return;
      }
      if (event.key.toLowerCase() !== "n") return;

      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog']",
        )
      ) {
        return;
      }

      event.preventDefault();
      open();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const label = `${t.quickAdd} (${t.quickAddHint})`;

  return (
    <button
      type="button"
      onClick={open}
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors",
        "hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <PlusIcon className="size-4" />
    </button>
  );
}
