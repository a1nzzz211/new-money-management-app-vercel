import { describe, expect, it } from "vitest";
import { FEATURE_KEYS } from "@/lib/features";
import {
  budgetSchema,
  categorySchema,
  dashboardLayoutSchema,
  debtSchema,
  deleteAccountSchema,
  featureEventSchema,
  featureToggleSchema,
  notificationPreferencesSchema,
  pruneDataSchema,
  savingsRuleSchema,
  transactionSchema,
} from "@/lib/validation";

const uuid = crypto.randomUUID();

describe("transactionSchema", () => {
  it("coerces a positive amount and trims the description", () => {
    const result = transactionSchema.safeParse({
      type: "expense",
      categoryId: uuid,
      amount: "1500",
      description: "  lunch  ",
      occurredOn: "2026-11-07",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amount).toBe(1500);
      expect(result.data.description).toBe("lunch");
    }
  });

  it("accepts a savings account when the expense is funded from savings", () => {
    const result = transactionSchema.safeParse({
      type: "expense",
      categoryId: uuid,
      amount: 200000,
      occurredOn: "2026-11-07",
      savingsAccountId: uuid,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.savingsAccountId).toBe(uuid);
    }
  });

  it("rejects a malformed savings account id", () => {
    expect(
      transactionSchema.safeParse({
        type: "expense",
        categoryId: uuid,
        amount: 200000,
        occurredOn: "2026-11-07",
        savingsAccountId: "not-a-uuid",
      }).success,
    ).toBe(false);
  });

  it("rejects zero amounts, invalid types, and malformed dates", () => {
    const base = {
      type: "expense",
      categoryId: uuid,
      amount: 1000,
      occurredOn: "2026-11-07",
    };

    expect(
      transactionSchema.safeParse({ ...base, amount: 0 }).success,
    ).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base, type: "transfer" }).success,
    ).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base, occurredOn: "07-11-2026" })
        .success,
    ).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base, categoryId: "not-a-uuid" })
        .success,
    ).toBe(false);
  });
});

describe("budgetSchema", () => {
  const base = {
    categoryId: uuid,
    month: "2026-11",
  };

  it("accepts a fixed budget", () => {
    const result = budgetSchema.safeParse({
      ...base,
      limitMode: "fixed",
      limitAmount: 500_000,
    });

    expect(result.success).toBe(true);
  });

  it("rejects a fixed budget without an amount", () => {
    const result = budgetSchema.safeParse({ ...base, limitMode: "fixed" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["limitAmount"]);
    }
  });

  it("rejects percentages above 100", () => {
    expect(
      budgetSchema.safeParse({
        ...base,
        limitMode: "percent",
        limitPercent: 150,
      }).success,
    ).toBe(false);
  });

  it("accepts a valid percentage budget", () => {
    expect(
      budgetSchema.safeParse({
        ...base,
        limitMode: "percent",
        limitPercent: 20,
      }).success,
    ).toBe(true);
  });
});

describe("categorySchema", () => {
  it("rejects invalid colors and empty names", () => {
    const base = { kind: "expense", color: "#ef4444" };

    expect(
      categorySchema.safeParse({ ...base, name: "Food" }).success,
    ).toBe(true);
    expect(
      categorySchema.safeParse({ ...base, name: " " }).success,
    ).toBe(false);
    expect(
      categorySchema.safeParse({ ...base, name: "Food", color: "red" })
        .success,
    ).toBe(false);
  });
});

describe("debtSchema", () => {
  it("requires a counterparty, a positive amount, and a due date", () => {
    const base = {
      counterparty: "Andi",
      amount: 100_000,
      dueDate: "2026-12-01",
    };

    expect(debtSchema.safeParse(base).success).toBe(true);
    expect(
      debtSchema.safeParse({ ...base, counterparty: "   " }).success,
    ).toBe(false);
    expect(debtSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(
      debtSchema.safeParse({ ...base, dueDate: "01-12-2026" }).success,
    ).toBe(false);
  });
});

describe("destructive confirmation schemas", () => {
  it("requires a typed email for account deletion", () => {
    expect(deleteAccountSchema.safeParse({ confirmation: "a@b.com" }).success).toBe(
      true,
    );
    expect(deleteAccountSchema.safeParse({ confirmation: "   " }).success).toBe(
      false,
    );
  });

  it("requires a 4–12 character alphanumeric prune code", () => {
    expect(pruneDataSchema.safeParse({ challenge: "A1B2C3" }).success).toBe(
      true,
    );
    expect(pruneDataSchema.safeParse({ challenge: "abc" }).success).toBe(false);
    expect(
      pruneDataSchema.safeParse({ challenge: "A1B2C3D4E5F6G7" }).success,
    ).toBe(false);
    expect(pruneDataSchema.safeParse({ challenge: "A1-B2" }).success).toBe(
      false,
    );
  });
});

describe("notification preferences schema", () => {
  it("accepts a lead window from 0 to 30 days", () => {
    expect(
      notificationPreferencesSchema.safeParse({
        debtReminders: true,
        debtLeadDays: 3,
      }).success,
    ).toBe(true);
    expect(
      notificationPreferencesSchema.safeParse({
        debtReminders: false,
        debtLeadDays: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects out-of-range or fractional lead days", () => {
    for (const debtLeadDays of [-1, 31, 3.5]) {
      expect(
        notificationPreferencesSchema.safeParse({
          debtReminders: true,
          debtLeadDays,
        }).success,
      ).toBe(false);
    }
  });
});

describe("featureToggleSchema", () => {
  it("accepts a registry key with a boolean", () => {
    expect(
      featureToggleSchema.safeParse({
        key: "command_palette",
        enabled: true,
      }).success,
    ).toBe(true);
  });

  it("rejects unknown keys and non-boolean values", () => {
    expect(
      featureToggleSchema.safeParse({ key: "closed_beta", enabled: true }).success,
    ).toBe(false);
    expect(
      featureToggleSchema.safeParse({ key: "command_palette", enabled: "yes" })
        .success,
    ).toBe(false);
  });
});

describe("featureEventSchema", () => {
  it("accepts every registered feature key", () => {
    for (const key of FEATURE_KEYS) {
      expect(
        featureToggleSchema.safeParse({ key, enabled: true }).success,
      ).toBe(true);
      expect(
        featureEventSchema.safeParse({ key, kind: "helpful" }).success,
      ).toBe(true);
    }
  });

  it("accepts a vote with a short note", () => {
    expect(
      featureEventSchema.safeParse({
        key: "command_palette",
        kind: "helpful",
        note: "cepat",
      }).success,
    ).toBe(true);
  });

  it("rejects unknown kinds and long notes", () => {
    expect(
      featureEventSchema.safeParse({ key: "command_palette", kind: "like" })
        .success,
    ).toBe(false);
    expect(
      featureEventSchema.safeParse({
        key: "command_palette",
        kind: "helpful",
        note: "x".repeat(501),
      }).success,
    ).toBe(false);
  });
});

describe("dashboardLayoutSchema", () => {
  it("accepts known, unique widget keys", () => {
    expect(
      dashboardLayoutSchema.safeParse({ hidden: ["goals", "accounts"] }).success,
    ).toBe(true);
    expect(dashboardLayoutSchema.safeParse({ hidden: [] }).success).toBe(true);
  });

  it("rejects unknown and duplicate keys", () => {
    expect(
      dashboardLayoutSchema.safeParse({ hidden: ["closed_beta"] }).success,
    ).toBe(false);
    expect(
      dashboardLayoutSchema.safeParse({ hidden: ["goals", "goals"] }).success,
    ).toBe(false);
  });
});

describe("savingsRuleSchema", () => {
  it("accepts a percentage and defaults automatic deposits on", () => {
    const result = savingsRuleSchema.safeParse({
      accountId: uuid,
      percent: "20",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.percent).toBe(20);
      expect(result.data.autoDeposit).toBe(true);
    }
  });

  it("rejects zero, above 100, and a malformed account", () => {
    expect(
      savingsRuleSchema.safeParse({ accountId: uuid, percent: 0 }).success,
    ).toBe(false);
    expect(
      savingsRuleSchema.safeParse({ accountId: uuid, percent: 100.01 }).success,
    ).toBe(false);
    expect(
      savingsRuleSchema.safeParse({
        accountId: "not-a-uuid",
        percent: 20,
      }).success,
    ).toBe(false);
  });
});
