import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createClient,
  getProfile,
  peekLoginLimit,
  recordFailedLoginAttempt,
  redirect,
  headerState,
} = vi.hoisted(() => ({
  createClient: vi.fn(),
  getProfile: vi.fn(),
  peekLoginLimit: vi.fn(),
  recordFailedLoginAttempt: vi.fn(),
  redirect: vi.fn<(url: string) => never>(),
  headerState: {
    forwardedFor: "203.0.113.7, 10.0.0.1" as string | null,
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (name: string) =>
      name === "x-forwarded-for" ? headerState.forwardedFor : null,
  }),
  cookies: async () => ({ set: vi.fn() }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/data", () => ({ getProfile }));
vi.mock("@/lib/auth/login-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth/login-limit")>();
  return { ...actual, peekLoginLimit, recordFailedLoginAttempt };
});

import { signInWithPasswordAction } from "@/lib/auth/actions";

const credentials = { email: "user@example.com", password: "correct-horse" };

function authClient(result: { data: unknown; error: unknown }) {
  return {
    auth: { signInWithPassword: vi.fn().mockResolvedValue(result) },
  };
}

function failingAuthClient() {
  return authClient({
    data: { user: null },
    error: { message: "Invalid login credentials" },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  headerState.forwardedFor = "203.0.113.7, 10.0.0.1";
  redirect.mockImplementation((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
  peekLoginLimit.mockResolvedValue({ ok: true });
  recordFailedLoginAttempt.mockResolvedValue({ ok: true });
  getProfile.mockResolvedValue(null);
});

describe("signInWithPasswordAction throttle", () => {
  it("peeks before the password check and never on success consumes a slot", async () => {
    const client = authClient({
      data: { user: { id: "user-1" } },
      error: null,
    });
    createClient.mockResolvedValue(client);

    await expect(signInWithPasswordAction(credentials)).rejects.toThrow(
      "NEXT_REDIRECT:/dashboard",
    );

    expect(peekLoginLimit).toHaveBeenCalledExactlyOnceWith(
      client,
      "203.0.113.7",
    );
    expect(recordFailedLoginAttempt).not.toHaveBeenCalled();
    expect(peekLoginLimit.mock.invocationCallOrder[0]).toBeLessThan(
      client.auth.signInWithPassword.mock.invocationCallOrder[0]!,
    );
  });

  it("does not call the password check once the bucket is full", async () => {
    const client = authClient({
      data: { user: { id: "user-1" } },
      error: null,
    });
    createClient.mockResolvedValue(client);
    peekLoginLimit.mockResolvedValue({ ok: false, retryAfter: 900 });

    await expect(signInWithPasswordAction(credentials)).resolves.toEqual({
      ok: false,
      error: "rate_limited",
    });

    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(recordFailedLoginAttempt).not.toHaveBeenCalled();
  });

  it("counts a failed password check after the peek allowed it", async () => {
    const client = failingAuthClient();
    createClient.mockResolvedValue(client);

    await expect(signInWithPasswordAction(credentials)).resolves.toEqual({
      ok: false,
      error: "invalid",
    });

    expect(recordFailedLoginAttempt).toHaveBeenCalledExactlyOnceWith(
      client,
      "203.0.113.7",
    );
    expect(recordFailedLoginAttempt.mock.invocationCallOrder[0]).toBeGreaterThan(
      client.auth.signInWithPassword.mock.invocationCallOrder[0]!,
    );
  });

  it("reports rate_limited when the failed attempt fills the bucket", async () => {
    createClient.mockResolvedValue(failingAuthClient());
    recordFailedLoginAttempt.mockResolvedValue({ ok: false, retryAfter: 900 });

    await expect(signInWithPasswordAction(credentials)).resolves.toEqual({
      ok: false,
      error: "rate_limited",
    });
  });

  it("uses the shared sentinel bucket when the client IP is missing", async () => {
    headerState.forwardedFor = null;
    createClient.mockResolvedValue(failingAuthClient());

    await expect(signInWithPasswordAction(credentials)).resolves.toEqual({
      ok: false,
      error: "invalid",
    });

    expect(peekLoginLimit.mock.calls[0]?.[1]).toBe("0.0.0.0");
    expect(recordFailedLoginAttempt.mock.calls[0]?.[1]).toBe("0.0.0.0");
  });

  it("rejects malformed input without touching auth or the limiter", async () => {
    await expect(
      signInWithPasswordAction({ email: "not-an-email", password: "" }),
    ).resolves.toEqual({ ok: false, error: "invalid" });

    expect(createClient).not.toHaveBeenCalled();
    expect(peekLoginLimit).not.toHaveBeenCalled();
    expect(recordFailedLoginAttempt).not.toHaveBeenCalled();
  });
});
