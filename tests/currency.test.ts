import { describe, expect, it } from "vitest";
import {
  FALLBACK_RATES,
  formatMoney,
  formatRate,
  fromBase,
  roundForCurrency,
  toBase,
} from "@/lib/currency";

describe("currency conversion", () => {
  it("converts to and from the IDR base", () => {
    expect(toBase(16, "USD", FALLBACK_RATES)).toBe(259_200);
    expect(fromBase(259_200, "USD", FALLBACK_RATES)).toBe(16);
  });

  it("leaves IDR unchanged", () => {
    expect(toBase(12_345, "IDR", FALLBACK_RATES)).toBe(12_345);
    expect(fromBase(12_345, "IDR", FALLBACK_RATES)).toBe(12_345);
  });

  it("falls back to the original amount for an invalid rate", () => {
    const broken = {
      ...FALLBACK_RATES,
      idrPerUnit: { ...FALLBACK_RATES.idrPerUnit, USD: 0 },
    };

    expect(toBase(10, "USD", broken)).toBe(10);
    expect(fromBase(10, "USD", broken)).toBe(10);
  });
});

describe("roundForCurrency", () => {
  it("uses the currency's decimal precision", () => {
    expect(roundForCurrency(1_234.56, "IDR")).toBe(1_235);
    expect(roundForCurrency(1_234.56, "JPY")).toBe(1_235);
    expect(roundForCurrency(1_234.567, "USD")).toBe(1_234.57);
  });
});

describe("formatMoney", () => {
  it("formats IDR with locale-aware separators", () => {
    const id = formatMoney(1_000_000, {
      currency: "IDR",
      rates: FALLBACK_RATES,
      locale: "id",
    });
    const en = formatMoney(1_000_000, {
      currency: "IDR",
      rates: FALLBACK_RATES,
      locale: "en",
    });

    expect(id).toContain("1.000.000");
    expect(en).toContain("1,000,000");
  });

  it("drops decimals for JPY", () => {
    const value = formatMoney(105_000, {
      currency: "JPY",
      rates: FALLBACK_RATES,
      locale: "en",
    });

    expect(value).toContain("1,000");
    expect(value).not.toContain("1,000.00");
  });
});

describe("formatRate", () => {
  it("formats the IDR rate per unit with locale separators", () => {
    expect(formatRate("USD", FALLBACK_RATES, "id")).toContain("16.200");
    expect(formatRate("IDR", FALLBACK_RATES, "id")).toBe("IDR");
  });
});
