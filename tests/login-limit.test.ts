import { afterEach, describe, expect, it, vi } from "vitest";
import { consumeLoginAttempt, loginAttemptKey } from "@/lib/auth/login-limit";

type Client = Parameters<typeof consumeLoginAttempt>[0];

function fakeClient(result: { data: boolean | null; error: { message: string } | null }) {
  return { rpc: vi.fn().mockResolvedValue(result) } as unknown as Client;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("loginAttemptKey", () => {
  it("uses the first x-forwarded-for hop", () => {
    const headers = { get: (name: string) => name === "x-forwarded-for" ? "203.0.113.7, 10.0.0.1" : null };
    expect(loginAttemptKey(headers)).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip and then unknown", () => {
    const realIp = { get: (name: string) => name === "x-real-ip" ? "203.0.113.9" : null };
    expect(loginAttemptKey(realIp)).toBe("203.0.113.9");
    expect(loginAttemptKey({ get: () => null })).toBe("unknown");
  });
});

describe("consumeLoginAttempt", () => {
  it("allows the request when the counter returns true", async () => {
    await expect(consumeLoginAttempt(fakeClient({ data: true, error: null }), "1.2.3.4"))
      .resolves.toEqual({ ok: true });
  });

  it("rejects with the 15 minute window when the counter returns false", async () => {
    await expect(consumeLoginAttempt(fakeClient({ data: false, error: null }), "1.2.3.4"))
      .resolves.toEqual({ ok: false, retryAfter: 900 });
  });

  it("fails open and logs when the migration is missing", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      consumeLoginAttempt(fakeClient({ data: null, error: { message: "function does not exist" } }), "1.2.3.4"),
    ).resolves.toEqual({ ok: true });
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  it("fails open when no client IP header exists", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = fakeClient({ data: false, error: null });
    await expect(consumeLoginAttempt(client, "unknown")).resolves.toEqual({ ok: true });
    expect(client.rpc).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledOnce();
  });
});
