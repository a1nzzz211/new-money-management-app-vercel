import { describe, expect, it } from "vitest";
import {
  byCategory,
  debtDueLabel,
  debtHealth,
  effectiveBudgetLimit,
  incomeBaseByMonth,
  incomeBaseFrom,
  netCashFlow,
  projectBudget,
  safeToSpend,
  totalsByMonth,
} from "@/lib/analytics";
import { makeCategory, makeIncome, makeTransaction } from "./fixtures";

const totals = {
  income: 1_000_000,
  expense: 250_000,
  savings: 250_000,
  debtIn: 400_000,
  debtOut: 100_000,
};

describe("incomeBaseFrom", () => {
  const incomes = [
    {
      id: "salary",
      amount: 5_000_000,
      start_month: "2026-11-01",
      end_month: null,
      is_active: true,
      kind: "income" as const,
    },
    {
      id: "bonus",
      amount: 10_000_000,
      start_month: "2026-11-01",
      end_month: null,
      is_active: true,
      kind: "income" as const,
    },
    {
      id: "inactive",
      amount: 2_000_000,
      start_month: "2026-11-01",
      end_month: null,
      is_active: false,
      kind: "income" as const,
    },
    {
      id: "expense-schedule",
      amount: 3_000_000,
      start_month: "2026-11-01",
      end_month: null,
      is_active: true,
      kind: "expense" as const,
    },
  ];

  it("uses the scheduled total as the base, not recorded income", () => {
    const txs = [
      makeTransaction({
        type: "income",
        amount: 5_000_000,
        recurring_income_id: "salary",
      }),
      makeTransaction({
        id: "transaction-2",
        type: "income",
        amount: 1_000_000,
        recurring_income_id: null,
      }),
    ];

    expect(incomeBaseFrom(txs, incomes, "2026-11")).toEqual({
      actual: 6_000_000,
      planned: 15_000_000,
      base: 15_000_000,
    });
  });

  it("does not raise the base when recorded income exceeds the plan", () => {
    const txs = [
      makeTransaction({
        type: "income",
        amount: 20_000_000,
        recurring_income_id: null,
      }),
    ];

    expect(incomeBaseFrom(txs, [incomes[0]], "2026-11")).toEqual({
      actual: 20_000_000,
      planned: 5_000_000,
      base: 5_000_000,
    });
  });

  it("ignores inactive and expense schedules in the plan", () => {
    expect(incomeBaseFrom([], [incomes[2], incomes[3]], "2026-11")).toEqual({
      actual: 0,
      planned: 0,
      base: 0,
    });
  });

  it("falls back to recorded income when no schedule applies", () => {
    const txs = [
      makeTransaction({
        type: "income",
        amount: 10_100_000,
        recurring_income_id: null,
      }),
    ];

    expect(incomeBaseFrom(txs, [], "2026-11")).toEqual({
      actual: 10_100_000,
      planned: 0,
      base: 10_100_000,
    });
  });
});

describe("incomeBaseByMonth", () => {
  it("excludes recurring bills from the income base", () => {
    const incomes = [
      makeIncome({ id: "salary", amount: 8_000_000 }),
      makeIncome({ id: "rent", kind: "expense", amount: 3_500_000 }),
    ];

    expect(incomeBaseByMonth(["2026-11"], [], incomes)).toEqual({
      "2026-11": 8_000_000,
    });
  });

  it("excludes inactive schedules from the income base", () => {
    const incomes = [
      makeIncome({ id: "salary", amount: 8_000_000 }),
      makeIncome({ id: "paused", amount: 2_000_000, is_active: false }),
    ];

    expect(incomeBaseByMonth(["2026-11"], [], incomes)).toEqual({
      "2026-11": 8_000_000,
    });
  });

  it("does not raise the base when a recorded bonus exceeds the plan", () => {
    const incomes = [makeIncome({ id: "salary", amount: 8_000_000 })];
    const txs = [
      makeTransaction({
        id: "tx-salary",
        type: "income",
        amount: 8_000_000,
        recurring_income_id: "salary",
      }),
      makeTransaction({
        id: "tx-bonus",
        type: "income",
        amount: 5_000_000,
        recurring_income_id: null,
      }),
    ];

    expect(incomeBaseByMonth(["2026-11"], txs, incomes)).toEqual({
      "2026-11": 8_000_000,
    });
  });

  it("falls back to recorded income when no schedule applies", () => {
    const txs = [
      makeTransaction({
        type: "income",
        amount: 4_200_000,
        occurred_on: "2026-11-15",
      }),
    ];

    expect(incomeBaseByMonth(["2026-11"], txs, [])).toEqual({
      "2026-11": 4_200_000,
    });
  });
});

describe("projectBudget", () => {
  const preview = {
    limit: 1_000_000,
    spent: 200_000,
    remaining: 800_000,
    usedPct: 0.2,
    enforcement: "flexible" as const,
    limitAvailable: true,
  };

  it("leaves the remaining budget after the amount", () => {
    expect(projectBudget(preview, 150_000)).toEqual({
      remainingAfter: 650_000,
      usedPctAfter: 0.35,
      overAfter: false,
    });
  });

  it("flags a spend that crosses the limit", () => {
    const result = projectBudget(preview, 900_000);
    expect(result.overAfter).toBe(true);
    expect(result.remainingAfter).toBe(-100_000);
  });

  it("treats an empty amount as no change", () => {
    expect(projectBudget(preview, 0).remainingAfter).toBe(800_000);
  });
});

describe("netCashFlow", () => {
  it("subtracts expenses, debt payments, and net savings", () => {
    expect(netCashFlow(totals)).toBe(800_000);
  });

  it("can go negative", () => {
    expect(
      netCashFlow({ ...totals, income: 100_000 }),
    ).toBe(-100_000);
  });
});

describe("safeToSpend", () => {
  const base = {
    month: "2026-11",
    income: 10_000_000,
    expense: 2_000_000,
    savings: 1_000_000,
    debtIn: 0,
    debtOut: 500_000,
    upcomingDebt: 1_500_000,
    upcomingCount: 2,
  };

  it("subtracts known bills from the month cash flow", () => {
    const result = safeToSpend(base, "2026-11-10");
    expect(result.cashFlow).toBe(6_500_000);
    expect(result.amount).toBe(5_000_000);
    expect(result.daysLeft).toBe(21);
    expect(result.perDay).toBeCloseTo(5_000_000 / 21);
  });

  it("subtracts savings once, even when goals funded part of it", () => {
    const result = safeToSpend(base, "2026-11-10");
    expect(result.amount).toBe(result.cashFlow - base.upcomingDebt);
  });

  it("keeps over-commitment visible instead of clamping to zero", () => {
    const result = safeToSpend({ ...base, expense: 9_000_000 }, "2026-11-10");
    expect(result.amount).toBe(-2_000_000);
  });

  it("has nothing to show before any income arrives", () => {
    const result = safeToSpend(
      { ...base, income: 0, expense: 0, savings: 0, debtOut: 0 },
      "2026-11-10",
    );
    expect(result.available).toBe(false);
  });

  it("counts loan proceeds as available cash", () => {
    const result = safeToSpend(
      { ...base, income: 0, debtIn: 3_000_000 },
      "2026-11-10",
    );
    expect(result.available).toBe(true);
  });

  it("does not divide by zero after the month ends", () => {
    const result = safeToSpend(base, "2026-12-02");
    expect(result.daysLeft).toBe(0);
    expect(result.perDay).toBe(0);
  });
});

describe("totalsByMonth", () => {
  it("aggregates every transaction type and computes net values", () => {
    const result = totalsByMonth([
      makeTransaction({ type: "income", amount: 1_000_000 }),
      makeTransaction({ type: "expense", amount: 250_000 }),
      makeTransaction({
        type: "savings",
        amount: 300_000,
        savings_flow: "deposit",
      }),
      makeTransaction({
        type: "savings",
        amount: 50_000,
        savings_flow: "withdrawal",
      }),
      makeTransaction({
        type: "debt",
        amount: 400_000,
        debt_flow: "proceeds",
      }),
      makeTransaction({
        type: "debt",
        amount: 100_000,
        debt_flow: "payment",
      }),
    ]);

    expect(result["2026-11"]).toMatchObject({
      income: 1_000_000,
      expense: 250_000,
      savingsIn: 300_000,
      savingsOut: 50_000,
      savings: 250_000,
      debtIn: 400_000,
      debtOut: 100_000,
      net: 800_000,
      savingsRate: 0.25,
    });
  });

  it("groups by month", () => {
    const result = totalsByMonth([
      makeTransaction({ type: "income", amount: 100_000 }),
      makeTransaction({
        type: "income",
        amount: 200_000,
        occurred_on: "2026-12-05",
      }),
    ]);

    expect(Object.keys(result)).toEqual(["2026-11", "2026-12"]);
    expect(result["2026-12"].income).toBe(200_000);
  });
});

describe("byCategory", () => {
  it("groups expenses, sorts by total, and localizes the fallback", () => {
    const result = byCategory(
      [
        makeTransaction({ type: "expense", amount: 100_000 }),
        makeTransaction({ type: "expense", amount: 50_000 }),
        makeTransaction({
          type: "expense",
          amount: 200_000,
          category_id: "category-1",
          category: makeCategory(),
        }),
        makeTransaction({ type: "income", amount: 999_000 }),
      ],
      "en",
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ name: "Food", total: 200_000 });
    expect(result[1]).toMatchObject({
      name: "Uncategorized",
      total: 150_000,
      count: 2,
    });
  });

  it("uses the Indonesian fallback by default", () => {
    const result = byCategory([
      makeTransaction({ type: "expense", amount: 10_000 }),
    ]);

    expect(result[0].name).toBe("Tanpa kategori");
  });
});

describe("debt labels", () => {
  const today = "2026-11-07";

  it("classifies paid, overdue, due-soon, and upcoming debts", () => {
    expect(
      debtHealth({ status: "paid", due_date: "2026-01-01" }, today),
    ).toBe("paid");
    expect(
      debtHealth({ status: "unpaid", due_date: "2026-11-05" }, today),
    ).toBe("overdue");
    expect(
      debtHealth({ status: "unpaid", due_date: "2026-11-10" }, today),
    ).toBe("dueSoon");
    expect(
      debtHealth({ status: "unpaid", due_date: "2026-12-01" }, today),
    ).toBe("upcoming");
  });

  it("formats English countdown labels", () => {
    expect(
      debtDueLabel({ status: "unpaid", due_date: "2026-11-07" }, today, "en"),
    ).toBe("Due today");
    expect(
      debtDueLabel({ status: "unpaid", due_date: "2026-11-10" }, today, "en"),
    ).toBe("Due in 3 days");
    expect(
      debtDueLabel({ status: "unpaid", due_date: "2026-11-05" }, today, "en"),
    ).toBe("Overdue by 2 days");
    expect(
      debtDueLabel({ status: "paid", due_date: "2026-11-01" }, today, "en"),
    ).toBe("Paid");
  });
});

describe("effectiveBudgetLimit", () => {
  it("returns the fixed amount", () => {
    expect(
      effectiveBudgetLimit(
        { limit_mode: "fixed", limit_amount: 500_000, limit_percent: null },
        1_000_000,
      ),
    ).toBe(500_000);
  });

  it("derives a percentage of the income base", () => {
    expect(
      effectiveBudgetLimit(
        { limit_mode: "percent", limit_amount: null, limit_percent: 20 },
        1_000_000,
      ),
    ).toBe(200_000);
  });
});
