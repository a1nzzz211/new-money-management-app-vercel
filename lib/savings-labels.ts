import type { SavingsAccountType } from "@/lib/types";

export const SAVINGS_ACCOUNT_TYPE_LABELS: Record<SavingsAccountType, string> = {
  bank: "Bank",
  deposito: "Deposito",
  investment: "Investasi",
  cash: "Tunai",
  other: "Lainnya",
};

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
