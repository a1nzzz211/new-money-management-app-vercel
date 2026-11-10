import {
  eachDayOfInterval,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import type { AppLocale } from "@/lib/types";

function dateLocale(locale: AppLocale = "id") {
  return locale === "en" ? enUS : idLocale;
}

/** Format a number as Indonesian Rupiah, e.g. 1500000 -> "Rp 1.500.000". */
export function rupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

/** Short rupiah for chart axes, e.g. 1500000 -> "1,5 jt". */
export function rupiahShort(value: number): string {
  if (Math.abs(value) >= 1_000_000_000)
    return `${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (Math.abs(value) >= 1_000_000)
    return `${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (Math.abs(value) >= 1_000)
    return `${(value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`;
  return value.toLocaleString("id-ID");
}

/**
 * "2026-09-13" -> "13-Sep-2026". One display format for every locale, matching
 * the date fields so a stored date reads the same everywhere.
 */
export function tanggal(iso: string, locale: AppLocale = "id"): string {
  return format(parseISO(iso), "dd-MMM-yyyy", { locale: dateLocale(locale) });
}

/** Same rule in dense rows and card meta. */
export function tanggalPendek(iso: string, locale: AppLocale = "id"): string {
  return format(parseISO(iso), "dd-MMM-yyyy", { locale: dateLocale(locale) });
}

/** Day number for a YYYY-MM-DD date, e.g. "9". */
export function hariAngka(iso: string): string {
  return format(parseISO(iso), "d");
}

/** Short month name for a YYYY-MM-DD date, e.g. "Nov". */
export function bulanPendek(iso: string, locale: AppLocale = "id"): string {
  return format(parseISO(iso), "MMM", { locale: dateLocale(locale) });
}

/** "2026-09" -> "September 2026" */
export function namaBulan(
  monthKey: string,
  locale: AppLocale = "id",
): string {
  return format(parseISO(`${monthKey}-01`), "MMMM yyyy", {
    locale: dateLocale(locale),
  });
}

/** "2026-09" -> "Sep 2026" */
export function namaBulanPendek(
  monthKey: string,
  locale: AppLocale = "id",
): string {
  return format(parseISO(`${monthKey}-01`), "MMM yyyy", {
    locale: dateLocale(locale),
  });
}

/** App-wide timezone for "today" and month boundaries on server and client. */
export const APP_TIME_ZONE =
  process.env.NEXT_PUBLIC_APP_TIMEZONE?.trim() || "Asia/Jakarta";

/** Format a Date as YYYY-MM-DD in the app timezone. */
function appDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

/** Current month key in the app timezone, e.g. "2026-09". */
export function bulanIni(): string {
  return hariIni().slice(0, 7);
}

/** Normalize a `yyyy-MM` URL param, returning null when invalid. */
export function bulanValid(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null;
  const parsed = parseISO(`${value}-01`);
  if (!isValid(parsed)) return null;
  return format(parsed, "yyyy-MM") === value ? value : null;
}

/** Normalize a `YYYY-MM-DD` URL param, returning null when invalid. */
export function tanggalValid(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = parseISO(value);
  if (!isValid(parsed)) return null;
  return format(parsed, "yyyy-MM-dd") === value ? value : null;
}

/** Date (YYYY-MM-DD) for the first day of a month key. */
export function awalBulan(monthKey: string): string {
  return format(startOfMonth(parseISO(`${monthKey}-01`)), "yyyy-MM-dd");
}

/** Last day of month as YYYY-MM-DD. */
export function akhirBulan(monthKey: string): string {
  return format(endOfMonth(parseISO(`${monthKey}-01`)), "yyyy-MM-dd");
}

/** Every day in a month as YYYY-MM-DD, oldest first. */
export function hariDalamBulan(monthKey: string): string[] {
  const start = startOfMonth(parseISO(`${monthKey}-01`));
  const end = endOfMonth(start);
  return eachDayOfInterval({ start, end }).map((day) =>
    format(day, "yyyy-MM-dd"),
  );
}

/** List of N month keys ending with `monthKey`, oldest first. e.g. ["2026-04", ..., "2026-09"] */
export function rentangBulan(monthKey: string, n: number): string[] {
  const months: string[] = [];
  let cursor = parseISO(`${monthKey}-01`);
  for (let i = 0; i < n; i++) {
    months.unshift(format(cursor, "yyyy-MM"));
    cursor = subMonths(cursor, 1);
  }
  return months;
}

/** Today as YYYY-MM-DD in the app timezone (not the server's local zone). */
export function hariIni(): string {
  return appDateKey(new Date());
}

/** Timestamp rendered in the app timezone, same shape as every other date. */
export function tanggalPendekWaktu(
  iso: string,
  locale: AppLocale = "id",
): string {
  return format(parseISO(appDateKey(new Date(iso))), "dd-MMM-yyyy", {
    locale: dateLocale(locale),
  });
}
