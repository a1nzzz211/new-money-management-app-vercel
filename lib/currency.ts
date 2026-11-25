import type { AppLocale, Currency } from "@/lib/types";

export interface CurrencyMeta {
  code: Currency;
  label: string;
  labelEn: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: "IDR", label: "Rupiah", labelEn: "Rupiah", decimals: 0 },
  {
    code: "MYR",
    label: "Ringgit Malaysia",
    labelEn: "Malaysian Ringgit",
    decimals: 2,
  },
  { code: "USD", label: "Dolar AS", labelEn: "US Dollar", decimals: 2 },
  { code: "EUR", label: "Euro", labelEn: "Euro", decimals: 2 },
  { code: "JPY", label: "Yen Jepang", labelEn: "Japanese Yen", decimals: 0 },
  { code: "CNY", label: "Yuan Tiongkok", labelEn: "Chinese Yuan", decimals: 2 },
];

export const CURRENCY_BY_CODE: Record<Currency, CurrencyMeta> = CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<Currency, CurrencyMeta>,
);

export interface Rates {
  /** How many IDR one unit of the target currency is worth. */
  idrPerUnit: Record<Currency, number>;
  asOf: string; // ISO date
  source: "live" | "fallback";
}

/** Last-resort snapshot used when the rate provider is unavailable. */
export const FALLBACK_RATES: Rates = {
  idrPerUnit: {
    IDR: 1,
    MYR: 3_600,
    USD: 16_200,
    EUR: 17_600,
    JPY: 105,
    CNY: 2_250,
  },
  asOf: "2026-11-01",
  source: "fallback",
};

/** Convert an amount entered in `currency` to the IDR base value. */
export function toBase(amount: number, currency: Currency, rates: Rates): number {
  if (currency === "IDR") return amount;
  const rate = rates.idrPerUnit[currency];
  if (!Number.isFinite(rate) || rate <= 0) return amount;
  return amount * rate;
}

/** Convert a stored IDR amount to the display currency. */
export function fromBase(
  amountIdr: number,
  currency: Currency,
  rates: Rates,
): number {
  if (currency === "IDR") return amountIdr;
  const rate = rates.idrPerUnit[currency];
  if (!Number.isFinite(rate) || rate <= 0) return amountIdr;
  return amountIdr / rate;
}

export function roundForCurrency(amount: number, currency: Currency): number {
  const decimals = CURRENCY_BY_CODE[currency].decimals;
  const factor = 10 ** decimals;
  return Math.round(amount * factor) / factor;
}

/** Value to prefill an <input> when editing an IDR amount. */
export function amountForInput(
  amountIdr: number,
  currency: Currency,
  rates: Rates,
): string {
  const value = roundForCurrency(fromBase(amountIdr, currency, rates), currency);
  return String(value);
}

function intlLocale(locale: AppLocale): string {
  return locale === "en" ? "en-US" : "id-ID";
}

export interface FormatMoneyOptions {
  currency: Currency;
  locale?: AppLocale;
  rates: Rates;
}

/**
 * Formatters are pure configuration, not user data, so a module-level cache is
 * safe on both the server and the client. Rebuilding one per amount is costly.
 */
const numberFormats = new Map<string, Intl.NumberFormat>();

function getNumberFormat(
  locale: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  const cached = numberFormats.get(key);
  if (cached) return cached;

  const created = new Intl.NumberFormat(locale, options);
  numberFormats.set(key, created);
  return created;
}

/** Format an IDR base amount using the user's currency and locale. */
export function formatMoney(
  amountIdr: number,
  { currency, locale = "id", rates }: FormatMoneyOptions,
): string {
  const amount = fromBase(amountIdr, currency, rates);
  const decimals = CURRENCY_BY_CODE[currency].decimals;

  try {
    return getNumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(decimals)}`;
  }
}

/** Compact currency for chart axes, e.g. "Rp1,5 jt" or "$1.2K". */
export function formatMoneyShort(
  amountIdr: number,
  { currency, locale = "id", rates }: FormatMoneyOptions,
): string {
  const amount = fromBase(amountIdr, currency, rates);
  const decimals = CURRENCY_BY_CODE[currency].decimals;

  try {
    return getNumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: Math.max(1, decimals),
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(decimals)}`;
  }
}

/** Rate text for settings/export notes, e.g. "1 USD = Rp 16.200". */
export function formatRate(
  currency: Currency,
  rates: Rates,
  locale: AppLocale = "id",
): string {
  if (currency === "IDR") return "IDR";
  const idr = rates.idrPerUnit[currency];
  const formatted = getNumberFormat(intlLocale(locale), {
    maximumFractionDigits: 2,
  }).format(idr);
  return `1 ${currency} = Rp ${formatted}`;
}
