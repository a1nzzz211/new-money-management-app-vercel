import { addDays, addMonths, endOfMonth, format, parseISO } from "date-fns";
import { debtRemaining } from "@/lib/analytics";
import type { Debt, MonthlyIncome } from "@/lib/types";

export const CASH_FORECAST_DAYS = 30;

export type CashForecastDirection = "in" | "out";
export type CashForecastKind = "income" | "bill" | "debt";

export interface CashForecastItem {
  id: string;
  date: string;
  label: string;
  amount: number;
  direction: CashForecastDirection;
  kind: CashForecastKind;
  overdue: boolean;
}

export interface CashForecast {
  from: string;
  to: string;
  incoming: number;
  outgoing: number;
  net: number;
  items: CashForecastItem[];
}

export interface CashForecastInput {
  today: string;
  incomes: MonthlyIncome[];
  debts: Debt[];
  /** Recurring schedule ids already posted in the current month. */
  postedRecurringIds?: Iterable<string>;
}

/** Every month key touched by the inclusive date window. */
function monthKeys(from: string, to: string): string[] {
  const keys: string[] = [];
  let cursor = parseISO(`${from.slice(0, 7)}-01`);
  const last = to.slice(0, 7);

  while (format(cursor, "yyyy-MM") <= last) {
    keys.push(format(cursor, "yyyy-MM"));
    cursor = addMonths(cursor, 1);
  }

  return keys;
}

/**
 * Planned cash flow for the next 30 days from recurring schedules and unpaid
 * payable debts. This is a plan, not a balance: the app does not track a single
 * spendable account.
 */
export function buildCashForecast(input: CashForecastInput): CashForecast {
  const from = input.today;
  const to = format(
    addDays(parseISO(from), CASH_FORECAST_DAYS - 1),
    "yyyy-MM-dd",
  );
  const currentMonth = from.slice(0, 7);
  const posted = new Set(input.postedRecurringIds ?? []);
  const items: CashForecastItem[] = [];

  for (const schedule of input.incomes) {
    if (!schedule.is_active) continue;

    for (const monthKey of monthKeys(from, to)) {
      const monthStart = `${monthKey}-01`;
      if (schedule.start_month > monthStart) continue;
      if (schedule.end_month && schedule.end_month < monthStart) continue;
      if (monthKey === currentMonth && posted.has(schedule.id)) continue;

      const day = Math.min(
        schedule.day_of_month,
        endOfMonth(parseISO(monthStart)).getDate(),
      );
      const date = `${monthKey}-${String(day).padStart(2, "0")}`;
      if (date < from || date > to) continue;

      const isIncome = schedule.kind === "income";
      items.push({
        id: schedule.id,
        date,
        label: schedule.name,
        amount: Number(schedule.amount),
        direction: isIncome ? "in" : "out",
        kind: isIncome ? "income" : "bill",
        overdue: false,
      });
    }
  }

  for (const debt of input.debts) {
    if (debt.direction !== "payable" || debt.status !== "unpaid") continue;
    if (debt.due_date > to) continue;

    const amount = debtRemaining(debt);
    if (amount <= 0) continue;

    items.push({
      id: debt.id,
      date: debt.due_date,
      label: debt.counterparty,
      amount,
      direction: "out",
      kind: "debt",
      overdue: debt.due_date < from,
    });
  }

  items.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.direction !== b.direction) return a.direction === "out" ? -1 : 1;
    return a.label.localeCompare(b.label);
  });

  const incoming = items
    .filter((item) => item.direction === "in")
    .reduce((sum, item) => sum + item.amount, 0);
  const outgoing = items
    .filter((item) => item.direction === "out")
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    from,
    to,
    incoming,
    outgoing,
    net: incoming - outgoing,
    items,
  };
}
