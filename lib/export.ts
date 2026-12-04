import type { TransactionWithCategory } from "@/lib/data";
import type { AppLocale, Currency, TransactionType } from "@/lib/types";
import {
  CURRENCY_BY_CODE,
  fromBase,
  roundForCurrency,
  type Rates,
} from "@/lib/currency";
import { escapeCsvCell } from "@/lib/csv";
import { tanggalValid } from "@/lib/format";
import { TRANSACTION_FILTER_TYPES } from "@/lib/validation";

export const CSV_HEADERS = [
  "Tanggal",
  "Jenis",
  "Kategori",
  "Mata Uang",
  "Nominal",
  "Kurs ke IDR",
  "Nominal (IDR)",
  "Catatan",
] as const;

const CSV_HEADERS_EN = [
  "Date",
  "Type",
  "Category",
  "Currency",
  "Amount",
  "Rate to IDR",
  "Amount (IDR)",
  "Notes",
] as const;

export interface ExportCurrencyOptions {
  currency: Currency;
  rates: Rates;
  locale?: AppLocale;
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  savings: "Tabungan",
  debt: "Hutang/Piutang",
};

const TRANSACTION_TYPE_LABELS_EN: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  savings: "Savings",
  debt: "Debts/Receivables",
};

export function transactionTypeLabel(
  tx: {
    type: TransactionType;
    savings_flow?: string | null;
    debt_flow?: string | null;
  },
  locale: AppLocale = "id",
): string {
  const en = locale === "en";
  if (tx.type === "savings") {
    if (tx.savings_flow === "withdrawal") {
      return en ? "Savings Withdrawal" : "Penarikan Tabungan";
    }
    return en ? "Savings Deposit" : "Setoran Tabungan";
  }
  if (tx.type === "debt") {
    if (tx.debt_flow === "payment") {
      return en ? "Debt/Receivable Payment" : "Pembayaran Hutang/Piutang";
    }
    return en ? "Loan Received" : "Penerimaan Pinjaman";
  }
  return en ? TRANSACTION_TYPE_LABELS_EN[tx.type] : TRANSACTION_TYPE_LABELS[tx.type];
}

export type ExportRange = { from?: string; to?: string };

/**
 * The ledger filters mirrored by the export routes. `type`, `categoryId`, and
 * `search` are optional so an unfiltered export keeps returning everything.
 */
export type ExportFilters = ExportRange & {
  type?: TransactionType;
  categoryId?: string;
  search?: string;
};

/**
 * Hard cap so a CSV/XLSX response stays well under Vercel's 4.5 MB function
 * response limit. Users with larger ranges must narrow the dates.
 */
export const EXPORT_ROW_LIMIT = 10_000;

export type ExportRangeResult =
  | { ok: true; filters: ExportFilters }
  | { ok: false; error: string };

/** Parse and validate the ledger filters shared by CSV and XLSX export. */
export function parseExportRange(
  searchParams: URLSearchParams,
  locale: AppLocale = "id",
): ExportRangeResult {
  const en = locale === "en";
  const rawFrom = searchParams.get("from");
  const rawTo = searchParams.get("to");

  const from = tanggalValid(rawFrom);
  const to = tanggalValid(rawTo);

  if ((rawFrom && !from) || (rawTo && !to)) {
    return {
      ok: false,
      error: en ? "Invalid date format" : "Format tanggal tidak valid",
    };
  }

  if (from && to && from > to) {
    return {
      ok: false,
      error: en
        ? "The start date cannot be after the end date"
        : "Tanggal awal tidak boleh melebihi tanggal akhir",
    };
  }

  // Mirror the ledger page: unknown types are ignored rather than rejected,
  // and the category id is passed through untouched (no UUID validation).
  const validTypes: TransactionType[] = [...TRANSACTION_FILTER_TYPES];
  const rawType = searchParams.get("type");
  const type = validTypes.includes(rawType as TransactionType)
    ? (rawType as TransactionType)
    : undefined;

  const categoryId = searchParams.get("categoryId") || undefined;
  const search = searchParams.get("search")?.trim() || undefined;

  return {
    ok: true,
    filters: {
      from: from ?? undefined,
      to: to ?? undefined,
      type,
      categoryId,
      search,
    },
  };
}

/** Build a UTF-8 (BOM-prefixed) CSV document for the given transactions. */
export function transactionsToCsv(
  rows: TransactionWithCategory[],
  { currency, rates, locale = "id" }: ExportCurrencyOptions,
): string {
  const headers = locale === "en" ? CSV_HEADERS_EN : CSV_HEADERS;
  const lines: string[] = [headers.join(",")];
  const idrPerUnit = currency === "IDR" ? 1 : rates.idrPerUnit[currency];
  const decimals = CURRENCY_BY_CODE[currency].decimals;

  for (const tx of rows) {
    const amountIdr = Number(tx.amount);
    const amount = roundForCurrency(
      fromBase(amountIdr, currency, rates),
      currency,
    );

    lines.push(
      [
        tx.occurred_on,
        transactionTypeLabel(tx, locale),
        tx.category?.name ?? "",
        currency,
        amount.toFixed(decimals),
        String(idrPerUnit),
        amountIdr.toFixed(2),
        tx.description ?? "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
