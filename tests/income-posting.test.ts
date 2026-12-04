import { describe, expect, it, vi } from "vitest";
import { ensureMonthlyIncomePosted } from "@/lib/data";

describe("ensureMonthlyIncomePosted", () => {
  it("passes the app anchor date to the posting RPC", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 2, error: null });

    const count = await ensureMonthlyIncomePosted(
      { rpc } as never,
      "2026-12",
      "2026-12-03",
    );

    expect(count).toBe(2);
    expect(rpc).toHaveBeenCalledWith("materialize_monthly_incomes", {
      p_month: "2026-12-01",
      p_today: "2026-12-03",
    });
  });
});
