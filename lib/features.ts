import type { FeatureStage } from "@/lib/types";

/**
 * Every user-visible experiment lives here.
 *
 * - `labs`: hidden until the user turns it on in Settings > Labs.
 * - `released`: on for everyone.
 * - `retired`: off for everyone, key reserved so old profile rows cannot
 *   re-enable removed code.
 *
 * Move a lab to `released` only with usage and feedback in `feature_events`,
 * recorded in TASK.md. See `docs/test-case/README.md`.
 */
export const FEATURES = {
  auto_savings: { stage: "labs" },
  budget_preview: { stage: "labs" },
  cash_forecast: { stage: "labs" },
  command_palette: { stage: "labs" },
  savings_funded_expense: { stage: "labs" },
  widget_shelf: { stage: "labs" },
} as const satisfies Record<string, { stage: FeatureStage }>;

export type FeatureKey = keyof typeof FEATURES;

export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];

export function isFeatureKey(value: string): value is FeatureKey {
  return Object.prototype.hasOwnProperty.call(FEATURES, value);
}

/** Pure stage rule, so every stage stays testable without a registry entry. */
export function resolveFeature(
  stage: FeatureStage | undefined,
  enabled: boolean | undefined,
): boolean {
  if (stage === "released") return true;
  if (stage !== "labs") return false;
  return enabled === true;
}

export type FeatureSnapshot =
  | { features?: Record<string, boolean> | null }
  | null
  | undefined;

/**
 * The one gate. Use it in server actions before any gated read or write, and
 * in client components to decide whether to render.
 */
export function isFeatureEnabled(
  profile: FeatureSnapshot,
  key: FeatureKey,
): boolean {
  if (!isFeatureKey(key)) return false;
  return resolveFeature(FEATURES[key].stage, profile?.features?.[key]);
}

export function labsFeatures(): FeatureKey[] {
  return FEATURE_KEYS.filter((key) => FEATURES[key].stage === "labs");
}
