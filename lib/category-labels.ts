import type { AppLocale, CategoryKind } from "@/lib/types";

export const CATEGORY_KIND_ORDER: CategoryKind[] = [
  "expense",
  "income",
  "savings",
];

export const CATEGORY_KIND_LABELS: Record<CategoryKind, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  savings: "Tabungan",
};

const CATEGORY_KIND_LABELS_EN: Record<CategoryKind, string> = {
  expense: "Expense",
  income: "Income",
  savings: "Savings",
};

export function categoryKindLabel(
  kind: CategoryKind,
  locale: AppLocale = "id",
): string {
  return locale === "en"
    ? CATEGORY_KIND_LABELS_EN[kind]
    : CATEGORY_KIND_LABELS[kind];
}

/**
 * Default fallback category name per kind. When a custom category is deleted,
 * its transactions are reassigned to the category with this name.
 */
export const CATEGORY_FALLBACK_NAMES: Record<CategoryKind, string> = {
  expense: "Lain-lain",
  income: "Lainnya",
  savings: "Tabungan",
};

/**
 * English labels for system-seeded category names. User-created names pass
 * through unchanged. The stored names are the Indonesian seed values, so the
 * map is id to en; a new default must be added here when a migration seeds it.
 */
export const DEFAULT_CATEGORY_LABELS_EN: Record<string, string> = {
  "Makanan & Minuman": "Food & Drinks",
  Transportasi: "Transport",
  Belanja: "Shopping",
  "Tagihan & Utilitas": "Bills & Utilities",
  "Hutang/Piutang": "Debt & Receivables",
  Hiburan: "Entertainment",
  Kesehatan: "Health",
  "Lain-lain": "Other",
  Gaji: "Salary",
  Bonus: "Bonus",
  Investasi: "Investment",
  Lainnya: "Other",
  Tabungan: "Savings",
  "Dana Darurat": "Emergency Fund",
};

export function categoryDisplayName(
  name: string,
  locale: AppLocale = "id",
): string {
  if (locale !== "en") return name;
  return DEFAULT_CATEGORY_LABELS_EN[name] ?? name;
}
