"use client";

import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { categoryDisplayName } from "@/lib/category-labels";
import type { CategorySlice } from "@/lib/analytics";

/**
 * Ranked bars instead of a pie: the eye can compare lengths across rows and
 * read the amount in the same place, which a donut cannot do.
 */
export function CategoryRanking({ data }: { data: CategorySlice[] }) {
  const { format } = useCurrency();
  const { locale, t } = useI18n();

  if (data.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {t.dashNoCategories}
      </p>
    );
  }

  const top = data.slice(0, 8);
  const rest = data.slice(8);
  const restTotal = rest.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="flex flex-col gap-3">
      {top.map((category) => {
        const pct = Math.round(category.share * 100);
        return (
          <div key={category.categoryId}>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                <span className="truncate">
                  {categoryDisplayName(category.name, locale)}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {format(category.total)} · {pct}%
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.max(pct, 2)}%`,
                  backgroundColor: category.color,
                }}
              />
            </div>
          </div>
        );
      })}

      {rest.length > 0 ? (
        <p className="text-[11px] text-muted-foreground">
          +{rest.length} {t.categoriesCountSuffix} · {format(restTotal)}
        </p>
      ) : null}
    </div>
  );
}
