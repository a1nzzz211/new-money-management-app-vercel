import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type LoginLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number };

const LOGIN_WINDOW_SECONDS = 15 * 60;

export function loginAttemptKey(headers: {
  get(name: string): string | null;
}): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export async function consumeLoginAttempt(
  client: Client,
  ip: string,
): Promise<LoginLimitResult> {
  // No trusted client-IP header means one shared bucket for everyone. Fail open
  // instead of letting a single attacker lock out every user.
  if (ip === "unknown") {
    console.warn("[auth] login limiter skipped: no client IP header");
    return { ok: true };
  }

  const { data, error } = await client.rpc("consume_login_attempt", {
    p_ip: ip,
  });

  if (error) {
    console.error("[auth] consume_login_attempt failed", error.message);
    return { ok: true };
  }

  if (data === true) return { ok: true };
  return { ok: false, retryAfter: LOGIN_WINDOW_SECONDS };
}
