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

export const CATEGORY_KIND_DESCRIPTIONS: Record<CategoryKind, string> = {
  expense: "Kategori untuk mencatat pengeluaran.",
  income: "Kategori untuk mencatat pemasukan.",
  savings: "Kategori untuk mencatat setoran tabungan.",
};

const CATEGORY_KIND_LABELS_EN: Record<CategoryKind, string> = {
  expense: "Expense",
  income: "Income",
  savings: "Savings",
};

const CATEGORY_KIND_DESCRIPTIONS_EN: Record<CategoryKind, string> = {
  expense: "Categories for recording expenses.",
  income: "Categories for recording income.",
  savings: "Categories for recording savings deposits.",
};

export function categoryKindLabel(
  kind: CategoryKind,
  locale: AppLocale = "id",
): string {
  return locale === "en"
    ? CATEGORY_KIND_LABELS_EN[kind]
    : CATEGORY_KIND_LABELS[kind];
}

export function categoryKindDescription(
  kind: CategoryKind,
  locale: AppLocale = "id",
): string {
  return locale === "en"
    ? CATEGORY_KIND_DESCRIPTIONS_EN[kind]
    : CATEGORY_KIND_DESCRIPTIONS[kind];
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
