import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { revalidatePathMock, createClient } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));
vi.mock("@/lib/i18n/server", () => ({ getServerLocale: async () => "id" }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/savings-guard", () => ({
  checkSavingsDeposit: async () => ({ ok: true }),
}));

import {
  createSavingsAccount,
  deleteSavingsAccount,
  recordSavingsEntry,
} from "@/lib/actions/savings";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const ACCOUNT_ID = "22222222-2222-4222-8222-222222222222";
const CATEGORY_ID = "33333333-3333-4333-8333-333333333333";
const REQUEST_ID = "44444444-4444-4444-8444-444444444444";

type Call = { table: string; method: string; args: unknown[] };

interface ClientConfig {
  account?: { data: unknown; error: unknown } | null;
  existingTransaction?: { id: string } | null;
  deleteErrors?: Record<string, { code: string; message: string }>;
  counts?: Record<string, number>;
  rpc?: (name: string, args: Record<string, unknown>) => {
    data: unknown;
    error: unknown;
  };
}

function makeClient(config: ClientConfig = {}) {
  const calls: Call[] = [];
  const rpcCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const account =
    config.account === undefined
      ? { data: { id: ACCOUNT_ID, category_id: CATEGORY_ID }, error: null }
      : config.account;

  const makeQuery = (table: string) => {
    let operation = "select";
    const query: Record<string, unknown> = {};

    for (const method of ["select", "eq", "neq", "order", "range", "limit"]) {
      query[method] = (...args: unknown[]) => {
        calls.push({ table, method, args });
        if (method === "select") operation = "select";
        return query;
      };
    }

    query.delete = (...args: unknown[]) => {
      calls.push({ table, method: "delete", args });
      operation = "delete";
      return query;
    };

    query.maybeSingle = async () => {
      calls.push({ table, method: "maybeSingle", args: [] });
      if (table === "transactions") {
        return { data: config.existingTransaction ?? null, error: null };
      }
      return account;
    };

    // The action awaits some chains directly (delete, count select).
    query.then = (
      resolve: (value: unknown) => unknown,
      reject?: (reason: unknown) => unknown,
    ) =>
      Promise.resolve(
        operation === "delete"
          ? { error: config.deleteErrors?.[table] ?? null }
          : { count: config.counts?.[table] ?? 0, error: null },
      ).then(resolve, reject);

    return query;
  };

  return {
    calls,
    rpcCalls,
    auth: { getUser: async () => ({ data: { user: { id: USER_ID } } }) },
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      if (name === "consume_rate_limit_v2") return { data: true, error: null };
      if (config.rpc) return config.rpc(name, args);
      return { data: ACCOUNT_ID, error: null };
    },
    from: (table: string) => makeQuery(table),
  };
}

function revalidatedPaths(): string[] {
  return revalidatePathMock.mock.calls.map((call) => String(call[0]));
}

beforeEach(() => {
  createClient.mockReset();
  revalidatePathMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createSavingsAccount notes", () => {
  it("sends the trimmed note to the RPC", async () => {
    const client = makeClient();
    createClient.mockResolvedValue(client);

    await expect(
      createSavingsAccount({
        name: "Dana darurat",
        accountType: "bank",
        openingBalance: 100_000,
        color: "#3b82f6",
        notes: "  Sisihkan tiap gajian  ",
        requestId: REQUEST_ID,
      }),
    ).resolves.toEqual({ ok: true });

    const call = client.rpcCalls.find(
      (entry) => entry.name === "create_savings_account",
    );
    expect(call?.args).toMatchObject({ p_notes: "Sisihkan tiap gajian" });
  });

  it("sends null when the note is blank", async () => {
    const client = makeClient();
    createClient.mockResolvedValue(client);

    await createSavingsAccount({
      name: "Tabungan",
      accountType: "bank",
      openingBalance: 0,
      color: "#3b82f6",
      notes: "   ",
      requestId: REQUEST_ID,
    });

    const call = client.rpcCalls.find(
      (entry) => entry.name === "create_savings_account",
    );
    expect(call?.args).toMatchObject({ p_notes: null });
  });
});

describe("deleteSavingsAccount order", () => {
  it("deletes the account before its category", async () => {
    const client = makeClient();
    createClient.mockResolvedValue(client);

    await expect(deleteSavingsAccount(ACCOUNT_ID)).resolves.toEqual({
      ok: true,
    });

    const accountDelete = client.calls.findIndex(
      (call) => call.table === "savings_accounts" && call.method === "delete",
    );
    const categoryDelete = client.calls.findIndex(
      (call) => call.table === "categories" && call.method === "delete",
    );
    expect(accountDelete).toBeGreaterThan(-1);
    expect(categoryDelete).toBeGreaterThan(accountDelete);
  });

  it("does not touch the category when the account delete fails", async () => {
    const client = makeClient({
      deleteErrors: {
        savings_accounts: { code: "42501", message: "denied" },
      },
    });
    createClient.mockResolvedValue(client);

    await expect(deleteSavingsAccount(ACCOUNT_ID)).resolves.toEqual({
      ok: false,
      error: "Gagal menghapus rekening",
    });

    expect(
      client.calls.some(
        (call) => call.table === "categories" && call.method === "delete",
      ),
    ).toBe(false);
  });

  it("reports success when only the category cleanup fails", async () => {
    const client = makeClient({
      deleteErrors: {
        categories: { code: "23503", message: "still referenced" },
      },
    });
    createClient.mockResolvedValue(client);

    await expect(deleteSavingsAccount(ACCOUNT_ID)).resolves.toEqual({
      ok: true,
    });

    expect(revalidatedPaths()).toContain("/tabungan");
    expect(revalidatedPaths()).toContain("/pengaturan");
  });
});

describe("recordSavingsEntry retries", () => {
  it("revalidates before returning a deduplicated retry", async () => {
    const client = makeClient({ existingTransaction: { id: "tx-1" } });
    createClient.mockResolvedValue(client);

    await expect(
      recordSavingsEntry({
        accountId: ACCOUNT_ID,
        amount: 50_000,
        flow: "deposit",
        occurredOn: "2026-12-04",
        requestId: REQUEST_ID,
      }),
    ).resolves.toEqual({ ok: true });

    expect(
      client.rpcCalls.some((call) => call.name === "record_savings_entry"),
    ).toBe(false);
    expect(revalidatedPaths()).toContain("/tabungan");
    expect(revalidatedPaths()).toContain("/transaksi");
  });
});
