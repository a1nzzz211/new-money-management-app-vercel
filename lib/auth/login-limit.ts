import { isIP } from "node:net";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type LoginLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number };

/**
 * Shared bucket for requests without a usable client IP. The migration maps an
 * invalid or null `p_ip` here as well, so the app and the RPC cannot disagree.
 */
export const LOGIN_IP_SENTINEL = "0.0.0.0";

const LOGIN_WINDOW_SECONDS = 15 * 60;

// Proxies sometimes append a port (`1.2.3.4:51234`) or bracket IPv6 addresses.
// Strip those before validating so a valid client is not dumped into the
// shared bucket.
const IPV4_WITH_PORT = /^(\d{1,3}(?:\.\d{1,3}){3}):\d{1,5}$/;
const BRACKETED_IPV6 = /^\[([^\]]+)\](?::\d{1,5})?$/;

function normalizeIp(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;

  const unbracketed = BRACKETED_IPV6.exec(value)?.[1] ?? value;
  const candidate = IPV4_WITH_PORT.exec(unbracketed)?.[1] ?? unbracketed;

  return isIP(candidate) ? candidate : null;
}

/**
 * Resolve the client IP for the login bucket. Only the first `x-forwarded-for`
 * hop is considered, and it must parse as an IP address. Anything else uses the
 * shared sentinel bucket instead of skipping the limiter.
 */
export function loginAttemptKey(headers: {
  get(name: string): string | null;
}): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0];
  return normalizeIp(forwarded) ?? LOGIN_IP_SENTINEL;
}

async function callLimiter(
  client: Client,
  ip: string,
  consume: boolean,
): Promise<boolean | null> {
  const { data, error } = await client.rpc("consume_login_attempt", {
    p_ip: ip,
    p_consume: consume,
  });

  if (error) {
    console.error("[auth] consume_login_attempt failed", error.message);
    return null;
  }

  return data === true;
}

/**
 * `consume` false only reads the bucket, true adds one attempt. If the RPC
 * fails, the request is charged to the shared sentinel bucket; when even that
 * fails the caller is denied, so a limiter outage never opens the door.
 */
async function checkLoginLimit(
  client: Client,
  ip: string,
  consume: boolean,
): Promise<LoginLimitResult> {
  let allowed = await callLimiter(client, ip, consume);

  if (allowed === null && ip !== LOGIN_IP_SENTINEL) {
    allowed = await callLimiter(client, LOGIN_IP_SENTINEL, consume);
  }

  if (allowed === null) {
    console.error("[auth] login limiter unavailable, denying the attempt");
    return { ok: false, retryAfter: LOGIN_WINDOW_SECONDS };
  }

  if (allowed) return { ok: true };
  return { ok: false, retryAfter: LOGIN_WINDOW_SECONDS };
}

/**
 * Check whether this IP may attempt a password sign-in, without spending a
 * slot. Called before the password check, so a full bucket stops the attempt
 * before it reaches Supabase Auth, even when the password would be correct.
 */
export function peekLoginLimit(
  client: Client,
  ip: string,
): Promise<LoginLimitResult> {
  return checkLoginLimit(client, ip, false);
}

/**
 * Count one failed password check for this IP and report whether the bucket
 * still has room. Only failed checks call this, so routine sign-ins from one
 * IP never fill the bucket and lock the user out.
 */
export function recordFailedLoginAttempt(
  client: Client,
  ip: string,
): Promise<LoginLimitResult> {
  return checkLoginLimit(client, ip, true);
}
