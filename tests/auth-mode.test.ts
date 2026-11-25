import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isGoogleLoginEnabled,
  isPasswordLoginEnabled,
} from "@/lib/auth/password-login";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("auth mode", () => {
  it("keeps password login on and Google visible outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_AUTH_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN", "");

    expect(isPasswordLoginEnabled()).toBe(true);
    expect(isGoogleLoginEnabled()).toBe(true);
  });

  it("keeps password login off and Google visible in production by default", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_AUTH_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN", "");

    expect(isPasswordLoginEnabled()).toBe(false);
    expect(isGoogleLoginEnabled()).toBe(true);
  });

  it("enables password login in production when explicitly allowed", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_AUTH_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN", "true");

    expect(isPasswordLoginEnabled()).toBe(true);
    expect(isGoogleLoginEnabled()).toBe(true);
  });

  it("turns password mode into the only way in", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_AUTH_MODE", "password");
    vi.stubEnv("NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN", "");

    expect(isPasswordLoginEnabled()).toBe(true);
    expect(isGoogleLoginEnabled()).toBe(false);
  });

  it("treats an unknown mode as the normal Google setup", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_AUTH_MODE", "google");
    vi.stubEnv("NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN", "");

    expect(isPasswordLoginEnabled()).toBe(false);
    expect(isGoogleLoginEnabled()).toBe(true);
  });
});
