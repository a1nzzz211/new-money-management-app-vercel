import { describe, expect, it } from "vitest";
import { debtStatusAfterEdit } from "@/lib/debt-status";

const NOW = "2026-12-04T03:00:00.000Z";

describe("debtStatusAfterEdit", () => {
  it("marks a debt paid when the amount drops to the paid total", () => {
    expect(
      debtStatusAfterEdit({
        amount: 250_000,
        paidAmount: 250_000,
        status: "unpaid",
        paidAt: null,
        now: NOW,
      }),
    ).toEqual({ status: "paid", paid_at: NOW });
  });

  it("marks a debt paid when the amount drops below the paid total", () => {
    expect(
      debtStatusAfterEdit({
        amount: 200_000,
        paidAmount: 250_000,
        status: "unpaid",
        paidAt: null,
        now: NOW,
      }),
    ).toEqual({ status: "paid", paid_at: NOW });
  });

  it("reopens a paid debt when the amount is raised above the paid total", () => {
    expect(
      debtStatusAfterEdit({
        amount: 500_000,
        paidAmount: 250_000,
        status: "paid",
        paidAt: "2026-11-20T08:15:00.000Z",
        now: NOW,
      }),
    ).toEqual({ status: "unpaid", paid_at: null });
  });

  it("keeps an unpaid debt unpaid while a balance remains", () => {
    expect(
      debtStatusAfterEdit({
        amount: 500_000,
        paidAmount: 0,
        status: "unpaid",
        paidAt: null,
        now: NOW,
      }),
    ).toEqual({ status: "unpaid", paid_at: null });
  });

  it("preserves the original paid_at when the debt stays settled", () => {
    expect(
      debtStatusAfterEdit({
        amount: 250_000,
        paidAmount: 250_000,
        status: "paid",
        paidAt: "2026-11-20T08:15:00.000Z",
        now: NOW,
      }),
    ).toEqual({ status: "paid", paid_at: "2026-11-20T08:15:00.000Z" });
  });

  it("backfills paid_at when a settled row has none", () => {
    expect(
      debtStatusAfterEdit({
        amount: 250_000,
        paidAmount: 250_000,
        status: "paid",
        paidAt: null,
        now: NOW,
      }),
    ).toEqual({ status: "paid", paid_at: NOW });
  });
});
