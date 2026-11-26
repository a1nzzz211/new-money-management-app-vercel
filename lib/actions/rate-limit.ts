import type { createClient } from "@/lib/supabase/server";
import { consumeRateLimitV2, type RateLimitAction } from "@/lib/rate-limit";

type Client = Awaited<ReturnType<typeof createClient>>;

export type RateLimitGate =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Consume one unit from a named bucket and return the action-shaped result.
 * The limiter fails open on RPC errors, so a missing migration or counter
 * outage never blocks the user's own data.
 */
export async function enforceRateLimit(
  client: Client,
  action: RateLimitAction,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitGate> {
  const result = await consumeRateLimitV2(client, action, limit, windowSeconds);
  if (result.ok) return { ok: true };
  return { ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." };
}
