import type { createClient } from "@/lib/supabase/server";
import type { RateLimitAction } from "@/lib/rate-limit-actions";

export type { RateLimitAction };

type Client = Awaited<ReturnType<typeof createClient>>;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number };

/**
 * Consume one unit from the current user's fixed-window bucket.
 * Fails open when the counter RPC is unavailable, so a counter outage never
 * blocks the user's own data.
 */
async function consume(
  client: Client,
  rpc: "consume_rate_limit" | "consume_rate_limit_v2",
  action: RateLimitAction,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const { data, error } = await client.rpc(rpc, {
    p_action: action,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) return { ok: true };
  if (data === true) return { ok: true };

  return { ok: false, retryAfter: windowSeconds };
}

/** Legacy four buckets. Stays on v1 so these limits never go dark. */
export function consumeRateLimit(
  client: Client,
  action: RateLimitAction,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  return consume(client, "consume_rate_limit", action, limit, windowSeconds);
}

/** New coverage buckets. Fails open until `0027` is applied. */
export function consumeRateLimitV2(
  client: Client,
  action: RateLimitAction,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  return consume(client, "consume_rate_limit_v2", action, limit, windowSeconds);
}
