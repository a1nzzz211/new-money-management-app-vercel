import type { AppLocale, SavingsAccountType } from "@/lib/types";

export const SAVINGS_ACCOUNT_TYPE_LABELS: Record<SavingsAccountType, string> = {
  bank: "Bank",
  deposito: "Deposito",
  investment: "Investasi",
  cash: "Tunai",
  other: "Lainnya",
};

const SAVINGS_ACCOUNT_TYPE_LABELS_EN: Record<SavingsAccountType, string> = {
  bank: "Bank",
  deposito: "Time deposit",
  investment: "Investment",
  cash: "Cash",
  other: "Other",
};

export function savingsAccountTypeLabel(
  type: SavingsAccountType,
  locale: AppLocale = "id",
): string {
  return locale === "en"
    ? SAVINGS_ACCOUNT_TYPE_LABELS_EN[type]
    : SAVINGS_ACCOUNT_TYPE_LABELS[type];
}

export const SAVINGS_ACCOUNT_TYPE_DESCRIPTIONS: Record<
  SavingsAccountType,
  string
> = {
  bank: "Tabungan bank harian",
  deposito: "Deposito berjangka",
  investment: "Reksa dana, saham, emas, dll.",
  cash: "Uang tunai yang disisihkan",
  other: "Jenis tabungan lain",
};

export const SAVINGS_ACCOUNT_TYPE_ORDER: SavingsAccountType[] = [
  "bank",
  "deposito",
  "investment",
  "cash",
  "other",
];
