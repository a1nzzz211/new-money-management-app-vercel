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

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRightIcon },
  { href: "/pemasukan", label: "Pemasukan", icon: BanknoteIcon },
  { href: "/anggaran", label: "Anggaran", icon: TargetIcon },
  { href: "/hutang", label: "Hutang/Tagihan", icon: HandCoinsIcon },
  { href: "/tabungan", label: "Tabungan", icon: PiggyBankIcon },
  { href: "/goals", label: "Target", icon: TargetIcon },
  { href: "/analisis", label: "Laporan", icon: BarChart3Icon },
  { href: "/histori", label: "Histori", icon: HistoryIcon },
  { href: "/kategori", label: "Kategori", icon: TagsIcon },
];
