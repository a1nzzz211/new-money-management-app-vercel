import { describe, expect, it, vi } from "vitest";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { consumeRateLimit } from "@/lib/rate-limit";

type Client = Parameters<typeof enforceRateLimit>[0];

function fakeClient(result: {
  data: boolean | null;
  error: { message: string } | null;
}) {
  return { rpc: vi.fn().mockResolvedValue(result) } as unknown as Client;
}

describe("enforceRateLimit", () => {
  it("passes when the counter is under the limit", async () => {
    await expect(
      enforceRateLimit(fakeClient({ data: true, error: null }), "finance-write", 120, 60),
    ).resolves.toEqual({ ok: true });
  });

  it("returns the shared bilingual message when over the limit", async () => {
    await expect(
      enforceRateLimit(fakeClient({ data: false, error: null }), "finance-write", 120, 60),
    ).resolves.toEqual({
      ok: false,
      error: "Terlalu banyak permintaan. Coba lagi nanti.",
    });
  });

  it("fails open when the RPC errors", async () => {
    await expect(
      enforceRateLimit(
        fakeClient({ data: null, error: { message: "function does not exist" } }),
        "finance-write",
        120,
        60,
      ),
    ).resolves.toEqual({ ok: true });
  });

  it("keeps legacy callers on v1", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    await consumeRateLimit({ rpc } as unknown as Client, "export", 20, 3600);
    expect(rpc).toHaveBeenCalledWith("consume_rate_limit", {
      p_action: "export",
      p_limit: 20,
      p_window_seconds: 3600,
    });
  });

  it("uses v2 for the new buckets", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    await enforceRateLimit(
      { rpc } as unknown as Client,
      "finance-write",
      120,
      60,
    );
    expect(rpc).toHaveBeenCalledWith("consume_rate_limit_v2", {
      p_action: "finance-write",
      p_limit: 120,
      p_window_seconds: 60,
    });
  });
});
