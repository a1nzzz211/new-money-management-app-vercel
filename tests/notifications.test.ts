import { describe, expect, it } from "vitest";
import {
  buildDebtDigestPayload,
  debtDigestKey,
  isWithinDebtReminderWindow,
  DEBT_DIGEST_PAYLOAD_LIMIT,
} from "@/lib/notifications";

const today = "2026-11-07";

function debt(overrides: {
  id: string;
  due_date: string;
  amount: number;
  paid_amount?: number;
  status?: "unpaid" | "paid";
}) {
  return {
    id: overrides.id,
    status: overrides.status ?? ("unpaid" as const),
    counterparty: `Debt ${overrides.id}`,
    amount: overrides.amount,
    paid_amount: overrides.paid_amount ?? 0,
    due_date: overrides.due_date,
  };
}

describe("isWithinDebtReminderWindow", () => {
  it("includes overdue and due-today debts even with zero lead days", () => {
    expect(isWithinDebtReminderWindow("2026-11-06", today, 0)).toBe(true);
    expect(isWithinDebtReminderWindow("2026-11-07", today, 0)).toBe(true);
  });

  it("includes the lead-day boundary", () => {
    expect(isWithinDebtReminderWindow("2026-11-10", today, 3)).toBe(true);
    expect(isWithinDebtReminderWindow("2026-11-11", today, 3)).toBe(false);
  });

  it("ignores far-future debts", () => {
    expect(isWithinDebtReminderWindow("2026-12-01", today, 7)).toBe(false);
  });
});

describe("debtDigestKey", () => {
  it("is stable per day", () => {
    expect(debtDigestKey(today)).toBe("debt_digest:2026-11-07");
  });
});

describe("buildDebtDigestPayload", () => {
  it("uses the remaining amount and sorts the most urgent first", () => {
    const payload = buildDebtDigestPayload(
      [
        debt({ id: "a", due_date: "2026-11-10", amount: 500_000, paid_amount: 100_000 }),
        debt({ id: "b", due_date: "2026-11-05", amount: 200_000 }),
        debt({ id: "c", due_date: "2026-11-08", amount: 300_000 }),
        debt({
          id: "d",
          due_date: "2026-11-06",
          amount: 999_000,
          status: "paid",
        }),
      ],
      today,
    );

    expect(payload.count).toBe(3);
    expect(payload.debts.map((item) => item.id)).toEqual(["b", "c", "a"]);
    expect(payload.debts[0]).toMatchObject({
      amount: 200_000,
      days: -2,
    });
    expect(payload.debts[2]).toMatchObject({
      amount: 400_000,
      days: 3,
    });
  });

  it("caps the payload but keeps the full count", () => {
    const debts = Array.from({ length: 8 }, (_, index) =>
      debt({
        id: String(index),
        due_date: `2026-11-${String(8 + index).padStart(2, "0")}`,
        amount: 100_000,
      }),
    );

    const payload = buildDebtDigestPayload(debts, today);

    expect(payload.count).toBe(8);
    expect(payload.debts).toHaveLength(DEBT_DIGEST_PAYLOAD_LIMIT);
  });

  it("returns an empty payload when nothing is unpaid", () => {
    const payload = buildDebtDigestPayload(
      [debt({ id: "x", due_date: today, amount: 100_000, status: "paid" })],
      today,
    );

    expect(payload).toEqual({ count: 0, debts: [] });
  });
});
