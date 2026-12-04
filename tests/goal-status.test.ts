import { describe, expect, it } from "vitest";
import { reconcileGoalStatus } from "@/lib/goal-status";
import type { GoalStatus } from "@/lib/types";

describe("reconcileGoalStatus", () => {
  it("keeps an archived goal archived no matter the amount", () => {
    expect(reconcileGoalStatus("archived", 1_000_000, 0)).toBe("archived");
    expect(reconcileGoalStatus("archived", 1_000_000, 5_000_000)).toBe(
      "archived",
    );
  });

  it("reactivates an achieved goal when the target is raised above saved", () => {
    expect(reconcileGoalStatus("achieved", 5_000_000, 2_000_000)).toBe("active");
  });

  it("marks an active goal achieved when the target drops to saved", () => {
    expect(reconcileGoalStatus("active", 2_000_000, 2_000_000)).toBe("achieved");
  });

  it("marks an active goal achieved when the target drops below saved", () => {
    expect(reconcileGoalStatus("active", 1_000_000, 3_500_000)).toBe(
      "achieved",
    );
  });

  it("keeps an active goal active while saved is below target", () => {
    expect(reconcileGoalStatus("active", 4_000_000, 3_999_999)).toBe("active");
  });

  it("keeps an achieved goal achieved when the target is raised within saved", () => {
    expect(reconcileGoalStatus("achieved", 3_000_000, 5_000_000)).toBe(
      "achieved",
    );
  });

  it("covers every status", () => {
    const statuses: GoalStatus[] = ["active", "achieved", "archived"];
    for (const status of statuses) {
      expect(statuses).toContain(reconcileGoalStatus(status, 100, 100));
    }
  });
});
