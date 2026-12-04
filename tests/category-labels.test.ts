import { describe, expect, it } from "vitest";
import {
  DEFAULT_CATEGORY_LABELS_EN,
  categoryDisplayName,
} from "@/lib/category-labels";

/** The 14 names seeded by supabase/migrations/0022_bills_utilities_category.sql. */
const SEEDED_NAMES = [
  "Makanan & Minuman",
  "Transportasi",
  "Belanja",
  "Tagihan & Utilitas",
  "Hutang/Piutang",
  "Hiburan",
  "Kesehatan",
  "Lain-lain",
  "Gaji",
  "Bonus",
  "Investasi",
  "Lainnya",
  "Tabungan",
  "Dana Darurat",
];

describe("categoryDisplayName", () => {
  it("has an English label for every seeded category", () => {
    expect(Object.keys(DEFAULT_CATEGORY_LABELS_EN).sort()).toEqual(
      [...SEEDED_NAMES].sort(),
    );
  });

  it("translates every seeded default in English", () => {
    for (const name of SEEDED_NAMES) {
      const label = categoryDisplayName(name, "en");
      expect(label.length).toBeGreaterThan(0);
      expect(label).toBe(DEFAULT_CATEGORY_LABELS_EN[name]);
    }

    expect(categoryDisplayName("Makanan & Minuman", "en")).toBe("Food & Drinks");
    expect(categoryDisplayName("Tagihan & Utilitas", "en")).toBe(
      "Bills & Utilities",
    );
    expect(categoryDisplayName("Gaji", "en")).toBe("Salary");
    expect(categoryDisplayName("Dana Darurat", "en")).toBe("Emergency Fund");
  });

  it("keeps seeded names unchanged in Indonesian", () => {
    for (const name of SEEDED_NAMES) {
      expect(categoryDisplayName(name, "id")).toBe(name);
    }
  });

  it("leaves custom names unchanged", () => {
    expect(categoryDisplayName("Kopi", "en")).toBe("Kopi");
    expect(categoryDisplayName("Kopi", "id")).toBe("Kopi");
  });
});
