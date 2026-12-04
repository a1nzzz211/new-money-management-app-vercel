import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/i18n/server", () => ({ getServerLocale: async () => "id" }));

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));

import {
  contributeToGoal,
  createGoal,
  updateGoalStatus,
} from "@/lib/actions/goals";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const ACCOUNT_ID = "22222222-2222-4222-8222-222222222222";

function fakeSupabase(account: { data: unknown; error: unknown } | null) {
  const calls: Array<{ table: string; method: string; args: unknown[] }> = [];

  const makeQuery = (table: string) => {
    const query: Record<string, unknown> = {};
    for (const method of ["select", "eq", "neq", "order", "range", "limit"]) {
      query[method] = (...args: unknown[]) => {
        calls.push({ table, method, args });
        return query;
      };
    }
    query.maybeSingle = async () => {
      calls.push({ table, method: "maybeSingle", args: [] });
      return table === "savings_accounts" ? account : { data: { id: "goal-1" }, error: null };
    };
    query.insert = (values: unknown) => {
      calls.push({ table, method: "insert", args: [values] });
      return { error: null };
    };
    return query;
  };

  return {
    calls,
    auth: { getUser: async () => ({ data: { user: { id: USER_ID } } }) },
    rpc: async () => ({ data: true, error: null }),
    from: (table: string) => makeQuery(table),
  };
}

const values = {
  name: "Emergency fund",
  targetAmount: 5_000_000,
  deadline: "",
  savingsAccountId: ACCOUNT_ID,
};

const GOAL_ID = "33333333-3333-4333-8333-333333333333";

function fakeGoalSupabase(options: {
  goal: {
    id: string;
    status: string;
    target_amount: number;
    savings_account_id?: string | null;
  } | null;
  contributions?: Array<{ amount: number }>;
}) {
  const calls: Array<{ table: string; method: string; args: unknown[] }> = [];
  const updates: Array<Record<string, unknown>> = [];

  const makeQuery = (table: string) => {
    const result =
      table === "goal_contributions"
        ? { data: options.contributions ?? [], error: null }
        : { data: options.goal, error: null };

    const query: Record<string, unknown> = {};
    const record = (method: string) => (...args: unknown[]) => {
      calls.push({ table, method, args });
      return query;
    };

    for (const method of ["select", "eq", "neq", "order", "range", "limit"]) {
      query[method] = record(method);
    }
    query.maybeSingle = async () => {
      calls.push({ table, method: "maybeSingle", args: [] });
      return result;
    };
    query.update = (values: Record<string, unknown>) => {
      updates.push(values);
      calls.push({ table, method: "update", args: [values] });
      return query;
    };
    (
      query as { then: (resolve: (value: unknown) => unknown) => unknown }
    ).then = (resolve) => Promise.resolve(result).then(resolve);

    return query;
  };

  return {
    calls,
    updates,
    auth: { getUser: async () => ({ data: { user: { id: USER_ID } } }) },
    rpc: async (...args: unknown[]) => {
      calls.push({ table: "rpc", method: "rpc", args });
      return { data: true, error: null };
    },
    from: (table: string) => makeQuery(table),
  };
}

function calledContributeRpc(supabase: { calls: Array<{ table: string; args: unknown[] }> }) {
  return supabase.calls.some(
    (call) => call.table === "rpc" && call.args[0] === "contribute_to_goal",
  );
}

beforeEach(() => {
  createClient.mockReset();
});

describe("goal savings-account ownership", () => {
  it("rejects an account that is not owned by the caller", async () => {
    const supabase = fakeSupabase({ data: null, error: null });
    createClient.mockResolvedValue(supabase);

    await expect(createGoal(values)).resolves.toEqual({
      ok: false,
      error: "Rekening tabungan tidak ditemukan",
    });
    expect(supabase.calls.some((call) => call.table === "savings_goals" && call.method === "insert")).toBe(false);
  });

  it("saves the account when it is owned", async () => {
    const supabase = fakeSupabase({ data: { id: ACCOUNT_ID }, error: null });
    createClient.mockResolvedValue(supabase);

    await expect(createGoal(values)).resolves.toEqual({ ok: true });
    const insert = supabase.calls.find((call) => call.table === "savings_goals" && call.method === "insert");
    expect(insert?.args[0]).toMatchObject({ savings_account_id: ACCOUNT_ID });
  });
});

describe("goal status reconciliation on reactivation", () => {
  it("marks a fully funded archived goal achieved instead of active", async () => {
    const supabase = fakeGoalSupabase({
      goal: { id: GOAL_ID, status: "archived", target_amount: 1_000_000 },
      contributions: [{ amount: 600_000 }, { amount: 400_000 }],
    });
    createClient.mockResolvedValue(supabase);

    await expect(updateGoalStatus(GOAL_ID, "active")).resolves.toEqual({
      ok: true,
    });
    expect(supabase.updates).toContainEqual({ status: "achieved" });
    expect(supabase.updates.some((update) => update.status === "active")).toBe(
      false,
    );
  });

  it("keeps an underfunded archived goal active", async () => {
    const supabase = fakeGoalSupabase({
      goal: { id: GOAL_ID, status: "archived", target_amount: 1_000_000 },
      contributions: [{ amount: 500_000 }],
    });
    createClient.mockResolvedValue(supabase);

    await expect(updateGoalStatus(GOAL_ID, "active")).resolves.toEqual({
      ok: true,
    });
    expect(supabase.updates).toContainEqual({ status: "active" });
  });
});

describe("goal contribution ceiling", () => {
  it("rejects a contribution when the saved total already meets the target", async () => {
    const supabase = fakeGoalSupabase({
      goal: {
        id: GOAL_ID,
        status: "active",
        target_amount: 1_000_000,
        savings_account_id: null,
      },
      contributions: [{ amount: 1_000_000 }],
    });
    createClient.mockResolvedValue(supabase);

    const result = await contributeToGoal({
      goalId: GOAL_ID,
      amount: 100_000,
      contributedOn: "2026-12-01",
      savingsAccountId: "",
    });

    expect(result.ok).toBe(false);
    expect(calledContributeRpc(supabase)).toBe(false);
  });
});
