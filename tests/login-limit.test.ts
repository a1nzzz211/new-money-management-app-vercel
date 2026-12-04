import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LOGIN_IP_SENTINEL,
  loginAttemptKey,
  peekLoginLimit,
  recordFailedLoginAttempt,
} from "@/lib/auth/login-limit";

type Client = Parameters<typeof recordFailedLoginAttempt>[0];

function fakeClient(
  ...results: { data: boolean | null; error: { message: string } | null }[]
) {
  const rpc = vi.fn();
  for (const result of results) rpc.mockResolvedValueOnce(result);
  return { rpc } as unknown as Client;
}

function forwarded(value: string | null) {
  return { get: (name: string) => (name === "x-forwarded-for" ? value : null) };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("loginAttemptKey", () => {
  it("uses the validated first x-forwarded-for hop", () => {
    expect(loginAttemptKey(forwarded("203.0.113.7, 10.0.0.1"))).toBe(
      "203.0.113.7",
    );
  });

  it("keeps IPv6 addresses and proxy ports intact", () => {
    expect(loginAttemptKey(forwarded("2001:db8::1"))).toBe("2001:db8::1");
    expect(loginAttemptKey(forwarded("[2001:db8::1]:443"))).toBe("2001:db8::1");
    expect(loginAttemptKey(forwarded("203.0.113.7:51234"))).toBe("203.0.113.7");
  });

  it("sends a missing header to the shared sentinel bucket", () => {
    expect(loginAttemptKey({ get: () => null })).toBe(LOGIN_IP_SENTINEL);
    expect(loginAttemptKey(forwarded(null))).toBe(LOGIN_IP_SENTINEL);
  });

  it("sends an invalid first hop to the shared sentinel bucket", () => {
    expect(loginAttemptKey(forwarded("not-an-ip"))).toBe(LOGIN_IP_SENTINEL);
    expect(loginAttemptKey(forwarded("hacker.example, 203.0.113.7"))).toBe(
      LOGIN_IP_SENTINEL,
    );
    expect(loginAttemptKey(forwarded(""))).toBe(LOGIN_IP_SENTINEL);
  });

  it("no longer trusts x-real-ip", () => {
    const realIp = {
      get: (name: string) => (name === "x-real-ip" ? "203.0.113.9" : null),
    };
    expect(loginAttemptKey(realIp)).toBe(LOGIN_IP_SENTINEL);
  });
});

describe("peekLoginLimit", () => {
  it("reads the bucket without consuming a slot", async () => {
    const client = fakeClient({ data: true, error: null });

    await expect(peekLoginLimit(client, "1.2.3.4")).resolves.toEqual({
      ok: true,
    });
    expect(client.rpc).toHaveBeenCalledExactlyOnceWith(
      "consume_login_attempt",
      { p_ip: "1.2.3.4", p_consume: false },
    );
  });

  it("blocks with the 15 minute window once the bucket is full", async () => {
    await expect(
      peekLoginLimit(fakeClient({ data: false, error: null }), "1.2.3.4"),
    ).resolves.toEqual({ ok: false, retryAfter: 900 });
  });

  it("retries against the sentinel bucket when the RPC fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = fakeClient(
      { data: null, error: { message: "function does not exist" } },
      { data: true, error: null },
    );

    await expect(peekLoginLimit(client, "1.2.3.4")).resolves.toEqual({
      ok: true,
    });
    expect(client.rpc).toHaveBeenCalledTimes(2);
    expect(client.rpc).toHaveBeenLastCalledWith("consume_login_attempt", {
      p_ip: LOGIN_IP_SENTINEL,
      p_consume: false,
    });
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  it("fails closed when both the real and sentinel calls fail", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = fakeClient(
      { data: null, error: { message: "network error" } },
      { data: null, error: { message: "network error" } },
    );

    await expect(peekLoginLimit(client, "1.2.3.4")).resolves.toEqual({
      ok: false,
      retryAfter: 900,
    });
  });

  it("does not retry a sentinel bucket against itself", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = fakeClient({
      data: null,
      error: { message: "network error" },
    });

    await expect(peekLoginLimit(client, LOGIN_IP_SENTINEL)).resolves.toEqual({
      ok: false,
      retryAfter: 900,
    });
    expect(client.rpc).toHaveBeenCalledOnce();
  });
});

describe("recordFailedLoginAttempt", () => {
  it("consumes one slot and allows while the bucket has room", async () => {
    const client = fakeClient({ data: true, error: null });

    await expect(
      recordFailedLoginAttempt(client, "1.2.3.4"),
    ).resolves.toEqual({ ok: true });
    expect(client.rpc).toHaveBeenCalledExactlyOnceWith(
      "consume_login_attempt",
      { p_ip: "1.2.3.4", p_consume: true },
    );
  });

  it("rejects with the 15 minute window when the counter returns false", async () => {
    await expect(
      recordFailedLoginAttempt(
        fakeClient({ data: false, error: null }),
        "1.2.3.4",
      ),
    ).resolves.toEqual({ ok: false, retryAfter: 900 });
  });

  it("counts against the sentinel bucket when the header was missing", async () => {
    const client = fakeClient({ data: true, error: null });

    await expect(
      recordFailedLoginAttempt(client, LOGIN_IP_SENTINEL),
    ).resolves.toEqual({ ok: true });
    expect(client.rpc).toHaveBeenCalledExactlyOnceWith(
      "consume_login_attempt",
      { p_ip: LOGIN_IP_SENTINEL, p_consume: true },
    );
  });

  it("fails closed when the limiter RPC is unavailable", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = fakeClient(
      { data: null, error: { message: "function does not exist" } },
      { data: null, error: { message: "function does not exist" } },
    );

    await expect(
      recordFailedLoginAttempt(client, "1.2.3.4"),
    ).resolves.toEqual({ ok: false, retryAfter: 900 });
    expect(client.rpc).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenCalled();
  });
});
