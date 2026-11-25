import { describe, expect, it } from "vitest";
import { categoryDisplayName } from "@/lib/category-labels";

describe("categoryDisplayName", () => {
  it("translates the seeded bills category in English", () => {
    expect(categoryDisplayName("Tagihan & Utilitas", "en")).toBe(
      "Bills & Utilities",
    );
  });

  it("leaves Indonesian and custom names unchanged", () => {
    expect(categoryDisplayName("Tagihan & Utilitas", "id")).toBe(
      "Tagihan & Utilitas",
    );
    expect(categoryDisplayName("Kopi", "en")).toBe("Kopi");
  });
});
