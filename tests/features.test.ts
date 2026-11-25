import { describe, expect, it } from "vitest";
import {
  FEATURES,
  FEATURE_KEYS,
  isFeatureEnabled,
  isFeatureKey,
  resolveFeature,
} from "@/lib/features";

describe("resolveFeature", () => {
  it("enables released features even without an opt-in", () => {
    expect(resolveFeature("released", undefined)).toBe(true);
    expect(resolveFeature("released", false)).toBe(true);
  });

  it("never enables retired or unknown features", () => {
    expect(resolveFeature("retired", true)).toBe(false);
    expect(resolveFeature(undefined, true)).toBe(false);
  });

  it("enables a lab only when the user opted in", () => {
    expect(resolveFeature("labs", true)).toBe(true);
    expect(resolveFeature("labs", false)).toBe(false);
    expect(resolveFeature("labs", undefined)).toBe(false);
  });
});

describe("isFeatureEnabled", () => {
  it("reads the labs opt-in from the profile snapshot", () => {
    expect(
      isFeatureEnabled({ features: { command_palette: true } }, "command_palette"),
    ).toBe(true);
    expect(
      isFeatureEnabled({ features: { command_palette: false } }, "command_palette"),
    ).toBe(false);
    expect(isFeatureEnabled({ features: {} }, "command_palette")).toBe(false);
    expect(isFeatureEnabled(null, "command_palette")).toBe(false);
  });

  it("ignores keys that are not in the registry", () => {
    expect(
      isFeatureEnabled(
        { features: { closed_beta: true } },
        "closed_beta" as "command_palette",
      ),
    ).toBe(false);
  });
});

describe("isFeatureKey", () => {
  it("accepts registry keys and rejects anything else", () => {
    expect(FEATURE_KEYS.every(isFeatureKey)).toBe(true);
    expect(isFeatureKey("command_palette")).toBe(true);
    expect(isFeatureKey("closed_beta")).toBe(false);
  });
});

describe("auto savings lab", () => {
  it("registers auto savings as a lab", () => {
    expect(FEATURES.auto_savings.stage).toBe("labs");
    expect(
      isFeatureEnabled({ features: { auto_savings: true } }, "auto_savings"),
    ).toBe(true);
    expect(isFeatureEnabled({ features: {} }, "auto_savings")).toBe(false);
  });
});
