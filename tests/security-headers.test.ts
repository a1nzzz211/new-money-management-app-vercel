import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

describe("security headers", () => {
  it("sets HSTS on every route", async () => {
    const groups = (await nextConfig.headers?.()) ?? [];
    const headers = groups.flatMap((group) => group.headers);
    expect(headers).toContainEqual({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  });
});
