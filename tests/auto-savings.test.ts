import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  budgetAllocation,
  receivedIncomeForMonth,
  savingsAllocationExceeds,
  savingsAllocationForMonth,
  savingsFundedByCategory,
  savingsGap,
  savingsRulePercentTotal,
  savingsTarget,
} from "@/lib/analytics";
import { makeBudget, makeIncome, makeTransaction } from "./fixtures";

const mocks = vi.hoisted(() => ({
  listSavingsRules: vi.fn(),
  getReceivedIncome: vi.fn(),
  getSavingsDepositsByCategory: vi.fn(),
  getTransactionTotals: vi.fn(),
  listMonthlyIncomes: vi.fn(),
  checkSavingsDeposit: vi.fn(),
}));

vi.mock("@/lib/data", () => ({
  listSavingsRules: mocks.listSavingsRules,
  getReceivedIncome: mocks.getReceivedIncome,
  getSavingsDepositsByCategory: mocks.getSavingsDepositsByCategory,
  getTransactionTotals: mocks.getTransactionTotals,
  listMonthlyIncomes: mocks.listMonthlyIncomes,
}));

vi.mock("@/lib/savings-guard", () => ({
  checkSavingsDeposit: mocks.checkSavingsDeposit,
}));

vi.mock("@/lib/i18n/server", () => ({
  getServerLocale: async () => "id",
}));

import { settleSavingsRule } from "@/lib/auto-savings";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("savingsTarget", () => {
  it("returns a whole-rupiah percentage of income", () => {
    expect(savingsTarget(20, 10_000_000)).toBe(2_000_000);
    expect(savingsTarget(10, 10_000_000)).toBe(1_000_000);
    expect(savingsTarget(33.33, 1_000_000)).toBe(333_300);
  });

  it("handles zero income, 100%, and a fraction", () => {
    expect(savingsTarget(20, 0)).toBe(0);
    expect(savingsTarget(100, 1_000_001)).toBe(1_000_001);
    expect(savingsTarget(2.5, 1_000_000)).toBe(25_000);
  });

  it("keeps the plan target above the actionable target when income is partial", () => {
    expect(savingsTarget(20, 10_000_000)).toBe(2_000_000);
    expect(savingsTarget(20, 6_000_000)).toBe(1_200_000);
  });
});

describe("receivedIncomeForMonth", () => {
  it("counts only income dated on or before the as-of date", () => {
    const txs = [
      makeTransaction({
        type: "income",
        amount: 5_000_000,
        occurred_on: "2026-11-01",
      }),
      makeTransaction({
        id: "transaction-2",
        type: "income",
        amount: 7_000_000,
        occurred_on: "2026-11-25",
      }),
      makeTransaction({
        id: "transaction-3",
        type: "expense",
        amount: 1_000_000,
        occurred_on: "2026-11-02",
      }),
    ];

    expect(receivedIncomeForMonth(txs, "2026-11-10")).toBe(5_000_000);
    expect(receivedIncomeForMonth(txs, "2026-11-25")).toBe(12_000_000);
  });
});

describe("savingsRulePercentTotal", () => {
  const rules = [
    { id: "a", percent: 20, is_active: true, account_archived: false },
    { id: "b", percent: 10, is_active: true, account_archived: false },
    { id: "c", percent: 5, is_active: false, account_archived: false },
    { id: "d", percent: 15, is_active: true, account_archived: true },
  ];

  it("counts active rules on active accounts", () => {
    expect(savingsRulePercentTotal(rules)).toBe(30);
  });

  it("excludes the edited rule and archived accounts", () => {
    expect(savingsRulePercentTotal(rules, "a")).toBe(10);
  });
});

describe("savingsAllocationExceeds", () => {
  it("keeps 40% expenses and 60% savings within income", () => {
    expect(savingsAllocationExceeds(4_000_000, 60, 10_000_000)).toBe(false);
  });

  it("rejects 100% savings on top of 40% expenses", () => {
    expect(savingsAllocationExceeds(4_000_000, 100, 10_000_000)).toBe(true);
  });
});

describe("savingsGap", () => {
  it("returns the missing amount", () => {
    expect(savingsGap(2_000_000, 1_200_000)).toBe(800_000);
  });

  it("never returns a negative gap", () => {
    expect(savingsGap(2_000_000, 2_500_000)).toBe(0);
  });
});

describe("savingsFundedByCategory", () => {
  it("counts deposits from every source and ignores withdrawals", () => {
    const funded = savingsFundedByCategory([
      makeTransaction({
        type: "savings",
        category_id: "cat-1",
        amount: 400_000,
        savings_flow: "deposit",
      }),
      makeTransaction({
        id: "transaction-2",
        type: "savings",
        category_id: "cat-1",
        amount: 600_000,
        savings_flow: null,
      }),
      makeTransaction({
        id: "transaction-3",
        type: "savings",
        category_id: "cat-1",
        amount: 200_000,
        savings_flow: "withdrawal",
      }),
      makeTransaction({
        id: "transaction-4",
        type: "savings",
        category_id: "cat-2",
        amount: 900_000,
        savings_flow: "deposit",
      }),
    ]);

    expect(funded).toEqual({ "cat-1": 1_000_000, "cat-2": 900_000 });
  });
});

describe("savingsAllocationForMonth", () => {
  const rules = [
    { percent: 20, is_active: true, account_archived: false },
    { percent: 10, is_active: true, account_archived: false },
    { percent: 5, is_active: false, account_archived: false },
    { percent: 7, is_active: true, account_archived: true },
  ];

  it("uses active, non-archived rules for the current month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-11",
        currentMonth: "2026-11",
        incomeBase: 10_000_000,
        rules,
        settlements: [],
      }),
    ).toBe(3_000_000);
  });

  it("uses active, non-archived rules for a future month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-12",
        currentMonth: "2026-11",
        incomeBase: 8_000_000,
        rules,
        settlements: [],
      }),
    ).toBe(2_400_000);
  });

  it("uses recorded settlement targets for a past month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-10",
        currentMonth: "2026-11",
        incomeBase: 10_000_000,
        rules: [{ percent: 50, is_active: true, account_archived: false }],
        settlements: [
          { month: "2026-10", target_amount: 1_500_000 },
          { month: "2026-10", target_amount: 500_000 },
          { month: "2026-09", target_amount: 9_999_999 },
        ],
      }),
    ).toBe(2_000_000);
  });
});

describe("budgetAllocation with savings", () => {
  it("adds the savings amount to the allocation", () => {
    const allocation = budgetAllocation(
      [makeBudget({ limit_amount: 7_000_000 })],
      10_000_000,
      undefined,
      3_000_000,
    );

    expect(allocation.allocated).toBe(10_000_000);
    expect(allocation.remaining).toBe(0);
    expect(allocation.usedPct).toBe(1);
  });

  it("keeps the old behavior when no savings amount is passed", () => {
    const allocation = budgetAllocation(
      [makeBudget({ limit_amount: 7_000_000 })],
      10_000_000,
    );

    expect(allocation.allocated).toBe(7_000_000);
    expect(allocation.remaining).toBe(3_000_000);
  });
});

describe("settleSavingsRule error handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listSavingsRules.mockResolvedValue([
      {
        id: "rule-1",
        percent: 20,
        is_active: true,
        auto_deposit: true,
        account: {
          id: "account-1",
          name: "Emergency",
          category_id: "cat-1",
          is_archived: false,
        },
      },
    ]);
    mocks.getReceivedIncome.mockResolvedValue(1_000_000);
    mocks.getSavingsDepositsByCategory.mockResolvedValue({});
    mocks.listMonthlyIncomes.mockResolvedValue([]);
    mocks.checkSavingsDeposit.mockResolvedValue({ ok: true });
  });

  it("hides a raw RPC constraint error behind the fallback", async () => {
    const raw =
      'new row violates check constraint "savings_rule_settlements_amount_check"';
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const supabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: "23514", message: raw },
      }),
    } as unknown as Parameters<typeof settleSavingsRule>[0];

    const result = await settleSavingsRule(supabase, "rule-1", {
      features: { auto_savings: true },
    });

    if (result.ok) throw new Error("expected the settle call to fail");

    expect(result.error).toBe("Gagal menyimpan aturan tabungan");
    expect(result.error).not.toContain("constraint");
    expect(result.error).not.toContain(raw);
    expect(errorSpy).toHaveBeenCalledWith("[action:settleSavingsRule]", {
      code: "23514",
      message: raw,
    });
  });
});

describe("settleSavingsRule plan base", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listSavingsRules.mockResolvedValue([
      {
        id: "rule-1",
        percent: 10,
        is_active: true,
        auto_deposit: true,
        account: {
          id: "account-1",
          name: "Emergency",
          category_id: "cat-1",
          is_archived: false,
        },
      },
    ]);
    mocks.getSavingsDepositsByCategory.mockResolvedValue({});
    mocks.checkSavingsDeposit.mockResolvedValue({ ok: true });
  });

  function supabaseMock() {
    const rpc = vi.fn().mockResolvedValue({ data: 1_000_000, error: null });
    return { rpc } as unknown as Parameters<typeof settleSavingsRule>[0];
  }

  it("caps received income above the scheduled plan", async () => {
    mocks.getReceivedIncome.mockResolvedValue(12_000_000);
    mocks.listMonthlyIncomes.mockResolvedValue([
      makeIncome({ amount: 10_000_000 }),
    ]);
    const supabase = supabaseMock();

    const result = await settleSavingsRule(supabase, "rule-1", {
      features: { auto_savings: true },
    });

    expect(result).toEqual({ ok: true, amount: 1_000_000 });
    expect(supabase.rpc).toHaveBeenCalledWith(
      "settle_auto_savings",
      expect.objectContaining({
        p_max_amount: 1_000_000,
        p_plan_base: 10_000_000,
      }),
    );
  });

  it("uses received income when no schedule applies", async () => {
    mocks.getReceivedIncome.mockResolvedValue(12_000_000);
    mocks.listMonthlyIncomes.mockResolvedValue([
      makeIncome({ amount: 10_000_000, is_active: false }),
      makeIncome({ id: "bill-1", kind: "expense", amount: 2_000_000 }),
    ]);
    const supabase = supabaseMock();

    await settleSavingsRule(supabase, "rule-1", {
      features: { auto_savings: true },
    });

    expect(supabase.rpc).toHaveBeenCalledWith(
      "settle_auto_savings",
      expect.objectContaining({
        p_max_amount: 1_200_000,
        p_plan_base: null,
      }),
    );
  });
});
