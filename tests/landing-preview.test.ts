import { describe, expect, it } from "vitest";
import { buildPreviewSections } from "@/lib/landing-preview";
import { dictionaries } from "@/lib/i18n/dictionaries";

describe("buildPreviewSections", () => {
  it("returns the four preview sections in order", () => {
    const sections = buildPreviewSections(dictionaries.id, "id");
    expect(sections.map((section) => section.id)).toEqual([
      "dashboard",
      "transactions",
      "budgets",
      "savings",
    ]);
  });

  it("uses dictionary labels and a formatted amount", () => {
    const t = dictionaries.en;
    const [first] = buildPreviewSections(t, "en");
    expect(first.label).toBe(t.navDashboard);
    expect(first.caption).toBe(t.netBalance);
    expect(first.value).toMatch(/[0-9]/);
  });

  it("keeps every bar chart twelve values between 0 and 100", () => {
    for (const section of buildPreviewSections(dictionaries.id, "id")) {
      expect(section.bars).toHaveLength(12);
      for (const bar of section.bars) {
        expect(bar).toBeGreaterThanOrEqual(0);
        expect(bar).toBeLessThanOrEqual(100);
      }
    }
  });

  it("formats amounts per locale instead of a hardcoded symbol", () => {
    const id = buildPreviewSections(dictionaries.id, "id")[0].value;
    const en = buildPreviewSections(dictionaries.en, "en")[0].value;
    expect(id).not.toBe(en);
  });
});
