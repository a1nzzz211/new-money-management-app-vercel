import { afterEach, describe, expect, it, vi } from "vitest";
import { siteBaseUrl } from "@/lib/auth/site-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteBaseUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL and strips trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://planner.example.com///");
    expect(siteBaseUrl()).toBe("https://planner.example.com");
  });

  it("falls back to localhost for local development", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteBaseUrl()).toBe("http://localhost:3000");
  });
});
