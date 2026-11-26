"use server";

import { actionFailure } from "@/lib/actions/action-error";
import { requireUser, revalidateFinance } from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import {
  budgetAllocation,
  savingsAllocationExceeds,
  savingsRulePercentTotal,
} from "@/lib/analytics";
import { settleSavingsRule as settleRule } from "@/lib/auto-savings";
import {
  getMonthIncomeBase,
  listBudgetsForMonth,
  listSavingsRules,
  type SavingsRuleWithAccount,
} from "@/lib/data";
import { isFeatureEnabled, type FeatureSnapshot } from "@/lib/features";
import { bulanIni, bulanValid } from "@/lib/format";
import type { createClient } from "@/lib/supabase/server";
import {
  savingsRuleSchema,
  type ActionResult,
  type SavingsRuleFormValues,
} from "@/lib/validation";

type Supabase = Awaited<ReturnType<typeof createClient>>;

type GateResult =
  | { ok: true; profile: FeatureSnapshot }
  | { ok: false; error: string };

export type SettleSavingsRuleActionResult =
  | { ok: true; amount: number }
  | { ok: false; error: string };

async function requireAutoSavings(
  supabase: Supabase,
  userId: string,
): Promise<GateResult> {
  const { data } = await supabase
    .from("profiles")
    .select("features")
    .eq("id", userId)
    .maybeSingle();

  if (!isFeatureEnabled(data as FeatureSnapshot, "auto_savings")) {
    return { ok: false, error: "Fitur belum aktif" };
  }

  return { ok: true, profile: data as FeatureSnapshot };
}

function percentInputs(rules: SavingsRuleWithAccount[]) {
  return rules.map((rule) => ({
    id: rule.id,
    percent: rule.percent,
    is_active: rule.is_active,
    account_archived: rule.account.is_archived,
  }));
}

const OVER_ALLOCATED =
  "Total anggaran dan tabungan tidak boleh lebih dari 100%";

export async function createSavingsRule(
  values: SavingsRuleFormValues,
  month: string,
): Promise<ActionResult> {
  const parsed = savingsRuleSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data aturan tabungan tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const gate = await requireAutoSavings(supabase, user.id);
  if (!gate.ok) return gate;

  const { data: account, error: accountError } = await supabase
    .from("savings_accounts")
    .select("id, is_archived")
    .eq("id", parsed.data.accountId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (accountError) {
    return { ok: false, error: "Gagal memuat rekening" };
  }
  if (!account) {
    return { ok: false, error: "Rekening tabungan tidak ditemukan" };
  }
  if ((account as { is_archived: boolean }).is_archived) {
    return { ok: false, error: "Rekening tabungan diarsipkan" };
  }

  const rules = await listSavingsRules(supabase);
  if (rules.some((rule) => rule.account_id === parsed.data.accountId)) {
    return { ok: false, error: "Rekening sudah memiliki aturan tabungan" };
  }
  const totalPercent =
    savingsRulePercentTotal(percentInputs(rules)) + parsed.data.percent;
  if (totalPercent > 100.01) {
    return { ok: false, error: OVER_ALLOCATED };
  }

  const targetMonth = bulanValid(month) ?? bulanIni();
  const [income, budgets] = await Promise.all([
    getMonthIncomeBase(supabase, targetMonth),
    listBudgetsForMonth(supabase, targetMonth),
  ]);
  const expenseAllocation = budgetAllocation(budgets, income.base).allocated;
  if (
    income.base > 0 &&
    savingsAllocationExceeds(expenseAllocation, totalPercent, income.base)
  ) {
    return { ok: false, error: OVER_ALLOCATED };
  }

  const { data, error } = await supabase
    .from("savings_rules")
    .insert({
      user_id: user.id,
      account_id: parsed.data.accountId,
      percent: parsed.data.percent,
      auto_deposit: parsed.data.autoDeposit,
    })
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Rekening sudah memiliki aturan tabungan" };
    }
    return actionFailure(
      "createSavingsRule",
      error,
      "Gagal menyimpan aturan tabungan",
    );
  }
  if (!data) {
    return { ok: false, error: "Gagal menyimpan aturan tabungan" };
  }

  // The page render settles the new rule. Keeping the write out of the
  // action makes rule edits finish without waiting for the settlement reads.
  revalidateFinance("savings", "budgets");
  return { ok: true };
}

export async function updateSavingsRule(
  id: string,
  values: SavingsRuleFormValues,
  month: string,
): Promise<ActionResult> {
  const parsed = savingsRuleSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data aturan tabungan tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const gate = await requireAutoSavings(supabase, user.id);
  if (!gate.ok) return gate;

  const rules = await listSavingsRules(supabase);
  const rule = rules.find((item) => item.id === id);
  if (!rule) {
    return { ok: false, error: "Aturan tabungan tidak ditemukan" };
  }

  if (rule.is_active) {
    const totalPercent =
      savingsRulePercentTotal(percentInputs(rules), id) +
      parsed.data.percent;
    if (totalPercent > 100.01) {
      return { ok: false, error: OVER_ALLOCATED };
    }

    const targetMonth = bulanValid(month) ?? bulanIni();
    const [income, budgets] = await Promise.all([
      getMonthIncomeBase(supabase, targetMonth),
      listBudgetsForMonth(supabase, targetMonth),
    ]);
    const expenseAllocation = budgetAllocation(budgets, income.base).allocated;
    if (
      income.base > 0 &&
      savingsAllocationExceeds(
        expenseAllocation,
        totalPercent,
        income.base,
      )
    ) {
      return { ok: false, error: OVER_ALLOCATED };
    }
  }

  const { data, error } = await supabase
    .from("savings_rules")
    .update({
      percent: parsed.data.percent,
      auto_deposit: parsed.data.autoDeposit,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "updateSavingsRule",
      error,
      "Gagal menyimpan aturan tabungan",
    );
  }
  if (!data) return { ok: false, error: "Aturan tabungan tidak ditemukan" };

  revalidateFinance("savings", "budgets");
  return { ok: true };
}

export async function deleteSavingsRule(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const gate = await requireAutoSavings(supabase, user.id);
  if (!gate.ok) return gate;

  const { data, error } = await supabase
    .from("savings_rules")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "deleteSavingsRule",
      error,
      "Gagal menghapus aturan tabungan",
    );
  }
  if (!data) return { ok: false, error: "Aturan tabungan tidak ditemukan" };

  revalidateFinance("savings", "budgets");
  return { ok: true };
}

export async function setSavingsRuleActive(
  id: string,
  active: boolean,
  month: string,
): Promise<ActionResult> {
  if (typeof active !== "boolean") {
    return { ok: false, error: "Status aturan tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const gate = await requireAutoSavings(supabase, user.id);
  if (!gate.ok) return gate;

  const rules = await listSavingsRules(supabase);
  const rule = rules.find((item) => item.id === id);
  if (!rule) {
    return { ok: false, error: "Aturan tabungan tidak ditemukan" };
  }

  if (active && !rule.is_active) {
    if (rule.account.is_archived) {
      return { ok: false, error: "Rekening tabungan diarsipkan" };
    }
    const totalPercent =
      savingsRulePercentTotal(percentInputs(rules), id) +
      Number(rule.percent);
    if (totalPercent > 100.01) {
      return { ok: false, error: OVER_ALLOCATED };
    }

    const targetMonth = bulanValid(month) ?? bulanIni();
    const [income, budgets] = await Promise.all([
      getMonthIncomeBase(supabase, targetMonth),
      listBudgetsForMonth(supabase, targetMonth),
    ]);
    const expenseAllocation = budgetAllocation(budgets, income.base).allocated;
    if (
      income.base > 0 &&
      savingsAllocationExceeds(
        expenseAllocation,
        totalPercent,
        income.base,
      )
    ) {
      return { ok: false, error: OVER_ALLOCATED };
    }
  }

  const { data, error } = await supabase
    .from("savings_rules")
    .update({ is_active: active })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure(
      "setSavingsRuleActive",
      error,
      "Gagal memperbarui aturan tabungan",
    );
  }
  if (!data) return { ok: false, error: "Aturan tabungan tidak ditemukan" };

  revalidateFinance("savings", "budgets");
  return { ok: true };
}

export async function settleSavingsRuleAction(
  id: string,
): Promise<SettleSavingsRuleActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "savings-settle", 30, 3600);
  if (!rateLimit.ok) return rateLimit;

  const gate = await requireAutoSavings(supabase, user.id);
  if (!gate.ok) return gate;

  const result = await settleRule(supabase, id, gate.profile);
  if (!result.ok) return result;

  revalidateFinance("savings", "transactions");
  return result;
}
