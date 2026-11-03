import type { TransactionWithCategory } from "@/lib/data";
import type { Currency, TransactionType } from "@/lib/types";
import {
  CURRENCY_BY_CODE,
  fromBase,
  roundForCurrency,
  type Rates,
} from "@/lib/currency";
import { tanggalValid } from "@/lib/format";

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

export interface ExportCurrencyOptions {
  currency: Currency;
  rates: Rates;
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  savings: "Tabungan",
  debt: "Hutang/Tagihan",
};

export function transactionTypeLabel(tx: {
  type: TransactionType;
  savings_flow?: string | null;
  debt_flow?: string | null;
}): string {
  if (tx.type === "savings") {
    return tx.savings_flow === "withdrawal" ? "Penarikan Tabungan" : "Setoran Tabungan";
  }
  if (tx.type === "debt") {
    return tx.debt_flow === "payment"
      ? "Pembayaran Hutang/Tagihan"
      : "Penerimaan Pinjaman";
  }
  return TRANSACTION_TYPE_LABELS[tx.type];
}

export type ExportRange = { from?: string; to?: string };

export type ExportRangeResult =
  | { ok: true; range: ExportRange }
  | { ok: false; error: string };

/** Parse and validate `from`/`to` query params shared by CSV and XLSX export. */
export function parseExportRange(
  searchParams: URLSearchParams,
): ExportRangeResult {
  const rawFrom = searchParams.get("from");
  const rawTo = searchParams.get("to");

  const from = tanggalValid(rawFrom);
  const to = tanggalValid(rawTo);

  if ((rawFrom && !from) || (rawTo && !to)) {
    return { ok: false, error: "Format tanggal tidak valid" };
  }

  if (from && to && from > to) {
    return {
      ok: false,
      error: "Tanggal awal tidak boleh melebihi tanggal akhir",
    };
  }

  return { ok: true, range: { from: from ?? undefined, to: to ?? undefined } };
}

/**
 * Escape a single CSV cell.
 * - Prefix values starting with `=`, `+`, `-`, or `@` to prevent formula injection.
 * - Quote cells containing quotes, commas, or line breaks.
 */
export function escapeCsvCell(value: string): string {
  let cell = value;

  if (/^[=+\-@]/.test(cell)) {
    cell = `'${cell}`;
  }

  if (/[",\r\n]/.test(cell)) {
    cell = `"${cell.replace(/"/g, '""')}"`;
  }

  return cell;
}

/** Build a UTF-8 (BOM-prefixed) CSV document for the given transactions. */
export function transactionsToCsv(
  rows: TransactionWithCategory[],
  { currency, rates }: ExportCurrencyOptions,
): string {
  const lines: string[] = [CSV_HEADERS.join(",")];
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
        transactionTypeLabel(tx),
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
