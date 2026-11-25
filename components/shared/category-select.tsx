"use client";

import * as React from "react";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categoryDisplayName,
  categoryKindLabel,
  CATEGORY_KIND_ORDER,
} from "@/lib/category-labels";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category, CategoryKind } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL_VALUE = "__all__";

interface CategorySelectProps {
  categories: Category[];
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  kind?: CategoryKind;
  allowAll?: boolean;
  allLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  manageHref?: string | null;
}

const DOT_STYLE: React.CSSProperties = { width: 8, height: 8 };

/** Grouped category dropdown with color dots and an optional manage link. */
export function CategorySelect({
  categories,
  value,
  onValueChange,
  id,
  kind,
  allowAll = false,
  allLabel,
  placeholder,
  disabled,
  className,
  manageHref = "/pengaturan#kategori",
}: CategorySelectProps) {
  const { locale, t } = useI18n();
  const resolvedAllLabel = allLabel ?? t.allCategories;
  const resolvedPlaceholder = placeholder ?? t.chooseCategory;
  const options = React.useMemo(() => {
    const items: Array<{ label: string; value: string }> = [];
    if (allowAll) items.push({ label: resolvedAllLabel, value: ALL_VALUE });
    for (const category of categories) {
      items.push({
        label: categoryDisplayName(category.name, locale),
        value: category.id,
      });
    }
    return items;
  }, [allowAll, resolvedAllLabel, categories, locale]);

  const kinds = React.useMemo(
    () =>
      CATEGORY_KIND_ORDER.filter((orderKind) =>
        kind ? orderKind === kind : true,
      ).filter((orderKind) =>
        categories.some((category) => category.kind === orderKind),
      ),
    [categories, kind],
  );

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Select
        items={options}
        value={allowAll ? value || ALL_VALUE : value || null}
        onValueChange={(next) => {
          const raw = (next as string | null) ?? "";
          onValueChange(raw === ALL_VALUE ? "" : raw);
        }}
        disabled={disabled}
      >
        <SelectTrigger id={id} size="default" className="w-full">
          <SelectValue placeholder={resolvedPlaceholder} />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} side="bottom">
          {allowAll && (
            <SelectItem value={ALL_VALUE} className="text-muted-foreground">
              {resolvedAllLabel}
            </SelectItem>
          )}
          {kinds.map((groupKind) => {
            const groupItems = categories.filter(
              (category) => category.kind === groupKind,
            );
            if (groupItems.length === 0) return null;
            return (
              <SelectGroup key={groupKind}>
                {!kind && (
                  <SelectLabel>{categoryKindLabel(groupKind, locale)}</SelectLabel>
                )}
                {groupItems.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="shrink-0 rounded-full"
                        style={{ ...DOT_STYLE, backgroundColor: category.color }}
                      />
                      <span className="truncate">
                        {categoryDisplayName(category.name, locale)}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            );
          })}
        </SelectContent>
      </Select>

      {manageHref ? (
        <Link
          href={manageHref}
          className="text-xs font-medium text-brand hover:underline"
        >
          {t.manageCategories}
        </Link>
      ) : null}
    </div>
  );
}
