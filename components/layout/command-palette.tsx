"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  type LucideIcon,
} from "lucide-react";
import { NAV_ITEMS } from "@/components/nav";
import { useFeature } from "@/components/providers/feature-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { recordFeatureEvent } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PaletteItem = {
  id: string;
  label: string;
  group: "pages" | "actions";
  icon: LucideIcon;
  run: () => void;
};

export function CommandPalette() {
  const enabled = useFeature("command_palette");
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);

  const openRecorder = React.useCallback(() => {
    if (pathname === "/transaksi") {
      window.dispatchEvent(new Event("quick-add"));
      return;
    }
    router.push("/transaksi?add=1");
  }, [pathname, router]);

  /**
   * Record on our own open, not in `onOpenChange`. Base UI only emits that
   * callback when the dialog requests a change, so a controlled `setOpen(true)`
   * never reaches it. Every open is a use. Promotion reads distinct users and
   * distinct days, so a few extra rows from one keen user do not distort it.
   */
  const openPalette = React.useCallback(() => {
    setActive(0);
    setOpen(true);
    void recordFeatureEvent({
      key: "command_palette",
      kind: "used",
    }).catch(() => {});
  }, []);

  const items = React.useMemo<PaletteItem[]>(() => {
    const pages: PaletteItem[] = NAV_ITEMS.map((item) => ({
      id: item.href,
      label: t[item.labelKey],
      group: "pages",
      icon: item.icon,
      run: () => router.push(item.href),
    }));

    pages.push({
      id: "/pengaturan",
      label: t.paletteOpenSettings,
      group: "pages",
      icon: SettingsIcon,
      run: () => router.push("/pengaturan"),
    });

    return [
      ...pages,
      {
        id: "record-transaction",
        label: t.paletteRecordTransaction,
        group: "actions",
        icon: PlusIcon,
        run: openRecorder,
      },
    ];
  }, [openRecorder, router, t]);

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    if (!needle) return items;
    return items.filter((item) =>
      item.label.toLocaleLowerCase(locale).includes(needle),
    );
  }, [items, locale, query]);

  const select = React.useCallback(
    (item: PaletteItem | undefined) => {
      if (!item) return;
      setOpen(false);
      setQuery("");
      // Let the palette finish closing before a dialog opens on the ledger.
      window.setTimeout(() => item.run(), 0);
    },
    [],
  );

  React.useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) {
        return;
      }
      if (event.key.toLowerCase() !== "k") return;

      // Do not stack on top of another open dialog. Closing this one is fine.
      if (!open && document.querySelector("[role='dialog']")) {
        return;
      }

      event.preventDefault();
      if (open) {
        setOpen(false);
        return;
      }
      openPalette();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, open, openPalette]);

  if (!enabled) return null;

  const empty = filtered.length === 0;
  const activeItem = filtered[active];

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t.paletteTitle}
        title={t.paletteTitle}
        onClick={openPalette}
      >
        <SearchIcon className="size-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 before:hidden sm:max-w-lg"
        >
          <DialogTitle className="sr-only">{t.paletteTitle}</DialogTitle>
          <DialogDescription className="sr-only">
            {t.paletteDesc}
          </DialogDescription>

          <div className="flex items-center gap-2.5 border-b bg-muted/30 py-2 pr-3 pl-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
              <SearchIcon className="size-4" />
            </span>
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (empty) return;
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((current) => (current + 1) % filtered.length);
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive(
                    (current) =>
                      (current - 1 + filtered.length) % filtered.length,
                  );
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  select(filtered[active]);
                }
              }}
              role="combobox"
              aria-expanded
              aria-controls="command-palette-list"
              aria-activedescendant={
                activeItem ? `command-palette-${activeItem.id}` : undefined
              }
              aria-label={t.paletteTitle}
              placeholder={t.palettePlaceholder}
              className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

        <div
          id="command-palette-list"
          role="listbox"
          aria-label={t.paletteTitle}
          className="max-h-80 overflow-y-auto p-1"
        >
          {empty ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              {t.paletteEmpty}
            </p>
          ) : (
            (["pages", "actions"] as const).map((group) => {
              const groupItems = filtered.filter(
                (item) => item.group === group,
              );
              if (groupItems.length === 0) return null;

              return (
                <div key={group} className="py-1">
                  <p className="px-2 py-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {group === "pages" ? t.palettePages : t.paletteActions}
                  </p>
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    const index = filtered.indexOf(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        id={`command-palette-${item.id}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={index === active}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => select(item)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors",
                          index === active
                            ? "bg-brand-soft text-foreground"
                            : "text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="min-w-0 truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="hidden items-center gap-4 border-t px-3 py-2 text-[11px] text-muted-foreground sm:flex">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">
              ↑↓
            </kbd>
            {t.paletteHintNavigate}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">
              ↵
            </kbd>
            {t.paletteHintOpen}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">
              esc
            </kbd>
            {t.paletteHintClose}
          </span>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
