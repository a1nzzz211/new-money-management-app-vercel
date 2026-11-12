import { describe, expect, it } from "vitest";
import {
  canReuseMonthTotals,
  filterHref,
  isReversedRange,
  modeChangeUpdates,
} from "@/lib/transaction-filters";

describe("filterHref", () => {
  it("resets pagination and applies updates", () => {
    expect(
      filterHref("/transaksi", "page=3&month=2026-10&type=expense", {
        month: "2026-11",
        type: null,
      }),
    ).toBe("/transaksi?month=2026-11");
  });

  it("drops the query string when nothing is left", () => {
    expect(filterHref("/transaksi", "month=2026-10", { month: null })).toBe(
      "/transaksi",
    );
  });

  it("replaces an existing value without reordering unrelated params", () => {
    expect(
      filterHref("/transaksi", "search=coffee&page=2", { search: "tea" }),
    ).toBe("/transaksi?search=tea");
  });
});

describe("modeChangeUpdates", () => {
  it("starts range mode on the current month", () => {
    expect(modeChangeUpdates(true, "2026-11")).toEqual({
      mode: "range",
      month: null,
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("returns to month mode on the current month", () => {
    expect(modeChangeUpdates(false, "2026-11")).toEqual({
      mode: null,
      from: null,
      to: null,
      sort: null,
      dir: null,
      month: "2026-11",
    });
  });
});

describe("isReversedRange", () => {
  it("detects a start date after the end date", () => {
    expect(isReversedRange("2026-11-10", "2026-11-01")).toBe(true);
    expect(isReversedRange("2026-11-01", "2026-11-10")).toBe(false);
    expect(isReversedRange("2026-11-01", undefined)).toBe(false);
    expect(isReversedRange(undefined, "2026-11-10")).toBe(false);
  });
});

describe("canReuseMonthTotals", () => {
  it("reuses totals for the current month with no other filter", () => {
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        currentMonth: "2026-11",
      }),
    ).toBe(true);
  });

  it("reuses totals for a range that is exactly the current month", () => {
    expect(
      canReuseMonthTotals({
        isRange: true,
        from: "2026-11-01",
        to: "2026-11-30",
        currentMonth: "2026-11",
      }),
    ).toBe(true);
  });

  it("does not reuse totals when the view is wider or filtered", () => {
    expect(
      canReuseMonthTotals({
        isRange: true,
        from: "2026-10-01",
        to: "2026-11-30",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: true,
        from: "2026-11-01",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        type: "expense",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        categoryId: "cat-1",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        search: "coffee",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-10",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
  });
});
