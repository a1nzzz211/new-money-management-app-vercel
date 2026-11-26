import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/i18n/server", () => ({ getServerLocale: async () => "id" }));

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));

import { createGoal } from "@/lib/actions/goals";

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
