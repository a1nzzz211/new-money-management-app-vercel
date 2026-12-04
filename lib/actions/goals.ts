"use server";

import { actionFailure } from "@/lib/actions/action-error";
import {
  isDuplicateRequestError,
  requireUser,
  revalidateFinance,
  verifySavingsAccount,
} from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { checkSavingsDeposit } from "@/lib/savings-guard";
import { getServerLocale } from "@/lib/i18n/server";
import { reconcileGoalStatus } from "@/lib/goal-status";
import type { createClient } from "@/lib/supabase/server";
import type { GoalStatus } from "@/lib/types";
import {
  GOAL_STATUSES,
  contributionSchema,
  goalSchema,
  type ActionResult,
  type ContributionFormValues,
  type GoalFormValues,
} from "@/lib/validation";

function normalizeId(value: string | undefined): string | null {
  return value?.trim() ? value : null;
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

/** Total already deposited into a goal. Every deposit path needs this before
 * deciding whether the goal may still receive money. */
async function loadGoalSavedTotal(
  supabase: SupabaseClient,
  userId: string,
  goalId: string,
): Promise<{ ok: true; savedTotal: number } | { ok: false; error: string }> {
  const { data, error } = await supabase
    .from("goal_contributions")
    .select("amount")
    .eq("user_id", userId)
    .eq("goal_id", goalId);

  if (error) {
    return { ok: false, error: "Gagal memuat setoran Target" };
  }

  const savedTotal = (
    (data as Array<{ amount: number }> | null) ?? []
  ).reduce((sum, row) => sum + Number(row.amount), 0);

  return { ok: true, savedTotal };
}

export async function createGoal(
  values: GoalFormValues,
): Promise<ActionResult> {
  const parsed = goalSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data Target tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const savingsAccountId = normalizeId(parsed.data.savingsAccountId);
  if (savingsAccountId) {
    const account = await verifySavingsAccount(supabase, user.id, savingsAccountId);
    if (!account.ok) return account;
  }

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    name: parsed.data.name,
    target_amount: parsed.data.targetAmount,
    deadline: parsed.data.deadline?.trim() ? parsed.data.deadline : null,
    savings_account_id: savingsAccountId,
    status: "active",
    request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (isDuplicateRequestError(error)) return { ok: true };
    return actionFailure("createGoal", error, "Gagal menyimpan Target");
  }

  revalidateFinance("goals");

  return { ok: true };
}

export async function updateGoal(
  id: string,
  values: GoalFormValues,
): Promise<ActionResult> {
  const parsed = goalSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data Target tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const savingsAccountId = normalizeId(parsed.data.savingsAccountId);
  if (savingsAccountId) {
    const account = await verifySavingsAccount(supabase, user.id, savingsAccountId);
    if (!account.ok) return account;
  }

  const { data: goal, error: goalError } = await supabase
    .from("savings_goals")
    .select("id, status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (goalError) {
    return { ok: false, error: "Gagal memuat Target" };
  }

  if (!goal) {
    return { ok: false, error: "Target tidak ditemukan" };
  }

  const saved = await loadGoalSavedTotal(supabase, user.id, id);
  if (!saved.ok) return saved;

  const status = reconcileGoalStatus(
    (goal as { status: GoalStatus }).status,
    parsed.data.targetAmount,
    saved.savedTotal,
  );

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      name: parsed.data.name,
      target_amount: parsed.data.targetAmount,
      deadline: parsed.data.deadline?.trim() ? parsed.data.deadline : null,
      savings_account_id: savingsAccountId,
      status,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure("updateGoal", error, "Gagal menyimpan Target");
  }

  if (!data) {
    return { ok: false, error: "Target tidak ditemukan" };
  }

  revalidateFinance("goals");

  return { ok: true };
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return actionFailure("deleteGoal", error, "Gagal menghapus Target");
  }

  if (!data) {
    return { ok: false, error: "Target tidak ditemukan" };
  }

  revalidateFinance("goals");

  return { ok: true };
}

export async function contributeToGoal(
  values: ContributionFormValues,
): Promise<ActionResult> {
  const parsed = contributionSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data setoran tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: goal, error: goalError } = await supabase
    .from("savings_goals")
    .select("id, status, target_amount, savings_account_id")
    .eq("id", parsed.data.goalId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (goalError) {
    return { ok: false, error: "Gagal memverifikasi Target" };
  }

  if (!goal) {
    return { ok: false, error: "Target tidak ditemukan" };
  }

  const goalRow = goal as {
    status: GoalStatus;
    target_amount: number;
    savings_account_id: string | null;
  };

  if (goalRow.status !== "active") {
    return {
      ok: false,
      error: "Setoran hanya dapat dilakukan pada Target yang masih aktif",
    };
  }

  // A retried request must be treated as success before the cash-flow guard,
  // because the first contribution has already reduced available cash.
  if (parsed.data.requestId) {
    const { data: existing } = await supabase
      .from("goal_contributions")
      .select("id")
      .eq("user_id", user.id)
      .eq("request_id", parsed.data.requestId)
      .maybeSingle();
    if (existing) return { ok: true };
  }

  const saved = await loadGoalSavedTotal(supabase, user.id, parsed.data.goalId);
  if (!saved.ok) return saved;

  if (saved.savedTotal >= Number(goalRow.target_amount)) {
    return {
      ok: false,
      error: "Target sudah mencapai nominal, setoran tidak dapat ditambahkan",
    };
  }

  const depositGuard = await checkSavingsDeposit(
    supabase,
    parsed.data.contributedOn,
    parsed.data.amount,
    undefined,
    await getServerLocale(),
  );
  if (!depositGuard.ok) return depositGuard;

  const { error } = await supabase.rpc("contribute_to_goal", {
    p_goal_id: parsed.data.goalId,
    p_amount: parsed.data.amount,
    p_contributed_on: parsed.data.contributedOn,
    p_account_id: normalizeId(parsed.data.savingsAccountId),
    p_request_id: parsed.data.requestId ?? null,
  });

  if (error) {
    if (error.code === "23505" && error.message.includes("request")) {
      return { ok: true };
    }
    return actionFailure(
      "contributeToGoal",
      error,
      "Gagal mencatat setoran",
    );
  }

  // If the target had no funding account yet, remember the one used so future
  // contributions (and the /transaksi Target tab) keep the same category.
  const accountId = normalizeId(parsed.data.savingsAccountId);
  if (!goalRow.savings_account_id && accountId) {
    await supabase
      .from("savings_goals")
      .update({ savings_account_id: accountId })
      .eq("id", parsed.data.goalId)
      .eq("user_id", user.id);
  }

  revalidateFinance("goals");

  return { ok: true };
}

const ALLOWED_TRANSITIONS: Record<GoalStatus, GoalStatus[]> = {
  active: ["archived"],
  achieved: ["archived"],
  archived: ["active"],
};

export async function updateGoalStatus(
  id: string,
  status: GoalStatus,
): Promise<ActionResult> {
  if (!GOAL_STATUSES.includes(status)) {
    return { ok: false, error: "Status Target tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "finance-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("savings_goals")
    .select("id, status, target_amount")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal memuat status Target" };
  }

  if (!data) {
    return { ok: false, error: "Target tidak ditemukan" };
  }

  const current = (data as { status: GoalStatus }).status;

  if (current === status) {
    return { ok: true };
  }

  if (!ALLOWED_TRANSITIONS[current].includes(status)) {
    return {
      ok: false,
      error:
        current === "achieved"
          ? "Target yang sudah tercapai tidak dapat diaktifkan kembali"
          : "Perubahan status Target tidak diizinkan",
    };
  }

  // Reactivating must not bypass funding progress. Reconcile against the
  // requested status, so a fully funded goal reopens as achieved.
  let nextStatus: GoalStatus = status;
  if (status === "active") {
    const saved = await loadGoalSavedTotal(supabase, user.id, id);
    if (!saved.ok) return saved;

    nextStatus = reconcileGoalStatus(
      status,
      Number((data as { target_amount: number }).target_amount),
      saved.savedTotal,
    );
  }

  const { error: updateError } = await supabase
    .from("savings_goals")
    .update({ status: nextStatus })
    .eq("id", id)
    .eq("user_id", user.id);

  if (updateError) {
    return actionFailure(
      "updateGoalStatus",
      updateError,
      "Gagal menyimpan Target",
    );
  }

  revalidateFinance("goals");

  return { ok: true };
}
