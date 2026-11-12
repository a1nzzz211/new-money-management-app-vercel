import { akhirBulan, awalBulan } from "@/lib/format";

/**
 * Build the next ledger URL from the current query string.
 * Any filter change resets pagination; empty values remove the param.
 */
export function filterHref(
  pathname: string,
  currentQuery: string,
  updates: Record<string, string | null>,
): string {
  const params = new URLSearchParams(currentQuery);
  params.delete("page");

  for (const [key, value] of Object.entries(updates)) {
    if (!value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Mode changes are filters too. Range mode opens on the current month instead
 * of an unbounded range, and Month mode returns to the current month.
 */
export function modeChangeUpdates(
  range: boolean,
  currentMonth: string,
): Record<string, string | null> {
  if (range) {
    return {
      mode: "range",
      month: null,
      from: awalBulan(currentMonth),
      to: akhirBulan(currentMonth),
    };
  }

  return {
    mode: null,
    from: null,
    to: null,
    sort: null,
    dir: null,
    month: currentMonth,
  };
}

/** True when both bounds are valid and the start is after the end. */
export function isReversedRange(from?: string, to?: string): boolean {
  return Boolean(from && to && from > to);
}

export interface MonthTotalsReuseInput {
  isRange: boolean;
  month?: string;
  from?: string;
  to?: string;
  type?: string;
  categoryId?: string;
  search?: string;
  currentMonth: string;
}

/**
 * The page always needs the current month's net cash flow for the savings and
 * goal caps. When the ledger view is exactly the current month, the filtered
 * totals already are that number, so the second query is redundant.
 */
export function canReuseMonthTotals(input: MonthTotalsReuseInput): boolean {
  if (input.type || input.categoryId || input.search) return false;

  if (!input.isRange) {
    return input.month === input.currentMonth;
  }

  return (
    input.from === awalBulan(input.currentMonth) &&
    input.to === akhirBulan(input.currentMonth)
  );
}
