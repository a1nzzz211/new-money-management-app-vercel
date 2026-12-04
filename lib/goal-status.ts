import type { GoalStatus } from "@/lib/types";

/**
 * Status a goal should have after its target changes.
 * Archived goals stay archived; otherwise a reached target means achieved.
 */
export function reconcileGoalStatus(
  current: GoalStatus,
  targetAmount: number,
  savedTotal: number,
): GoalStatus {
  if (current === "archived") return "archived";
  return savedTotal >= targetAmount ? "achieved" : "active";
}
