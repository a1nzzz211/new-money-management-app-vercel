import { describe, expect, it } from "vitest";
import {
  DASHBOARD_WIDGET_KEYS,
  hiddenDashboardWidgets,
  isDashboardWidgetKey,
  savedHiddenWidgets,
} from "@/lib/dashboard-widgets";

describe("savedHiddenWidgets", () => {
  it("drops unknown keys and duplicates", () => {
    expect(
      savedHiddenWidgets({ hidden: ["closed_beta", "goals", "goals"] }),
    ).toEqual(["goals"]);
  });

  it("tolerates a missing or empty layout", () => {
    expect(savedHiddenWidgets(null)).toEqual([]);
    expect(savedHiddenWidgets({})).toEqual([]);
  });
});

describe("hiddenDashboardWidgets", () => {
  it("hides nothing when the shelf is off", () => {
    expect(hiddenDashboardWidgets({ hidden: ["goals"] }, false).size).toBe(0);
  });

  it("returns the stored keys when the shelf is on", () => {
    const hidden = hiddenDashboardWidgets(
      { hidden: ["goals", "accounts"] },
      true,
    );
    expect([...hidden]).toEqual(["goals", "accounts"]);
  });

  it("ignores unknown keys and tolerates empty layouts", () => {
    expect([...hiddenDashboardWidgets({ hidden: ["closed_beta"] }, true)]).toEqual(
      [],
    );
    expect([...hiddenDashboardWidgets(null, true)]).toEqual([]);
    expect([...hiddenDashboardWidgets({}, true)]).toEqual([]);
  });
});

describe("dashboard widget keys", () => {
  it("accepts registry keys and rejects anything else", () => {
    expect(DASHBOARD_WIDGET_KEYS.every(isDashboardWidgetKey)).toBe(true);
    expect(isDashboardWidgetKey("goals")).toBe(true);
    expect(isDashboardWidgetKey("closed_beta")).toBe(false);
  });
});
