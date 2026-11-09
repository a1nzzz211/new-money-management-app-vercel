import { describe, expect, it } from "vitest";
import {
  EASE_OUT,
  REVEAL_STAGGER,
  SHOWCASE_DURATION,
  SPRING,
  UI_DURATION,
} from "@/components/motion/motion-tokens";

describe("motion tokens", () => {
  it("keeps UI motion inside the app budget", () => {
    expect(UI_DURATION).toBeGreaterThanOrEqual(0.15);
    expect(UI_DURATION).toBeLessThanOrEqual(0.22);
  });

  it("keeps showcase motion expressive but short", () => {
    expect(SHOWCASE_DURATION).toBeGreaterThanOrEqual(0.3);
    expect(SHOWCASE_DURATION).toBeLessThanOrEqual(0.6);
  });

  it("keeps stagger short enough to read as one gesture", () => {
    expect(REVEAL_STAGGER).toBeGreaterThan(0);
    expect(REVEAL_STAGGER).toBeLessThanOrEqual(0.08);
  });

  it("defines a spring and a four-point ease-out curve", () => {
    expect(SPRING).toMatchObject({ type: "spring" });
    expect(SPRING.stiffness).toBeGreaterThan(300);
    expect(EASE_OUT).toHaveLength(4);
  });
});
