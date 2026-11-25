import Link from "next/link";
import { Money } from "@/components/shared/money";
import { categoryDisplayName } from "@/lib/category-labels";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { BudgetStatus } from "@/lib/analytics";
import type { AppLocale } from "@/lib/types";

interface BudgetSummaryWidgetProps {
  budgets: BudgetStatus[];
  locale: AppLocale;
}

export function BudgetSummaryWidget({
  budgets,
  locale,
}: BudgetSummaryWidgetProps) {
  const t = getDictionary(locale);

  if (!budgets || budgets.length === 0) {
    return (
      <div className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground p-4 text-center">
        <p>{t.noBudgets}</p>
        <Link
          href="/anggaran"
          className="text-xs font-medium text-primary hover:underline"
        >
          {t.setMonthlyBudget} &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {budgets.slice(0, 3).map((item) => {
        const pct = Math.round(item.usedPct * 100);
        const limit = item.limit;
        const barColor =
          item.status === "over"
            ? "bg-negative"
            : item.status === "warning"
              ? "bg-warning"
              : item.status === "unavailable"
                ? "bg-muted-foreground"
                : "bg-positive";

        return (
          <div key={item.budget.id} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-medium truncate">
                <span
                  className="size-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: item.budget.category?.color ?? "#3b82f6",
                  }}
                />
                <span className="truncate">
                  {item.budget.category
                    ? categoryDisplayName(
                        item.budget.category.name,
                        locale,
                      )
                    : t.noCategory}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
                <span
                  className={
                    item.status === "over"
                      ? "text-negative font-semibold"
                      : ""
                  }
                >
                  <Money value={item.spent} />
                </span>
                {item.limitAvailable ? (
                  <>
                    <span>/</span>
                    <span>
                      <Money value={limit} />
                    </span>
                  </>
                ) : (
                  <span>· {t.noLimit}</span>
                )}
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>

            {item.status === "over" && (
              <p className="text-xs text-negative font-medium">
                {t.overBudgetBy}{" "}
                <Money value={item.spent - limit} />
              </p>
            )}

            {item.status === "unavailable" && (
              <p className="text-xs text-warning">
                {t.noIncomeForLimit}
              </p>
            )}
          </div>
        );
      })}

      {budgets.length > 3 && (
        <Link
          href="/anggaran"
          className="text-xs font-medium text-primary hover:underline self-end pt-1"
        >
          {t.viewAllBudgets} ({budgets.length}) &rarr;
        </Link>
      )}
    </div>
  );
}
