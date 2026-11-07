import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { localizeActionError } from "@/lib/i18n/action-errors";

describe("dictionaries", () => {
  it("keeps the same keys in both locales", () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(
      Object.keys(dictionaries.id).sort(),
    );
  });

  it("has no empty or non-string values", () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(typeof value, `${locale}.${key}`).toBe("string");
        expect(value.trim().length, `${locale}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("keeps UI copy free of semicolons and em dashes", () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value, `${locale}.${key}`).not.toMatch(/[;—–]/);
      }
    }
  });

  it("contains shared navigation and money labels", () => {
    for (const dictionary of Object.values(dictionaries)) {
      expect(dictionary.navDashboard).toBeTruthy();
      expect(dictionary.navSavings).toBeTruthy();
      expect(dictionary.netBalance).toBeTruthy();
      expect(dictionary.remainingLabel).toBeTruthy();
    }
  });
});

describe("guide tours", () => {
  it("keeps guide-tour copy free of semicolons and em/en dashes", () => {
    for (const file of ["../lib/guide-tours.ts", "../lib/guide-tours-en.ts"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      for (const value of source.match(/"([^"\\]|\\.)*"/g) ?? []) {
        expect(value, file).not.toMatch(/[;—–]/);
      }
    }
  });
});

describe("localizeActionError", () => {
  it("passes Indonesian messages through unchanged", () => {
    const message = "Anggaran tidak ditemukan";

    expect(localizeActionError(message, "id")).toBe(message);
  });

  it("translates known validation and action messages", () => {
    expect(localizeActionError("Anggaran tidak ditemukan", "en")).toBe(
      "Budget not found",
    );
    expect(localizeActionError("Maksimal 80 karakter", "en")).toBe(
      "Maximum 80 characters",
    );
  });

  it("handles the dynamic replacement-category message", () => {
    const message =
      'Kategori pengganti "Lain-lain" tidak ditemukan. Buat kategori tersebut terlebih dahulu sebelum menghapus kategori ini.';

    expect(localizeActionError(message, "en")).toBe(
      'Replacement category "Lain-lain" was not found. Create it before deleting this category.',
    );
  });

  it("leaves unknown messages untouched", () => {
    expect(localizeActionError("Something unexpected", "en")).toBe(
      "Something unexpected",
    );
  });
});
