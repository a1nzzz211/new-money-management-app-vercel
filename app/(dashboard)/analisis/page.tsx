import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  listBudgetsBetween,
  listMonthlyIncomes,
  listTransactionsSince,
} from "@/lib/data";
import {
  ANALYTICS_RANGES,
  buildAnalyticsSnapshot,
  parseAnalyticsRange,
  type AnalyticsRange,
  type AnalyticsSnapshot,
} from "@/lib/analytics";
import { akhirBulan, awalBulan, bulanIni, rentangBulan } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { AnalisisClient } from "@/components/analytics/analisis-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.reportsTitle,
    description: t.reportsDesc,
  };
}

interface AnalisisPageProps {
  searchParams: Promise<{ range?: string }>;
}

export default async function AnalisisPage({
  searchParams,
}: AnalisisPageProps) {
  const params = await searchParams;
  const initialRange = parseAnalyticsRange(params.range);
  const currentMonth = bulanIni();
  const { locale } = await getDashboardI18n();

  // Fetch the widest range once and derive every snapshot from it, so
  // switching ranges is a client-side operation with no extra round trip.
  const widestMonths = rentangBulan(
    currentMonth,
    Math.max(...ANALYTICS_RANGES),
  );
  const fromMonth = widestMonths[0];

  const supabase = await createClient();

  // Keep reports aligned with the recurring income that is already due.
  await ensureMonthlyIncomePosted(supabase, currentMonth);

  const [transactions, budgets, monthlyIncomes] = await Promise.all([
    listTransactionsSince(
      supabase,
      awalBulan(fromMonth),
      akhirBulan(currentMonth),
    ),
    listBudgetsBetween(supabase, fromMonth, currentMonth),
    listMonthlyIncomes(supabase, { activeOnly: true }),
  ]);

  const snapshots = Object.fromEntries(
    ANALYTICS_RANGES.map((range) => [
      range,
      buildAnalyticsSnapshot(
        transactions,
        budgets,
        currentMonth,
        range,
        monthlyIncomes,
        locale,
      ),
    ]),
  ) as Record<AnalyticsRange, AnalyticsSnapshot>;

  return (
    <AnalisisClient initialRange={initialRange} snapshots={snapshots} />
  );
}
