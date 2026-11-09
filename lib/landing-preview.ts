import { FALLBACK_RATES, formatMoney } from "@/lib/currency";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";

export type PreviewSectionId =
  | "dashboard"
  | "transactions"
  | "budgets"
  | "savings";

export interface PreviewSection {
  id: PreviewSectionId;
  label: string;
  caption: string;
  value: string;
  delta: string;
  bars: number[];
}

function money(amountIdr: number, locale: AppLocale): string {
  return formatMoney(amountIdr, {
    currency: "IDR",
    locale,
    rates: FALLBACK_RATES,
  });
}

export function buildPreviewSections(
  t: Dictionary,
  locale: AppLocale,
): PreviewSection[] {
  return [
    {
      id: "dashboard",
      label: t.navDashboard,
      caption: t.netBalance,
      value: money(4_280_000, locale),
      delta: "+12%",
      bars: [38, 52, 44, 68, 60, 84, 72, 64, 76, 58, 70, 82],
    },
    {
      id: "transactions",
      label: t.navTransactions,
      caption: t.totalIncome,
      value: money(1_750_000, locale),
      delta: "+4%",
      bars: [44, 60, 52, 48, 72, 66, 88, 70, 62, 78, 56, 68],
    },
    {
      id: "budgets",
      label: t.navBudgets,
      caption: t.totalExpense,
      value: money(2_100_000, locale),
      delta: "-3%",
      bars: [72, 64, 58, 66, 50, 46, 40, 54, 48, 42, 58, 52],
    },
    {
      id: "savings",
      label: t.navSavings,
      caption: t.savingsBalance,
      value: money(8_400_000, locale),
      delta: "+8%",
      bars: [30, 42, 50, 58, 70, 78, 90, 82, 74, 86, 68, 76],
    },
  ];
}
