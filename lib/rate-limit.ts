import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number };

/**
 * Consume one unit from the current user's fixed-window bucket.
 * Fails open when the counter RPC is unavailable (for example before the
 * migration is applied), so a counter outage never blocks the user's own data.
 */
export async function consumeRateLimit(
  client: Client,
  action: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const { data, error } = await client.rpc("consume_rate_limit", {
    p_action: action,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) return { ok: true };
  if (data === true) return { ok: true };

  return { ok: false, retryAfter: windowSeconds };
}
