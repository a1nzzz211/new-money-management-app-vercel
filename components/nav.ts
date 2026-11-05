import {
  LayoutDashboardIcon,
  ArrowLeftRightIcon,
  TargetIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  BanknoteIcon,
  BarChart3Icon,
  HistoryIcon,
  TagsIcon,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export interface NavItem {
  href: string;
  labelKey: keyof Dictionary;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelKey: "navDashboard", icon: LayoutDashboardIcon },
  { href: "/transaksi", labelKey: "navTransactions", icon: ArrowLeftRightIcon },
  { href: "/pemasukan", labelKey: "navIncome", icon: BanknoteIcon },
  { href: "/anggaran", labelKey: "navBudgets", icon: TargetIcon },
  { href: "/hutang", labelKey: "navDebts", icon: HandCoinsIcon },
  { href: "/tabungan", labelKey: "navSavings", icon: PiggyBankIcon },
  { href: "/goals", labelKey: "navGoals", icon: TargetIcon },
  { href: "/analisis", labelKey: "navReports", icon: BarChart3Icon },
  { href: "/histori", labelKey: "navHistory", icon: HistoryIcon },
  { href: "/kategori", labelKey: "navCategories", icon: TagsIcon },
];
