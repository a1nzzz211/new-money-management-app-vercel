# Security Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the medium finding and the actionable low findings from the 2026-11-26 audit, starting with the medium one (SEC-01), without changing product behaviour.

**Architecture:** Four additive migrations (`0023`–`0026`), three small server helpers (`login-limit`, `action-error`, `site-url`), a mechanical replacement of raw DB error returns across the actions, one ownership check on goal writes, and two config/header changes. No new runtime dependencies. Every task is independently verifiable; tasks 3 and 4 are the same mechanical change split by file group.

**Tech Stack:** Next.js 16 App Router, TypeScript, Supabase (Postgres + RLS + PostgREST RPC), Zod, Vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-11-26-security-audit.md` (copy of `C:\Users\Ainzz\audits\my-project\security-audit.md`; findings CSV at `C:\Users\Ainzz\audits\my-project\findings.csv`).

## Global Constraints

- `@/` imports. Server Components by default. Server actions use `"use server"` and start with `requireUser()` (except the password-login action, which is unauthenticated by design).
- Every new user-facing string needs `id` and `en` keys in `lib/i18n/dictionaries.ts`. Copy follows `avoid-ai-writing`: no semicolons, no em/en dashes, no promotional filler.
- Migrations are append-only and idempotent. Never edit an applied migration. Apply in task order (`0023` → `0026`).
- New migrations must keep RLS enabled and must not add table-wide grants to `authenticated` or `anon`.
- Verify once per task with the narrow command named in the task, and once at the end with `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- Do **not** commit or push without an explicit release request (AGENTS.md). Task end-steps are checkpoints, not commits. When a release is requested, use Conventional Commits.
- Read `node_modules/next/dist/docs/` before assuming a Next.js API. Do not add dependencies.
- Do not change money formatting, IDR storage, or existing business guards.

## Review Focus

1. **Login attempts with a missing or spoofed `x-forwarded-for`.** The limiter counts the first hop. When no trusted IP header exists it fails open with a server warning instead of locking every user into one shared bucket.
2. **DB error text on every mutation path.** No constraint, column, or function name may reach a toast. App-authored guard messages (`Nominal penarikan melebihi saldo…`, `Anggaran tidak ditemukan`, …) must still appear, in both languages.
3. **Profile writes after column grants.** Avatar upload/remove, locale/theme/currency, budget mode, Labs toggles, dashboard layout, and both onboarding flags must still persist. A missed column breaks a shipped feature without a test failure.
4. **OAuth callback inputs.** `next` values `/dashboard`, `//evil.example`, `https://evil.example`, `/\\evil.example`, encoded variants, and a missing `NEXT_PUBLIC_SITE_URL` must all redirect to the configured site, never to another host.
5. **Rate-limit boundaries.** The 10th login attempt succeeds, the 11th is rejected with `retryAfter: 900`, and a missing migration fails open (login still works) with a server log.

---

## Before you start

- [ ] **Baseline verification.** Run `npx tsc --noEmit`, `npm test`, `npm run lint`. All three must pass before any change. Record the failing baseline if not.
- [ ] **Confirm the audit files are readable.** Open `docs/superpowers/specs/2026-11-26-security-audit.md` and `C:\Users\Ainzz\audits\my-project\findings.csv`.

---

### Task 1: SEC-01 — rate-limit password sign-in

**Files:**
- Create: `supabase/migrations/0023_login_rate_limit.sql`
- Create: `lib/auth/login-limit.ts`
- Modify: `lib/auth/actions.ts:1-53`
- Modify: `components/auth/password-login-form.tsx:13,57-63`
- Modify: `lib/i18n/dictionaries.ts` (add `loginEmailRateLimited` to both locales)
- Test: `tests/login-limit.test.ts`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces:
  - `export function loginAttemptKey(headers: { get(name: string): string | null }): string`
  - `export type LoginLimitResult = { ok: true } | { ok: false; retryAfter: number }`
  - `export async function consumeLoginAttempt(client: Client, ip: string): Promise<LoginLimitResult>` where `Client = Awaited<ReturnType<typeof createClient>>` from `@/lib/supabase/server` (type-only import)
  - `PasswordLoginResult` error union becomes `"disabled" | "invalid" | "rate_limited"`

- [ ] **Step 1: Write the failing test**

```ts
// tests/login-limit.test.ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/login-limit.test.ts`
Expected: FAIL, cannot resolve `@/lib/auth/login-limit`.

- [ ] **Step 3: Add the migration**

```sql
-- supabase/migrations/0023_login_rate_limit.sql
-- IP-scoped limiter for the unauthenticated password sign-in action.
-- Idempotent. Apply after 0022.

create table if not exists public.login_attempts (
  ip_hash text not null,
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0),
  primary key (ip_hash, window_start)
);

alter table public.login_attempts enable row level security;
-- No policies: only the security-definer function below touches this table.

create or replace function public.consume_login_attempt(p_ip text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit constant integer := 10;
  v_window constant integer := 900;
  v_hash text;
  v_window_start timestamptz;
  v_count integer;
begin
  if p_ip is null or length(trim(p_ip)) = 0 then
    return false;
  end if;

  v_hash := md5(trim(p_ip));
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  insert into public.login_attempts (ip_hash, window_start, count)
  values (v_hash, v_window_start, 1)
  on conflict (ip_hash, window_start)
  do update set count = public.login_attempts.count + 1
  returning count into v_count;

  -- Guaranteed retention, independent of pg_cron.
  delete from public.login_attempts where window_start < now() - interval '1 day';

  return v_count <= v_limit;
end;
$$;

revoke all on function public.consume_login_attempt(text) from public;
grant execute on function public.consume_login_attempt(text) to anon, authenticated;
```

- [ ] **Step 4: Add `lib/auth/login-limit.ts`**

```ts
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
```

- [ ] **Step 5: Wire the limiter into the action**

In `lib/auth/actions.ts`: import `headers` from `next/headers` and `consumeLoginAttempt`, `loginAttemptKey` from `@/lib/auth/login-limit`. Widen `PasswordLoginResult` to include `"rate_limited"`. After `passwordLoginSchema.safeParse` succeeds and before `signInWithPassword`:

```ts
const requestHeaders = await headers();
const limit = await consumeLoginAttempt(
  supabase,
  loginAttemptKey(requestHeaders),
);
if (!limit.ok) return { ok: false, error: "rate_limited" };
```

- [ ] **Step 6: Show the new state in the form and both dictionaries**

`components/auth/password-login-form.tsx`: widen the state type to `"disabled" | "invalid" | "rate_limited" | null`; render `t.loginEmailRateLimited` when the error is `"rate_limited"`.

`lib/i18n/dictionaries.ts`, next to `loginEmailDisabled`:

```ts
// id
loginEmailRateLimited: "Terlalu banyak percobaan. Coba lagi dalam 15 menit.",
// en
loginEmailRateLimited: "Too many attempts. Try again in 15 minutes.",
```

- [ ] **Step 7: Run the tests**

Run: `npx vitest run tests/login-limit.test.ts tests/i18n.test.ts tests/auth-mode.test.ts`
Expected: PASS. `tests/i18n.test.ts` proves the two dictionaries still have identical keys and no forbidden punctuation.

- [ ] **Step 8: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 9: Checkpoint**

Run `git diff --stat`. Report the changed files. Do not commit unless a release was requested.

---

### Task 2: SEC-04 — add the safe action-error helper

**Files:**
- Create: `lib/actions/action-error.ts`
- Modify: `lib/i18n/action-errors.ts` (add `isKnownActionMessage` and the new fallback translations)
- Test: `tests/action-errors.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `export function isKnownActionMessage(message: string): boolean` from `@/lib/i18n/action-errors`
  - `export function actionFailure(context: string, error: { message?: string | null; code?: string | null } | null, fallback: string): { ok: false; error: string }` from `@/lib/actions/action-error`

- [ ] **Step 1: Write the failing test**

```ts
// tests/action-errors.test.ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { actionFailure } from "@/lib/actions/action-error";
import { isKnownActionMessage, localizeActionError } from "@/lib/i18n/action-errors";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("isKnownActionMessage", () => {
  it("recognises app-authored guard messages", () => {
    expect(isKnownActionMessage("Anggaran tidak ditemukan")).toBe(true);
    expect(isKnownActionMessage("Rekening tabungan tidak ditemukan")).toBe(true);
  });

  it("rejects database internals", () => {
    expect(isKnownActionMessage('duplicate key value violates unique constraint "categories_user_kind_name_key"')).toBe(false);
  });
});

describe("actionFailure", () => {
  it("passes a known guard message through and translates it", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("payDebt", { message: "Hutang/tagihan sudah lunas", code: "P0001" }, "Gagal memproses pembayaran"))
      .toEqual({ ok: false, error: "Hutang/tagihan sudah lunas" });
    expect(localizeActionError("Hutang/tagihan sudah lunas", "en")).toBe("The debt/receivable is already paid");
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  it("replaces an unknown DB message with the fallback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("updateProfile", { message: 'column "x" does not exist', code: "42703" }, "Gagal menyimpan profil"))
      .toEqual({ ok: false, error: "Gagal menyimpan profil" });
  });
});
```

> The English strings used in assertions (`The debt/receivable is already paid`, `Gagal menyimpan profil`) must exist in the `EN` map after Step 3. Add them there; do not change the test to match missing copy.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/action-errors.test.ts`
Expected: FAIL, cannot resolve `@/lib/actions/action-error` and `isKnownActionMessage` is undefined.

- [ ] **Step 3: Implement the helper and the known-message check**

```ts
// lib/actions/action-error.ts
import { isKnownActionMessage } from "@/lib/i18n/action-errors";

export type ActionFailure = { ok: false; error: string };

/**
 * Log the real database detail and return a safe message. App-authored guard
 * messages pass through; anything else becomes the caller's fallback.
 */
export function actionFailure(
  context: string,
  error: { message?: string | null; code?: string | null } | null,
  fallback: string,
): ActionFailure {
  console.error(`[action:${context}]`, {
    code: error?.code ?? null,
    message: error?.message ?? null,
  });

  const message = error?.message?.trim() ?? "";
  return { ok: false, error: isKnownActionMessage(message) ? message : fallback };
}
```

In `lib/i18n/action-errors.ts`:

```ts
export function isKnownActionMessage(message: string): boolean {
  return Object.prototype.hasOwnProperty.call(EN, message);
}
```

Add these keys to `EN` (the values are the new fallbacks from Tasks 3 and 4):

```ts
"Gagal menyimpan transaksi": "Failed to save the transaction",
"Gagal menghapus transaksi": "Failed to delete the transaction",
"Gagal menyimpan Target": "Failed to save the goal",
"Gagal menghapus Target": "Failed to delete the goal",
"Gagal menyimpan hutang/piutang": "Failed to save the debt/receivable",
"Gagal menghapus hutang/piutang": "Failed to delete the debt/receivable",
"Gagal memproses pembayaran": "Failed to process the payment",
"Gagal menghapus pembayaran": "Failed to delete the payment",
"Gagal membuka kembali hutang/piutang": "Failed to reopen the debt/receivable",
"Gagal menyimpan rekening": "Failed to save the savings account",
"Gagal memperbarui rekening": "Failed to update the savings account",
"Gagal menghapus rekening": "Failed to delete the savings account",
"Gagal menyimpan transaksi tabungan": "Failed to save the savings entry",
"Gagal menyimpan anggaran": "Failed to save the budget",
"Gagal menghapus anggaran": "Failed to delete the budget",
"Gagal menyimpan kategori": "Failed to save the category",
"Gagal menghapus kategori": "Failed to delete the category",
"Gagal menyimpan pemasukan": "Failed to save the income",
"Gagal menghapus pemasukan": "Failed to delete the income",
"Gagal memposting pemasukan": "Failed to post the income",
"Gagal menghapus aturan tabungan": "Failed to delete the savings rule",
"Gagal memperbarui aturan tabungan": "Failed to update the savings rule",
"Gagal mengunggah foto": "Failed to upload the photo",
"Hutang/tagihan sudah lunas": "The debt/receivable is already paid",
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/action-errors.test.ts tests/i18n.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 3: SEC-04 — replace raw errors in transactions, goals, debts, savings

**Files:**
- Modify: `lib/actions/transactions.ts`
- Modify: `lib/actions/goals.ts`
- Modify: `lib/actions/debts.ts`
- Modify: `lib/actions/savings.ts`

**Interfaces:**
- Consumes: `actionFailure` from Task 2.
- Produces: nothing new.

- [ ] **Step 1: Replace every raw `error.message` return in the four files**

Keep the existing `error.code === "23505"` / `isDuplicateRequestError` branches. Only the final `return { ok: false, error: error.message }` becomes `return actionFailure("<function>", error, "<fallback>")`. Use this mapping:

| File | Function | Fallback |
|---|---|---|
| transactions.ts | createTransaction (insert and funded RPC) | `Gagal menyimpan transaksi` |
| transactions.ts | updateTransaction (both updates) | `Gagal menyimpan transaksi` |
| transactions.ts | deleteTransaction | `Gagal menghapus transaksi` |
| goals.ts | createGoal | `Gagal menyimpan Target` |
| goals.ts | updateGoal | `Gagal menyimpan Target` |
| goals.ts | deleteGoal | `Gagal menghapus Target` |
| goals.ts | contributeToGoal (RPC) | `Gagal mencatat setoran` |
| goals.ts | updateGoalStatus | `Gagal menyimpan Target` |
| debts.ts | createDebt (RPC) | `Gagal menyimpan hutang/piutang` |
| debts.ts | updateDebt | `Gagal menyimpan hutang/piutang` |
| debts.ts | deleteDebt (RPC) | `Gagal menghapus hutang/piutang` |
| debts.ts | payDebt (RPC) | `Gagal memproses pembayaran` |
| debts.ts | deleteDebtPayment (RPC) | `Gagal menghapus pembayaran` |
| debts.ts | settleDebt (RPC) | `Gagal memproses pembayaran` |
| debts.ts | reopenDebt (RPC) | `Gagal membuka kembali hutang/piutang` |
| savings.ts | createSavingsAccount (RPC) | `Gagal menyimpan rekening` |
| savings.ts | updateSavingsAccount (category and account) | `Gagal menyimpan rekening` |
| savings.ts | setSavingsAccountArchived | `Gagal memperbarui rekening` |
| savings.ts | deleteSavingsAccount (account and category) | `Gagal menghapus rekening` |
| savings.ts | recordSavingsEntry (RPC) | `Gagal menyimpan transaksi tabungan` |

Add `import { actionFailure } from "@/lib/actions/action-error";` to each file.

- [ ] **Step 2: Verify no raw returns remain**

Run: `Select-String -Path lib/actions/transactions.ts,lib/actions/goals.ts,lib/actions/debts.ts,lib/actions/savings.ts -Pattern "error: error\.message"`
Expected: no matches.

- [ ] **Step 3: Run the narrow tests and typecheck**

Run: `npx vitest run tests/action-errors.test.ts tests/i18n.test.ts && npx tsc --noEmit`
Expected: PASS and no type errors.

- [ ] **Step 4: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 4: SEC-04 — replace raw errors in budgets, categories, incomes, savings rules, profile

**Files:**
- Modify: `lib/actions/budgets.ts`
- Modify: `lib/actions/categories.ts`
- Modify: `lib/actions/incomes.ts`
- Modify: `lib/actions/savings-rules.ts`
- Modify: `lib/actions/profile.ts`

**Interfaces:**
- Consumes: `actionFailure` from Task 2.
- Produces: nothing new.

- [ ] **Step 1: Replace every raw `error.message` return**

| File | Function | Fallback |
|---|---|---|
| budgets.ts | createBudget | `Gagal menyimpan anggaran` |
| budgets.ts | updateBudget | `Gagal menyimpan anggaran` |
| budgets.ts | deleteBudget | `Gagal menghapus anggaran` |
| categories.ts | createCategory | `Gagal menyimpan kategori` |
| categories.ts | updateCategory | `Gagal menyimpan kategori` |
| categories.ts | deleteCategory | `Gagal menghapus kategori` |
| incomes.ts | createMonthlyIncome | `Gagal menyimpan pemasukan` |
| incomes.ts | updateMonthlyIncome | `Gagal menyimpan pemasukan` |
| incomes.ts | deleteMonthlyIncome | `Gagal menghapus pemasukan` |
| incomes.ts | postMonthlyIncome (RPC) | `Gagal memposting pemasukan` |
| savings-rules.ts | createSavingsRule | `Gagal menyimpan aturan tabungan` |
| savings-rules.ts | updateSavingsRule | `Gagal menyimpan aturan tabungan` |
| savings-rules.ts | deleteSavingsRule | `Gagal menghapus aturan tabungan` |
| savings-rules.ts | setSavingsRuleActive | `Gagal memperbarui aturan tabungan` |
| profile.ts | uploadAvatar (upload error) | `Gagal mengunggah foto` |

Leave the already-generic returns in `profile.ts` (`Gagal menyimpan profil`, `Gagal menyimpan foto profil`, `Gagal menyimpan fitur`, …) and the commented `deleteAccount` block untouched.

- [ ] **Step 2: Verify no raw returns remain**

Run: `Select-String -Path lib/actions/budgets.ts,lib/actions/categories.ts,lib/actions/incomes.ts,lib/actions/savings-rules.ts,lib/actions/profile.ts -Pattern "error: .*\.message"`
Expected: only the commented `deleteAccount` lines in `profile.ts` (inside `/* … */`), nothing else.

- [ ] **Step 3: Run the narrow tests and typecheck**

Run: `npx vitest run tests/action-errors.test.ts tests/i18n.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 5: SEC-05 — build OAuth redirects from the configured site URL

**Files:**
- Create: `lib/auth/site-url.ts`
- Modify: `app/auth/callback/route.ts:1-34`
- Modify: `lib/auth/actions.ts:55-78`
- Test: `tests/site-url.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `export function siteBaseUrl(): string` (no trailing slash).

- [ ] **Step 1: Write the failing test**

```ts
// tests/site-url.test.ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { siteBaseUrl } from "@/lib/auth/site-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteBaseUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL and strips trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://planner.example.com///");
    expect(siteBaseUrl()).toBe("https://planner.example.com");
  });

  it("falls back to localhost for local development", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteBaseUrl()).toBe("http://localhost:3000");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/site-url.test.ts`
Expected: FAIL, cannot resolve `@/lib/auth/site-url`.

- [ ] **Step 3: Implement and wire**

```ts
// lib/auth/site-url.ts
const DEFAULT_SITE_URL = "http://localhost:3000";

/** Absolute base URL for server-side redirects, without a trailing slash. */
export function siteBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
}
```

In `app/auth/callback/route.ts`, replace `origin` with `siteBaseUrl()` in both redirects. Remove the destructured `origin` if unused.

In `lib/auth/actions.ts` `signInWithGoogle`, replace the inline `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback` with `${siteBaseUrl()}/auth/callback`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run tests/site-url.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 6: SEC-08 — add HSTS

**Files:**
- Modify: `next.config.ts:5-14`
- Test: `tests/security-headers.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `Strict-Transport-Security: max-age=31536000; includeSubDomains` on every route.

- [ ] **Step 1: Write the failing test**

```ts
// tests/security-headers.test.ts
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

describe("security headers", () => {
  it("sets HSTS on every route", async () => {
    const groups = (await nextConfig.headers?.()) ?? [];
    const headers = groups.flatMap((group) => group.headers);
    expect(headers).toContainEqual({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/security-headers.test.ts`
Expected: FAIL, the header is missing.

- [ ] **Step 3: Add the header**

Append to `securityHeaders` in `next.config.ts`:

```ts
{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
```

Do not add `preload` yet.

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/security-headers.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 7: SEC-03 — verify savings-account ownership on goal writes

**Files:**
- Modify: `lib/actions/helpers.ts` (add `verifySavingsAccount`)
- Modify: `lib/actions/goals.ts` (create and update)
- Test: `tests/goals-actions.test.ts`

**Interfaces:**
- Consumes: `requireUser` and the Supabase client type already in `lib/actions/helpers.ts`.
- Produces:
  - `export type VerifySavingsAccountResult = { ok: true } | { ok: false; error: string }`
  - `export async function verifySavingsAccount(supabase: SupabaseClient, userId: string, accountId: string): Promise<VerifySavingsAccountResult>` — queries `savings_accounts` by `id`, `user_id`, `is_archived = false`; returns `{ ok: false, error: "Rekening tabungan tidak ditemukan" }` when absent.

- [ ] **Step 1: Write the failing test**

```ts
// tests/goals-actions.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/i18n/server", () => ({ getServerLocale: async () => "id" }));

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));

import { createGoal } from "@/lib/actions/goals";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const ACCOUNT_ID = "22222222-2222-4222-8222-222222222222";

function fakeSupabase(account: { data: unknown; error: unknown } | null) {
  const calls: Array<{ table: string; method: string; args: unknown[] }> = [];

  const makeQuery = (table: string) => {
    const query: Record<string, unknown> = {};
    for (const method of ["select", "eq", "neq", "order", "range", "limit"]) {
      query[method] = (...args: unknown[]) => {
        calls.push({ table, method, args });
        return query;
      };
    }
    query.maybeSingle = async () => {
      calls.push({ table, method: "maybeSingle", args: [] });
      return table === "savings_accounts" ? account : { data: { id: "goal-1" }, error: null };
    };
    query.insert = (values: unknown) => {
      calls.push({ table, method: "insert", args: [values] });
      return { error: null };
    };
    return query;
  };

  return {
    calls,
    auth: { getUser: async () => ({ data: { user: { id: USER_ID } } }) },
    from: (table: string) => makeQuery(table),
  };
}

const values = {
  name: "Emergency fund",
  targetAmount: 5_000_000,
  deadline: "",
  savingsAccountId: ACCOUNT_ID,
};

beforeEach(() => {
  createClient.mockReset();
});

describe("goal savings-account ownership", () => {
  it("rejects an account that is not owned by the caller", async () => {
    const supabase = fakeSupabase({ data: null, error: null });
    createClient.mockResolvedValue(supabase);

    await expect(createGoal(values)).resolves.toEqual({
      ok: false,
      error: "Rekening tabungan tidak ditemukan",
    });
    expect(supabase.calls.some((call) => call.table === "savings_goals" && call.method === "insert")).toBe(false);
  });

  it("saves the account when it is owned", async () => {
    const supabase = fakeSupabase({ data: { id: ACCOUNT_ID }, error: null });
    createClient.mockResolvedValue(supabase);

    await expect(createGoal(values)).resolves.toEqual({ ok: true });
    const insert = supabase.calls.find((call) => call.table === "savings_goals" && call.method === "insert");
    expect(insert?.args[0]).toMatchObject({ savings_account_id: ACCOUNT_ID });
  });
});
```

> The `@/lib/i18n/server` mock keeps `server-only` out of the node test. Do not remove it.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/goals-actions.test.ts`
Expected: FAIL, the cross-user case returns `{ ok: true }`.

- [ ] **Step 3: Implement the helper and call it**

In `lib/actions/helpers.ts`:

```ts
export type VerifySavingsAccountResult =
  | { ok: true }
  | { ok: false; error: string };

export async function verifySavingsAccount(
  supabase: SupabaseClient,
  userId: string,
  accountId: string,
): Promise<VerifySavingsAccountResult> {
  const { data, error } = await supabase
    .from("savings_accounts")
    .select("id")
    .eq("id", accountId)
    .eq("user_id", userId)
    .eq("is_archived", false)
    .maybeSingle();

  if (error) return { ok: false, error: "Gagal memverifikasi rekening tabungan" };
  if (!data) return { ok: false, error: "Rekening tabungan tidak ditemukan" };
  return { ok: true };
}
```

In `createGoal` and `updateGoal`, replace the direct `savings_account_id: normalizeId(parsed.data.savingsAccountId)` with:

```ts
const savingsAccountId = normalizeId(parsed.data.savingsAccountId);
if (savingsAccountId) {
  const account = await verifySavingsAccount(supabase, user.id, savingsAccountId);
  if (!account.ok) return account;
}
```

Use `savings_account_id: savingsAccountId` in the payload. Do not add the check when the field is empty.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/goals-actions.test.ts tests/action-errors.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 8: SEC-07 — derive the debt category from the session, not a parameter

**Files:**
- Create: `supabase/migrations/0024_debt_category_uid.sql`
- Modify: `docs/api/smoke.http` (add the new signature checks)

**Interfaces:**
- Consumes: nothing.
- Produces: `public.ensure_debt_category()` with no parameters. The `uuid` overload is removed.

- [ ] **Step 1: Write the migration**

Copy the latest `record_debt` and `pay_debt` bodies verbatim from `supabase/migrations/0017_rename_debt_category.sql:153-230` and `:235-343`. The only change is the two `public.ensure_debt_category(v_uid)` calls, which become `public.ensure_debt_category()`.

```sql
-- supabase/migrations/0024_debt_category_uid.sql
-- Removes the caller-supplied user id from ensure_debt_category. Idempotent.
-- Apply after 0023.

create or replace function public.ensure_debt_category()
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  select id into v_id
  from public.categories
  where user_id = v_uid
    and kind = 'expense'
    and lower(name) in (lower('Hutang/Piutang'), lower('Hutang/Tagihan'))
  order by
    (lower(name) = lower('Hutang/Piutang')) desc,
    is_default desc,
    created_at asc
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  begin
    insert into public.categories (user_id, name, kind, color, is_default)
    values (v_uid, 'Hutang/Piutang', 'expense', '#ef4444', true)
    returning id into v_id;
  exception when unique_violation then
    select id into v_id
    from public.categories
    where user_id = v_uid
      and kind = 'expense'
      and lower(name) = lower('Hutang/Piutang')
    limit 1;
  end;

  return v_id;
end;
$$;

-- Recreate record_debt() and pay_debt() with the no-argument call.
-- (Paste the 0017 bodies here, changing only ensure_debt_category(v_uid).)

drop function if exists public.ensure_debt_category(uuid);

revoke all on function public.ensure_debt_category() from public;
revoke all on function public.ensure_debt_category() from anon;
grant execute on function public.ensure_debt_category() to authenticated;
```

- [ ] **Step 2: Add smoke checks**

In `docs/api/smoke.http`, add a section:

```
### ensure_debt_category derives the caller
# Run with tokenA. Expected: a uuid, then 404 with "function ... (uuid) does not exist".
POST {{baseUrl}}/rest/v1/rpc/ensure_debt_category
apikey: {{apikey}}
Authorization: Bearer {{tokenA}}
Content-Type: application/json

{}

### old signature must be gone
POST {{baseUrl}}/rest/v1/rpc/ensure_debt_category
apikey: {{apikey}}
Authorization: Bearer {{tokenA}}
Content-Type: application/json

{ "p_user_id": "{{userBId}}" }
```

- [ ] **Step 3: Apply and verify**

Apply `0023` and `0024` to the linked Supabase project (SQL editor or `npx supabase db push`). Then in the SQL editor:

```sql
select public.ensure_debt_category();
select public.ensure_debt_category('00000000-0000-0000-0000-000000000000');
```

Expected: the first returns a uuid; the second fails with `function public.ensure_debt_category(uuid) does not exist`.

- [ ] **Step 4: Verify the debt flows**

Create a debt with `cashIn` on, then pay it once from the app. Both should succeed and both transactions should carry the `Hutang/Piutang` category.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 9: SEC-06 + SEC-09 — harden the rate-limit RPC and guarantee cleanup

**Files:**
- Create: `supabase/migrations/0025_rate_limit_hardening.sql`
- Test: `tests/rate-limit-actions.test.ts`

**Interfaces:**
- Consumes: the existing `consume_rate_limit(text, integer, integer)` signature; callers in `lib/rate-limit.ts` and the export/profile/data actions are unchanged.
- Produces: the same signature with an action allow-list, clamped limit/window, and an inline retention delete.

- [ ] **Step 1: Write the failing test**

```ts
// tests/rate-limit-actions.test.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../supabase/migrations/0025_rate_limit_hardening.sql", import.meta.url),
  "utf8",
);

describe("consume_rate_limit hardening", () => {
  it("allows every action the app passes", () => {
    for (const action of ["export", "avatar-upload", "prune-challenge", "prune-data"]) {
      expect(sql).toContain(`'${action}'`);
    }
  });

  it("clamps caller input and cleans old rows", () => {
    expect(sql).toContain("least(");
    expect(sql).toContain("greatest(");
    expect(sql).toContain("delete from public.rate_limits");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/rate-limit-actions.test.ts`
Expected: FAIL, the migration does not exist.

- [ ] **Step 3: Write the migration**

```sql
-- supabase/migrations/0025_rate_limit_hardening.sql
-- Closes SEC-06 and SEC-09: no caller-chosen actions, clamped limits/windows,
-- and a guaranteed retention delete. Idempotent. Apply after 0024.

create or replace function public.consume_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 0), 1), 1000);
  v_window integer := greatest(coalesce(p_window_seconds, 0), 60);
  v_window_start timestamptz;
  v_count integer;
begin
  if v_user is null then
    return false;
  end if;

  -- Every action must be listed here. Add to this list when a new caller lands.
  if p_action is null or p_action not in (
    'export',
    'avatar-upload',
    'prune-challenge',
    'prune-data'
  ) then
    return false;
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  insert into public.rate_limits (user_id, action, window_start, count)
  values (v_user, p_action, v_window_start, 1)
  on conflict (user_id, action, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  delete from public.rate_limits where window_start < now() - interval '2 days';

  return v_count <= v_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
```

Keep the existing `do $cleanup$` pg_cron block at the end of the file, or leave `0010` as is. The inline delete is the guaranteed path.

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/rate-limit-actions.test.ts`
Expected: PASS.

- [ ] **Step 5: Apply and smoke**

Apply `0025`. Then with a user token:

```sql
select public.consume_rate_limit('not-a-real-action', 1, 3600); -- false
```

Call `export` 20 times in one hour and confirm the 21st returns `false`; call it with `p_window_seconds = 1` and confirm rows still land in a 60-second bucket.

- [ ] **Step 6: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 10: SEC-02 — restrict profile column writes

**Files:**
- Create: `supabase/migrations/0026_profile_column_grants.sql`
- Modify: `docs/api/smoke.http` (add the two profile PATCH checks)
- Modify: `TASK.md` (add the maintenance note: new profile columns need a grant)

**Interfaces:**
- Consumes: nothing.
- Produces: table-level `UPDATE` on `public.profiles` revoked from `authenticated`; column-level grants only for the columns the app writes.

- [ ] **Step 1: Write the failing test**

```ts
// tests/profile-grants.test.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../supabase/migrations/0026_profile_column_grants.sql", import.meta.url),
  "utf8",
);

const WRITE_COLUMNS = [
  "display_name",
  "avatar_url",
  "locale",
  "theme",
  "currency",
  "budget_mode",
  "onboarding_completed_at",
  "getting_started_dismissed_at",
  "features",
  "dashboard_layout",
];

describe("profile column grants", () => {
  it("grants exactly the profile columns the app writes", () => {
    const block = sql.match(/grant update \(([\s\S]*?)\) on public\.profiles/)?.[1] ?? "";
    const columns = block.split(",").map((column) => column.trim()).filter(Boolean);
    expect(new Set(columns)).toEqual(new Set(WRITE_COLUMNS));
    expect(sql).toContain("revoke update on public.profiles from authenticated");
  });

  it("keeps every granted column referenced by the write actions", () => {
    const actions =
      readFileSync(new URL("../lib/actions/profile.ts", import.meta.url), "utf8") +
      readFileSync(new URL("../lib/actions/budgets.ts", import.meta.url), "utf8");
    for (const column of WRITE_COLUMNS) {
      expect(actions, column).toContain(column);
    }
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/profile-grants.test.ts`
Expected: FAIL, the migration does not exist.

- [ ] **Step 3: Write the migration**

```sql
-- supabase/migrations/0026_profile_column_grants.sql
-- RLS still restricts rows; these grants restrict columns. A direct PostgREST
-- client can no longer write columns the app does not expose, such as email or
-- created_at. Columns the actions themselves write (features, budget_mode,
-- dashboard_layout) stay writable by their owner; closing that bypass needs
-- server-only writes and is accepted as self-data for now.
-- Apply after 0025.

revoke update on public.profiles from authenticated;

grant update (
  display_name,
  avatar_url,
  locale,
  theme,
  currency,
  budget_mode,
  onboarding_completed_at,
  getting_started_dismissed_at,
  features,
  dashboard_layout
) on public.profiles to authenticated;
```

Do not revoke `select`, `insert`, or `delete`. Do not change `anon` or `service_role`.

- [ ] **Step 4: Add smoke checks**

In `docs/api/smoke.http`:

```
### profile column grant: email is blocked
PATCH {{baseUrl}}/rest/v1/profiles?id=eq.{{userAId}}
apikey: {{apikey}}
Authorization: Bearer {{tokenA}}
Content-Type: application/json
Prefer: return=minimal

{ "email": "blocked@example.com" }

### profile column grant: display_name is allowed
PATCH {{baseUrl}}/rest/v1/profiles?id=eq.{{userAId}}
apikey: {{apikey}}
Authorization: Bearer {{tokenA}}
Content-Type: application/json
Prefer: return=minimal

{ "display_name": "User A" }
```

Expected: the first returns `403` with `42501`; the second returns `204`.

- [ ] **Step 5: Apply and run the profile checklist**

Apply `0026`. With the app open, exercise all twelve writers and confirm each still saves:

`updateProfile` (settings name), `updatePreferences` (locale + theme + currency), `updateLocale` (header menu), `updateTheme` (settings), `uploadAvatar`, `removeAvatar`, `completeOnboarding`, `reopenOnboarding`, `dismissGettingStarted`, `updateBudgetMode`, `setFeatureFlag`, `updateDashboardWidgets`.

This checklist is the backstop for a new action that writes a column missing from the grant list. The test in Step 1 fails when the grant list changes without updating `WRITE_COLUMNS`, which forces a review.

- [ ] **Step 6: Add the maintenance note**

In `TASK.md`, under the security checklist, add: “New `profiles` columns must be added to the `grant update (...)` list in `0026_profile_column_grants.sql` or the settings action will silently fail.”

- [ ] **Step 7: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 11: SEC-11 — refresh the dev dependency advisories

**Files:**
- Modify: `package-lock.json` (and `package.json` if a direct version moves)
- Modify: `package.json` (add `"audit:prod": "npm audit --omit=dev"`)

**Interfaces:**
- Consumes: nothing.
- Produces: `npm audit --omit=dev` reports 0 and the app still builds.

- [ ] **Step 1: Reproduce the advisory set**

Run: `npm audit`
Expected: 10 moderate, all via `shadcn` → `ts-morph` → `minimatch` and `typescript-eslint`.

- [ ] **Step 2: Apply the fix**

Run: `npm audit fix`
Inspect `git diff package-lock.json`. If `npm audit fix` proposes a breaking major bump, run `npm update shadcn typescript-eslint` instead. Do not use `--force`.

- [ ] **Step 3: Verify**

Run: `npm audit --omit=dev` → 0 vulnerabilities.
Run: `npm test` → pass.
Run: `npm run build` → pass.

- [ ] **Step 4: Add the CI guard**

In `package.json` scripts:

```json
"audit:prod": "npm audit --omit=dev"
```

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 12: Final verification and documentation

**Files:**
- Modify: `TASK.md` (security hardening checklist for 2026-11-26)
- Modify: `docs/api/README.md` (login limiter, rate-limit allow-list, profile column grants, new smoke sections)

**Interfaces:**
- Consumes: every earlier task.
- Produces: a green verification run and a documented operational note.

- [ ] **Step 1: Update the docs**

`TASK.md`: add a `## Security hardening (2026-11-26)` section with one checked item per finding and the audit path. Note the two operational rules: new rate-limit actions go in `0025`, new profile columns go in `0026`.

`docs/api/README.md`: document `consume_login_attempt`, the `consume_rate_limit` allow-list, and the profile column grants. Link the new smoke sections.

- [ ] **Step 2: Run the full verification**

Run:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Expected: all four pass. If the build fails because a new Server Action file was added without `"use server"`, fix the file, not the test.

- [ ] **Step 3: Run the manual security smoke**

1. Two-user RLS: repeat the `docs/api/smoke.http` cross-user reads and writes. Expect empty/403, never another user's row.
2. Login limiter: 10 wrong passwords succeed in reaching Supabase, the 11th returns the rate-limited message. Restart the app with `0023` unapplied and confirm login still works (fail open) with a server log.
3. Profile writes: the twelve-writer checklist from Task 10.
4. Exports: `/api/export`, `/api/export/xlsx`, `/api/export/data` return JSON `401` without a session.
5. Headers: `curl -I` the deployed site and confirm CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
6. Callback: `/auth/callback?code=x&next=//evil.example` and `...&next=https://evil.example` both end on `NEXT_PUBLIC_SITE_URL`.

- [ ] **Step 4: Report**

Summarize per-finding status (fixed / deferred), the four migration names, and any verification that needs a live project. Do not commit or push unless the user asks for a release.

---

## Deferred and accepted risks

| ID | Decision | Why |
|---|---|---|
| SEC-10 | Deferred | The prune challenge only guards the caller's own data (`requireUser` + invoker RPC). Fix with an HMAC secret only when account deletion is re-enabled, or store the challenge server-side. |
| SEC-12 | Accepted | `style-src 'unsafe-inline'` is required by chart `style` attributes. `img-src https:` is required for OAuth avatars. `/offline.html` has no user data and no CSP by design. |
| SEC-13 | No code change | `write-excel-file` writes string cells as shared strings; only the explicit `Formula` type emits `<f>`. Re-check if the library major-bumps. |
| SEC-14 | Accepted | Per-user data growth only. Add a coarse mutation limit if hosting cost becomes a concern. |
| SEC-02 (finance rows, features, dashboard_layout, budget_mode) | Partially accepted | This plan blocks profile columns the app never writes (`email`, `created_at`, future columns). Columns the actions themselves write stay writable by their owner, so the Labs gate and action-side validation can be bypassed through PostgREST. Self-data only; the strict-budget and savings guards are likewise server-side. DB-enforced rules are a separate design. |

## Verification matrix

| Finding | Automated check | Manual check |
|---|---|---|
| SEC-01 | `tests/login-limit.test.ts`, `tests/i18n.test.ts` | 11 attempts, fail-open with migration missing |
| SEC-04 | `tests/action-errors.test.ts`, grep for `error.message` | Trigger a duplicate category and a stale RPC, confirm no DB text |
| SEC-03 | `tests/goals-actions.test.ts` | Two-user goal with another account id |
| SEC-05 | `tests/site-url.test.ts` | Callback `next` variants |
| SEC-08 | `tests/security-headers.test.ts` | `curl -I` on the deployment |
| SEC-07 | — | SQL signature check, debt create/pay |
| SEC-06/09 | `tests/rate-limit-actions.test.ts` | 21st export, unknown action |
| SEC-02 | — | `features` PATCH 403, twelve profile writers |
| SEC-11 | `npm audit --omit=dev` | Build and tests |
