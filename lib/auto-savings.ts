import {
  getReceivedIncome,
  getSavingsDepositsByCategory,
  getTransactionTotals,
  listMonthlyIncomes,
  listSavingsRules,
} from "@/lib/data";
import { actionFailure } from "@/lib/actions/action-error";
import { netCashFlow, savingsGap, savingsTarget } from "@/lib/analytics";
import { isFeatureEnabled, type FeatureSnapshot } from "@/lib/features";
import { bulanIni, hariIni } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getServerLocale } from "@/lib/i18n/server";
import { scheduleCoversMonth } from "@/lib/income-schedule";
import { checkSavingsDeposit } from "@/lib/savings-guard";
import type { createClient } from "@/lib/supabase/server";
import type { MonthlyIncome } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Scheduled income for the month from active schedules that cover it. Zero
 * means no schedule applies, so the recorded income becomes the base.
 */
function planBaseFor(schedules: MonthlyIncome[], month: string): number {
  return schedules
    .filter(
      (schedule) =>
        schedule.is_active &&
        schedule.kind === "income" &&
        scheduleCoversMonth(schedule, month),
    )
    .reduce((sum, schedule) => sum + Number(schedule.amount), 0);
}

/** Percent target capped by the plan so extra income cannot inflate it. */
function actionableTarget(
  percent: number,
  receivedIncome: number,
  planBase: number,
): number {
  const base =
    planBase > 0 ? Math.min(receivedIncome, planBase) : receivedIncome;
  return savingsTarget(percent, base);
}

export type SettleSavingsRuleResult =
  | { ok: true; amount: number }
  | { ok: false; error: string };

/**
 * Settle every active automatic rule for the current month. Returns the
 * total amount written. Never withdraws and never backfills another month.
 *
 * The reads run together and the guard uses the month totals already in
 * hand, so a slow Supabase round trip is paid once instead of once per rule.
 */
export async function settleAutoSavings(
  supabase: Supabase,
  month: string,
  profile: FeatureSnapshot,
): Promise<number> {
  if (!isFeatureEnabled(profile, "auto_savings")) return 0;
  if (month !== bulanIni()) return 0;

  const asOf = hariIni();
  const [allRules, income, monthTotals, fundedByCategory, schedules] =
    await Promise.all([
      listSavingsRules(supabase),
      getReceivedIncome(supabase, month, asOf),
      getTransactionTotals(supabase, { month }),
      getSavingsDepositsByCategory(supabase, month),
      listMonthlyIncomes(supabase, { activeOnly: true, kind: "income" }),
    ]);

  if (income <= 0) return 0;

  const rules = allRules.filter(
    (rule) =>
      rule.is_active && rule.auto_deposit && !rule.account.is_archived,
  );
  if (rules.length === 0) return 0;

  const planBase = planBaseFor(schedules, month);
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  let available = netCashFlow(monthTotals);
  let deposited = 0;

  for (const rule of rules) {
    const target = actionableTarget(rule.percent, income, planBase);
    const funded = fundedByCategory[rule.account.category_id] ?? 0;
    const gap = savingsGap(target, funded);
    if (gap < 1) continue;
    if (gap > available) break;

    const { data, error } = await supabase.rpc("settle_auto_savings", {
      p_rule_id: rule.id,
      p_month: `${month}-01`,
      p_occurred_on: asOf,
      p_max_amount: gap,
      p_description: `${t.savingsAutoDepositLabel}: ${rule.account.name}`,
      p_manual: false,
      p_plan_base: planBase > 0 ? planBase : null,
    });
    if (error) break;

    const amount = Number(data ?? 0);
    deposited += amount;
    available -= amount;
  }

  return deposited;
}

/**
 * Manual settle for one active rule in the current month. Allows an active
 * rule with automatic deposits off, but never a paused rule and never a
 * past or future month.
 */
export async function settleSavingsRule(
  supabase: Supabase,
  ruleId: string,
  profile: FeatureSnapshot,
): Promise<SettleSavingsRuleResult> {
  if (!isFeatureEnabled(profile, "auto_savings")) {
    return { ok: false, error: "Fitur belum aktif" };
  }

  const month = bulanIni();
  const asOf = hariIni();
  const [rules, income, fundedByCategory, schedules] = await Promise.all([
    listSavingsRules(supabase),
    getReceivedIncome(supabase, month, asOf),
    getSavingsDepositsByCategory(supabase, month),
    listMonthlyIncomes(supabase, { activeOnly: true, kind: "income" }),
  ]);

  const rule = rules.find((item) => item.id === ruleId);
  if (!rule) {
    return { ok: false, error: "Aturan tabungan tidak ditemukan" };
  }
  if (!rule.is_active) {
    return { ok: false, error: "Aturan tabungan sedang dijeda" };
  }
  if (rule.account.is_archived) {
    return { ok: false, error: "Rekening tabungan diarsipkan" };
  }

  const planBase = planBaseFor(schedules, month);
  const target = actionableTarget(rule.percent, income, planBase);
  const funded = fundedByCategory[rule.account.category_id] ?? 0;
  const gap = savingsGap(target, funded);
  if (gap < 1) return { ok: true, amount: 0 };

  const locale = await getServerLocale();
  const guard = await checkSavingsDeposit(
    supabase,
    asOf,
    gap,
    undefined,
    locale,
  );
  if (!guard.ok) return { ok: false, error: guard.error };

  const t = getDictionary(locale);
  const { data, error } = await supabase.rpc("settle_auto_savings", {
    p_rule_id: rule.id,
    p_month: `${month}-01`,
    p_occurred_on: asOf,
    p_max_amount: gap,
    p_description: `${t.savingsAutoDepositLabel}: ${rule.account.name}`,
    p_manual: true,
    p_plan_base: planBase > 0 ? planBase : null,
  });

  if (error) {
    return actionFailure(
      "settleSavingsRule",
      error,
      "Gagal menyimpan aturan tabungan",
    );
  }
  return { ok: true, amount: Number(data ?? 0) };
}
