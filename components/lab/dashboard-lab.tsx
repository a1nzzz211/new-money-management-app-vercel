"use client";

import Link from "next/link";
import { useState } from "react";
import { useTheme } from "next-themes";
import { m } from "motion/react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  BanknoteIcon,
  CalendarClockIcon,
  CarIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CoffeeIcon,
  DownloadIcon,
  MoonIcon,
  PiggyBankIcon,
  PlusIcon,
  ShoppingBagIcon,
  SunIcon,
  TargetIcon,
  TrendingUpIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { LabChart, type MonthPoint } from "@/components/lab/lab-chart";
import { ProgressRing } from "@/components/lab/lab-ring";
import { MotionProvider } from "@/components/motion/motion-provider";
import { EASE_OUT } from "@/components/motion/motion-tokens";
import { SlidingPill } from "@/components/motion/sliding-pill";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NAV_ITEMS } from "@/components/nav";
import {
  FALLBACK_RATES,
  formatMoney,
  formatMoneyShort,
} from "@/lib/currency";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

const money = (value: number) =>
  formatMoney(value, {
    currency: "IDR",
    locale: "id",
    rates: FALLBACK_RATES,
  });

const short = (value: number) =>
  formatMoneyShort(value, {
    currency: "IDR",
    locale: "id",
    rates: FALLBACK_RATES,
  });

const MONTHS: MonthPoint[] = [
  { label: "Jun", income: 15_200_000, expense: 8_400_000 },
  { label: "Jul", income: 16_800_000, expense: 9_100_000 },
  { label: "Agu", income: 15_900_000, expense: 7_600_000 },
  { label: "Sep", income: 17_400_000, expense: 8_800_000 },
  { label: "Okt", income: 18_100_000, expense: 7_900_000 },
  { label: "Nov", income: 18_500_000, expense: 7_420_000 },
];

const RANGES = [
  { id: "1m", label: "1 bln" },
  { id: "3m", label: "3 bln" },
  { id: "6m", label: "6 bln" },
] as const;

type RangeId = (typeof RANGES)[number]["id"];

const METRICS: Array<{
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
  trend: string;
  trendTone: string;
  note: string;
}> = [
  {
    label: "Pemasukan",
    value: money(18_500_000),
    icon: ArrowDownLeftIcon,
    tone: "bg-positive/10 text-positive",
    trend: "+2,1%",
    trendTone: "text-positive",
    note: "vs bulan lalu",
  },
  {
    label: "Pengeluaran",
    value: money(7_420_000),
    icon: ArrowUpRightIcon,
    tone: "bg-negative/10 text-negative",
    trend: "-4,2%",
    trendTone: "text-positive",
    note: "vs bulan lalu",
  },
  {
    label: "Tabungan",
    value: money(6_000_000),
    icon: PiggyBankIcon,
    tone: "bg-info/10 text-info",
    trend: "47%",
    trendTone: "text-info",
    note: "rasio tabungan",
  },
  {
    label: "Sisa anggaran",
    value: money(3_180_000),
    icon: TargetIcon,
    tone: "bg-warning/10 text-warning",
    trend: "72%",
    trendTone: "text-warning",
    note: "terpakai",
  },
];

const CATEGORIES = [
  { name: "Makanan & Minuman", amount: 2_400_000, pct: 32, color: "var(--negative)" },
  { name: "Belanja", amount: 1_800_000, pct: 24, color: "var(--warning)" },
  { name: "Tagihan", amount: 1_200_000, pct: 16, color: "var(--brand)" },
  { name: "Transportasi", amount: 1_100_000, pct: 15, color: "var(--positive)" },
  { name: "Hiburan", amount: 650_000, pct: 9, color: "var(--info)" },
  { name: "Lainnya", amount: 270_000, pct: 4, color: "var(--muted-foreground)" },
];

const BUDGETS: Array<{
  name: string;
  spent: number;
  limit: number;
  status: "safe" | "warn" | "over";
  color: string;
}> = [
  { name: "Makanan & Minuman", spent: 2_400_000, limit: 3_000_000, status: "safe", color: "var(--negative)" },
  { name: "Belanja", spent: 1_800_000, limit: 2_000_000, status: "warn", color: "var(--warning)" },
  { name: "Transportasi", spent: 1_100_000, limit: 1_500_000, status: "safe", color: "var(--positive)" },
  { name: "Hiburan", spent: 650_000, limit: 1_000_000, status: "safe", color: "var(--info)" },
];

const GOALS = [
  { name: "Dana Darurat", collected: 12_000_000, target: 50_000_000, progress: 0.24, color: "var(--brand)" },
  { name: "Liburan Jepang", collected: 8_000_000, target: 25_000_000, progress: 0.32, color: "var(--info)" },
  { name: "Motor", collected: 4_000_000, target: 20_000_000, progress: 0.2, color: "var(--warning)" },
];

const TRANSACTIONS: Array<{
  id: string;
  name: string;
  category: string;
  date: string;
  amount: number;
  type: "income" | "expense" | "savings";
  icon: LucideIcon;
  tone: string;
}> = [
  {
    id: "salary",
    name: "Gaji November",
    category: "Gaji",
    date: "16 Nov",
    amount: 18_500_000,
    type: "income",
    icon: BanknoteIcon,
    tone: "bg-positive/10 text-positive",
  },
  {
    id: "groceries",
    name: "Belanja bulanan",
    category: "Belanja",
    date: "15 Nov",
    amount: -850_000,
    type: "expense",
    icon: ShoppingBagIcon,
    tone: "bg-warning/10 text-warning",
  },
  {
    id: "coffee",
    name: "Kopi Kenangan",
    category: "Makanan",
    date: "15 Nov",
    amount: -45_000,
    type: "expense",
    icon: CoffeeIcon,
    tone: "bg-negative/10 text-negative",
  },
  {
    id: "fuel",
    name: "Bensin",
    category: "Transportasi",
    date: "14 Nov",
    amount: -150_000,
    type: "expense",
    icon: CarIcon,
    tone: "bg-positive/10 text-positive",
  },
  {
    id: "netflix",
    name: "Netflix",
    category: "Hiburan",
    date: "13 Nov",
    amount: -186_000,
    type: "expense",
    icon: ClapperboardIcon,
    tone: "bg-info/10 text-info",
  },
  {
    id: "transfer",
    name: "Transfer tabungan",
    category: "Tabungan",
    date: "12 Nov",
    amount: -2_000_000,
    type: "savings",
    icon: PiggyBankIcon,
    tone: "bg-info/10 text-info",
  },
];

const SPARK = [6.8, 7.7, 8.3, 8.6, 10.2, 11.1];
const SPARK_W = 120;
const SPARK_H = 40;
const sparkMax = Math.max(...SPARK);
const sparkMin = Math.min(...SPARK);
const sparkPoints = SPARK.map((value, index) => {
  const x = (index / (SPARK.length - 1)) * SPARK_W;
  const y = SPARK_H - ((value - sparkMin) / (sparkMax - sparkMin)) * SPARK_H;
  return [x, y] as const;
});
const sparkLine = sparkPoints
  .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`)
  .join(" ");
const sparkArea = `${sparkLine} L${SPARK_W},${SPARK_H} L0,${SPARK_H} Z`;

function LabCorners() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
      <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
      <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
      <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
    </span>
  );
}

export function DashboardLab() {
  const t = getDictionary("id");
  const { resolvedTheme, setTheme } = useTheme();
  const [activeNav, setActiveNav] = useState("/dashboard");
  const [range, setRange] = useState<RangeId>("6m");

  const rangeData =
    range === "1m"
      ? MONTHS.slice(-1)
      : range === "3m"
        ? MONTHS.slice(-3)
        : MONTHS;
  const totalIncome = rangeData.reduce((sum, point) => sum + point.income, 0);
  const totalExpense = rangeData.reduce((sum, point) => sum + point.expense, 0);
  const rangeLabel =
    RANGES.find((item) => item.id === range)?.label ?? "6 bln";
  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");

  return (
    <MotionProvider>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex">
          <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-card px-4 py-5 lg:flex">
            <div className="flex items-center gap-2.5 px-2">
              <BrandLogo className="size-8" />
              <div>
                <p className="text-sm font-semibold leading-none">
                  Ainzz&apos;s Planner
                </p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                  Design lab
                </p>
              </div>
            </div>

            <nav className="mt-8 flex flex-1 flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.href;
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => setActiveNav(item.href)}
                    className={cn(
                      "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-brand"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <SlidingPill
                        layoutId="lab-nav-pill"
                        className="bg-brand-soft dark:bg-brand/15"
                      />
                    ) : null}
                    <Icon className="relative z-10 size-4" />
                    <span className="relative z-10">{t[item.labelKey]}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-auto space-y-3 border-t pt-4">
              <p className="px-2 text-[10px] leading-relaxed text-muted-foreground">
                Prototype with dummy data. The real dashboard stays unchanged.
              </p>
              <Link
                href="/dashboard"
                className="flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-muted"
              >
                <span>Kembali ke aplikasi</span>
                <ChevronRightIcon className="size-3.5" />
              </Link>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 hidden h-14 items-center justify-between border-b bg-card/80 px-6 backdrop-blur lg:flex">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono uppercase tracking-wider">
                  Workspace
                </span>
                <ChevronRightIcon className="size-3" />
                <span className="font-medium text-foreground">
                  Dashboard lab
                </span>
                <span className="rounded-full border bg-brand-soft px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-brand">
                  Preview
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleTheme}
                  aria-label="Ganti tema"
                >
                  <SunIcon className="hidden size-4 dark:block" />
                  <MoonIcon className="size-4 dark:hidden" />
                </Button>
                <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-brand-foreground">
                  R
                </span>
              </div>
            </header>

            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/90 px-4 backdrop-blur lg:hidden">
              <div className="flex items-center gap-2">
                <BrandLogo className="size-7" />
                <span className="text-sm font-semibold">Design lab</span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleTheme}
                  aria-label="Ganti tema"
                >
                  <SunIcon className="hidden size-4 dark:block" />
                  <MoonIcon className="size-4 dark:hidden" />
                </Button>
                <span className="flex size-7 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-foreground">
                  R
                </span>
              </div>
            </header>

            <nav className="sticky top-14 z-20 flex gap-1 overflow-x-auto border-b bg-card px-4 py-2 lg:hidden">
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.href;
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => setActiveNav(item.href)}
                    className={cn(
                      "relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "text-brand"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <SlidingPill
                        layoutId="lab-nav-mobile"
                        className="bg-brand-soft dark:bg-brand/15"
                      />
                    ) : null}
                    <Icon className="relative z-10 size-3.5" />
                    <span className="relative z-10">{t[item.labelKey]}</span>
                  </button>
                );
              })}
            </nav>

            <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
              <m.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
                    Overview · November 2026
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                    Dashboard
                  </h1>
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                    Ringkasan arus kas, anggaran, dan target Anda bulan ini.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm">
                    <DownloadIcon className="size-3.5" />
                    Ekspor
                  </Button>
                  <Button type="button" size="sm">
                    <PlusIcon className="size-3.5" />
                    Catat transaksi
                  </Button>
                </div>
              </m.div>

              <div className="mt-6 grid gap-4 lg:grid-cols-3">
                <m.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.05 }}
                  className="lg:col-span-2"
                >
                  <div className="relative h-full overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground sm:p-6 dark:bg-brand-soft dark:text-foreground">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
                    />
                    <LabCorners />
                    <div className="relative flex h-full flex-col">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60 dark:text-muted-foreground">
                            Saldo bersih
                          </p>
                          <div className="mt-2 h-0.5 w-8 rounded-full bg-brand-bright dark:bg-brand" />
                        </div>
                        <div className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/10 dark:bg-brand/15 dark:text-brand">
                          <WalletIcon className="size-4" />
                        </div>
                      </div>

                      <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                        {money(42_850_000)}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-primary-foreground/70 dark:text-muted-foreground">
                        <span className="inline-flex items-center gap-1 rounded-full bg-positive/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-positive">
                          <TrendingUpIcon className="size-3" />
                          +12,4%
                        </span>
                        <span>dibanding bulan lalu</span>
                      </div>

                      <div className="mt-6 flex items-end justify-between gap-4">
                        <div className="flex gap-5 text-xs">
                          <div>
                            <p className="text-primary-foreground/60 dark:text-muted-foreground">
                              Rekening
                            </p>
                            <p className="mt-0.5 font-semibold">4 aktif</p>
                          </div>
                          <div>
                            <p className="text-primary-foreground/60 dark:text-muted-foreground">
                              Target
                            </p>
                            <p className="mt-0.5 font-semibold">3 aktif</p>
                          </div>
                        </div>
                        <svg
                          viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
                          className="h-12 w-32 overflow-visible"
                          aria-hidden
                        >
                          <m.path
                            d={sparkArea}
                            fill="var(--brand-bright)"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.14 }}
                            transition={{ duration: 0.8 }}
                          />
                          <m.path
                            d={sparkLine}
                            fill="none"
                            stroke="var(--brand-bright)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.9, ease: EASE_OUT }}
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </m.div>

                <m.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.1 }}
                >
                  <Card className="flex h-full flex-col">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <div>
                        <CardTitle className="text-sm font-semibold">
                          Arus kas
                        </CardTitle>
                        <CardDescription className="text-xs">
                          November 2026
                        </CardDescription>
                      </div>
                      <BarChart3Icon className="size-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-5">
                      <div className="flex items-center gap-4">
                        <ProgressRing
                          value={0.47}
                          size={92}
                          stroke={8}
                          color="var(--info)"
                          centerClassName="text-sm"
                        />
                        <div className="flex-1 space-y-3 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="size-2 rounded-full bg-positive" />
                            <span className="text-muted-foreground">
                              Pemasukan
                            </span>
                            <span className="ml-auto font-mono font-semibold text-positive">
                              {short(18_500_000)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="size-2 rounded-full bg-negative" />
                            <span className="text-muted-foreground">
                              Pengeluaran
                            </span>
                            <span className="ml-auto font-mono font-semibold text-negative">
                              {short(7_420_000)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="size-2 rounded-full bg-info" />
                            <span className="text-muted-foreground">
                              Tabungan
                            </span>
                            <span className="ml-auto font-mono font-semibold text-info">
                              {short(6_000_000)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border bg-muted/20 p-3">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>Sisa anggaran</span>
                          <span className="font-mono text-foreground">
                            {money(3_180_000)}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 rounded-full bg-muted">
                          <div className="h-full w-[72%] rounded-full bg-brand" />
                        </div>
                        <p className="mt-2 text-[10px] text-muted-foreground">
                          72% dari total anggaran terpakai
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </m.div>
              </div>

              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.15 }}
                className="mt-4 grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border bg-card shadow-xs lg:grid-cols-4 lg:divide-y-0"
              >
                {METRICS.map((metric) => {
                  const Icon = metric.icon;
                  return (
                    <div key={metric.label} className="flex flex-col gap-3 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                          {metric.label}
                        </span>
                        <div
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md",
                            metric.tone,
                          )}
                        >
                          <Icon className="size-3.5" />
                        </div>
                      </div>
                      <div>
                        <p className="text-lg font-semibold tabular-nums">
                          {metric.value}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span
                            className={cn(
                              "font-mono font-medium",
                              metric.trendTone,
                            )}
                          >
                            {metric.trend}
                          </span>
                          <span>{metric.note}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </m.div>

              <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
                <div className="flex flex-col gap-4">
                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.2,
                    }}
                  >
                    <Card>
                      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            Arus kas
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Pemasukan vs pengeluaran
                          </CardDescription>
                        </div>
                        <div className="flex self-start rounded-lg bg-muted p-0.5">
                          {RANGES.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={range === item.id}
                              onClick={() => setRange(item.id)}
                              className={cn(
                                "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                                range === item.id
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {range === item.id ? (
                                <SlidingPill
                                  layoutId="lab-range-pill"
                                  className="bg-card shadow-xs"
                                />
                              ) : null}
                              <span className="relative z-10">
                                {item.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <LabChart
                          key={range}
                          data={rangeData}
                          formatValue={money}
                          formatShort={short}
                        />
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground">
                          <span>
                            Total {rangeLabel} ·{" "}
                            <span className="font-mono text-positive">
                              {short(totalIncome)}
                            </span>{" "}
                            masuk
                          </span>
                          <span>
                            <span className="font-mono text-negative">
                              {short(totalExpense)}
                            </span>{" "}
                            keluar
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </m.div>

                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.25,
                    }}
                  >
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            Kategori pengeluaran
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Komposisi November
                          </CardDescription>
                        </div>
                        <button
                          type="button"
                          className="text-xs font-medium text-brand hover:underline"
                        >
                          Lihat laporan
                        </button>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {CATEGORIES.map((category) => (
                          <div key={category.name}>
                            <div className="flex items-center justify-between text-xs">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="size-1.5 rounded-full"
                                  style={{ backgroundColor: category.color }}
                                />
                                {category.name}
                              </span>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {money(category.amount)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${category.pct}%`,
                                  backgroundColor: category.color,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </m.div>

                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.3,
                    }}
                  >
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            Aktivitas terbaru
                          </CardTitle>
                          <CardDescription className="text-xs">
                            5 transaksi terakhir
                          </CardDescription>
                        </div>
                        <button
                          type="button"
                          className="text-xs font-medium text-brand hover:underline"
                        >
                          Lihat semua
                        </button>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="divide-y divide-border">
                          {TRANSACTIONS.map((transaction) => {
                            const Icon = transaction.icon;
                            return (
                              <div
                                key={transaction.id}
                                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                              >
                                <div
                                  className={cn(
                                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                                    transaction.tone,
                                  )}
                                >
                                  <Icon className="size-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium">
                                    {transaction.name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    {transaction.category} ·{" "}
                                    {transaction.date}
                                  </p>
                                </div>
                                <span
                                  className={cn(
                                    "font-mono text-sm font-semibold tabular-nums",
                                    transaction.type === "savings"
                                      ? "text-info"
                                      : transaction.amount > 0
                                        ? "text-positive"
                                        : "text-negative",
                                  )}
                                >
                                  {transaction.amount > 0 ? "+" : ""}
                                  {money(transaction.amount)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </m.div>
                </div>

                <div className="flex flex-col gap-4">
                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.22,
                    }}
                  >
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            Anggaran
                          </CardTitle>
                          <CardDescription className="text-xs">
                            November 2026
                          </CardDescription>
                        </div>
                        <button
                          type="button"
                          className="text-xs font-medium text-brand hover:underline"
                        >
                          Kelola
                        </button>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {BUDGETS.map((budget) => {
                          const pct = Math.min(
                            100,
                            Math.round((budget.spent / budget.limit) * 100),
                          );
                          return (
                            <div key={budget.name}>
                              <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5">
                                  <span
                                    className="size-1.5 rounded-full"
                                    style={{ backgroundColor: budget.color }}
                                  />
                                  {budget.name}
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  {short(budget.spent)} / {short(budget.limit)}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                                <div
                                  className={cn(
                                    "h-full rounded-full",
                                    budget.status === "over"
                                      ? "bg-negative"
                                      : budget.status === "warn"
                                        ? "bg-warning"
                                        : "bg-positive",
                                  )}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                                <span>{pct}% terpakai</span>
                                <span
                                  className={cn(
                                    budget.status === "over"
                                      ? "text-negative"
                                      : budget.status === "warn"
                                        ? "text-warning"
                                        : "text-positive",
                                  )}
                                >
                                  {budget.status === "over"
                                    ? "Lewat"
                                    : budget.status === "warn"
                                      ? "Hampir"
                                      : "Aman"}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        <div className="flex items-center justify-between border-t pt-3 text-[11px]">
                          <span className="text-muted-foreground">
                            Sisa anggaran
                          </span>
                          <span className="font-mono font-semibold">
                            {money(3_180_000)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </m.div>

                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.27,
                    }}
                  >
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            Target
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Progres tabungan
                          </CardDescription>
                        </div>
                        <button
                          type="button"
                          className="text-xs font-medium text-brand hover:underline"
                        >
                          Kelola
                        </button>
                      </CardHeader>
                      <CardContent className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                        {GOALS.map((goal) => (
                          <div
                            key={goal.name}
                            className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3"
                          >
                            <ProgressRing
                              value={goal.progress}
                              size={52}
                              stroke={5}
                              color={goal.color}
                              centerClassName="text-[9px]"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium">
                                {goal.name}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {short(goal.collected)} / {short(goal.target)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </m.div>

                  <m.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      ease: EASE_OUT,
                      delay: 0.32,
                    }}
                  >
                    <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-warning/10 text-warning">
                          <CalendarClockIcon className="size-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-warning">
                            Tagihan berikutnya
                          </p>
                          <p className="mt-1 text-sm font-semibold">Internet</p>
                          <p className="text-[11px] text-muted-foreground">
                            Jatuh tempo 18 Nov · 3 hari lagi
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold text-warning">
                          {money(350_000)}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3 w-full"
                      >
                        Bayar tagihan
                      </Button>
                    </div>
                  </m.div>
                </div>
              </div>

              <p className="mt-6 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                Design lab · dummy data · not connected to your account
              </p>
            </main>
          </div>
        </div>
      </div>
    </MotionProvider>
  );
}
