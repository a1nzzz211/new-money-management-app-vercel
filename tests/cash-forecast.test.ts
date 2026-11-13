import { describe, expect, it } from "vitest";
import { buildCashForecast } from "@/lib/cash-forecast";
import type { Debt, MonthlyIncome } from "@/lib/types";

const TODAY = "2026-11-13";

function income(overrides: Partial<MonthlyIncome> = {}): MonthlyIncome {
  return {
    id: "income-1",
    user_id: "user-1",
    kind: "income",
    name: "Salary",
    amount: 5_000_000,
    category_id: null,
    day_of_month: 25,
    start_month: "2026-01-01",
    end_month: null,
    is_active: true,
    auto_post: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function debt(overrides: Partial<Debt> = {}): Debt {
  return {
    id: "debt-1",
    user_id: "user-1",
    counterparty: "Bank",
    amount: 500_000,
    paid_amount: 0,
    direction: "payable",
    due_date: "2026-11-20",
    notes: null,
    status: "unpaid",
    source_transaction_id: null,
    paid_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("buildCashForecast", () => {
  it("includes income and bills inside the 30-day window", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [
        income({ id: "salary", day_of_month: 25, amount: 5_000_000 }),
        income({
          id: "rent",
          kind: "expense",
          name: "Rent",
          day_of_month: 1,
          amount: 2_000_000,
        }),
      ],
      debts: [],
    });

    expect(forecast.from).toBe(TODAY);
    expect(forecast.to).toBe("2026-12-12");
    expect(forecast.incoming).toBe(5_000_000);
    expect(forecast.outgoing).toBe(2_000_000);
    expect(forecast.net).toBe(3_000_000);
    expect(forecast.items.map((item) => [item.date, item.kind])).toEqual([
      ["2026-11-25", "income"],
      ["2026-12-01", "bill"],
    ]);
  });

  it("clamps a day-31 schedule to the last day of the month", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [
        income({ id: "month-end", day_of_month: 31, amount: 1_000_000 }),
      ],
      debts: [],
    });

    expect(forecast.items).toHaveLength(1);
    expect(forecast.items[0].date).toBe("2026-11-30");
  });

  it("skips a current-month schedule that was already posted", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [income({ id: "salary", day_of_month: 20 })],
      debts: [],
      postedRecurringIds: ["salary"],
    });

    expect(forecast.items).toHaveLength(0);
  });

  it("uses the remaining amount for payables and excludes other debts", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [],
      debts: [
        debt({ id: "bank", amount: 500_000, paid_amount: 200_000 }),
        debt({
          id: "receivable",
          direction: "receivable",
          counterparty: "Friend",
        }),
        debt({ id: "paid", status: "paid" }),
        debt({ id: "later", due_date: "2026-12-20" }),
      ],
    });

    expect(forecast.items).toHaveLength(1);
    expect(forecast.items[0]).toMatchObject({
      id: "bank",
      amount: 300_000,
      kind: "debt",
      direction: "out",
      overdue: false,
    });
    expect(forecast.outgoing).toBe(300_000);
  });

  it("includes an overdue payable and marks it overdue", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [],
      debts: [debt({ due_date: "2026-11-10" })],
    });

    expect(forecast.items[0]).toMatchObject({
      date: "2026-11-10",
      overdue: true,
    });
  });

  it("excludes schedules outside their start and end months", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [
        income({ id: "future", start_month: "2027-01-01" }),
        income({ id: "ended", end_month: "2026-10-01" }),
        income({ id: "inactive", is_active: false }),
      ],
      debts: [],
    });

    expect(forecast.items).toHaveLength(0);
  });

  it("returns zero totals when nothing is scheduled", () => {
    const forecast = buildCashForecast({
      today: TODAY,
      incomes: [],
      debts: [],
    });

    expect(forecast).toEqual({
      from: TODAY,
      to: "2026-12-12",
      incoming: 0,
      outgoing: 0,
      net: 0,
      items: [],
    });
  });
});
