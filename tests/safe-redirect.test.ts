import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/auth/safe-redirect";

const DEFAULT_REDIRECT = "/dashboard";

describe("safeRedirectPath", () => {
  const rejected: Array<[string, string | null]> = [
    ["missing value", null],
    ["empty string", ""],
    ["protocol-relative", "//evil.com"],
    ["absolute https URL", "https://evil.com"],
    ["javascript scheme", "javascript:alert(1)"],
    ["dot-dot segment collapsing into a protocol-relative path", "/..//evil.com"],
    ["encoded dot-dot segment", "/%2e%2e//evil.com"],
    ["dot segment followed by a slash", "/.//evil.com"],
    ["backslash inside the path", "/..\\/evil.com"],
    ["leading backslash pair", "/\\evil.com"],
    ["leading single backslash", "\\evil.com"],
    ["relative path without a leading slash", "dashboard"],
    ["whitespace before the path", "  /goals"],
    ["tab control character", "/\t/goals"],
    ["NUL control character", "/\u0000goals"],
  ];

  it.each(rejected)("falls back to %s", (_label, payload) => {
    expect(safeRedirectPath(payload)).toBe(DEFAULT_REDIRECT);
  });

  const allowed: Array<[string, string]> = [
    ["/goals", "/goals"],
    ["/transaksi?month=2026-12", "/transaksi?month=2026-12"],
    ["/", "/"],
    ["/dashboard", "/dashboard"],
    ["/goals?tab=active#top", "/goals?tab=active#top"],
  ];

  it.each(allowed)("keeps the same-origin path %s", (payload, expected) => {
    expect(safeRedirectPath(payload)).toBe(expected);
  });

  it("normalizes dot segments instead of returning the raw input", () => {
    expect(safeRedirectPath("/goals/../dashboard")).toBe("/dashboard");
  });
});
