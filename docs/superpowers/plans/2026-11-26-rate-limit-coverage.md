# Rate-Limit Coverage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put every authenticated mutation, every amplifying read, and every unbounded event write behind a per-user fixed-window bucket, without changing business logic.

**Architecture:** One new `consume_rate_limit_v2` SQL function with an explicit action allow-list, a typed action constant, a small `enforceRateLimit` helper, and one call at the top of each action after `requireUser()`. The existing `consume_rate_limit` stays for rollback. The v2 name means a code deploy before the migration fails open instead of blocking every write.

**Tech Stack:** Next.js 16 App Router server actions, Supabase Postgres/PostgREST RPC, Zod, Vitest.

**Spec:** the 2026-11-26 security audit (`docs/superpowers/specs/2026-11-26-security-audit.md`) and this turn's inventory. The login limiter (`0023`) and the existing export/avatar/prune limits stay as they are.

## Global Constraints

- Migrations are append-only. `0025` and `0026` are already applied; do not edit them. Add `0027`.
- Keep `security definer`, `set search_path = public`, and the existing revoke/grant block on the limiter function.
- Limits are per authenticated user via `auth.uid()`. They are not an authorization boundary; RLS stays the boundary.
- The limiter fails open when the RPC errors, so a missing migration or counter outage never blocks the user's own data.
- Rate-limit errors use the existing `"Terlalu banyak permintaan. Coba lagi nanti."` message, already in the EN map.
- Every action validates input first, then `requireUser()`, then the limiter, then the business work.
- No new dependency, no proxy-wide limiter, no DB trigger in this plan.
- Do not commit or push without a release request. Task ends are checkpoints.
- Verify with `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build` once at the end.

## Review Focus

1. **Deployment order.** If the code is deployed before `0027`, the v2 RPC is missing and the helper must fail open. It must not turn every write into “too many requests”.
2. **Legitimate fast entry.** A user adding several transactions quickly, or opening the transaction dialog on several months, must stay under the limits. 120/min for finance writes is the floor to preserve.
3. **Preview frequency.** `getBudgetPreviews` runs on dialog open and month change, not on every keystroke. Its bucket must not fire during normal editing.
4. **Log spam.** `recordFeatureEvent` is unbounded today; its bucket must stop a scripted loop while allowing normal Labs use and votes.
5. **Direct PostgREST bypass.** A user can still write tables directly with their own token. The plan documents that these limits cover app traffic and accidental loops, not a hostile owner.

---

## Inventory

Every exported server action and route handler, with the current state and the decision.

| Area | Inputs | Current limit | Decision |
|---|---|---|---|
| Auth | `signInWithPasswordAction` | 10 / 15 min (0023) | keep |
| Auth | `signInWithGoogle`, `signOut` | none | not needed (redirect / no data write) |
| Export | CSV, XLSX, JSON GET routes | 20 / hour | keep |
| Avatar | `uploadAvatar` | 10 / hour | keep |
| Prune | `createPruneChallenge`, `pruneFinancialData` | 10/hour, 3/hour | keep |
| Transactions | `createTransaction`, `updateTransaction`, `deleteTransaction` | none | `finance-write` |
| Goals | `createGoal`, `updateGoal`, `deleteGoal`, `contributeToGoal`, `updateGoalStatus` | none | `finance-write` |
| Debts | `createDebt`, `updateDebt`, `deleteDebt`, `payDebt`, `deleteDebtPayment`, `settleDebt`, `reopenDebt` | none | `finance-write` |
| Savings accounts | `createSavingsAccount`, `updateSavingsAccount`, `setSavingsAccountArchived`, `deleteSavingsAccount`, `recordSavingsEntry` | none | `finance-write` |
| Savings rules | `createSavingsRule`, `updateSavingsRule`, `deleteSavingsRule`, `setSavingsRuleActive` | none | `finance-write` |
| Savings rules | `settleSavingsRuleAction` | none | `savings-settle` |
| Budgets | `createBudget`, `updateBudget`, `deleteBudget`, `updateBudgetMode` | none | `finance-write` |
| Budgets | `getBudgetPreviews` | none | `finance-read` |
| Categories | `createCategory`, `updateCategory`, `deleteCategory` | none | `finance-write` |
| Incomes | `createMonthlyIncome`, `updateMonthlyIncome`, `deleteMonthlyIncome` | none | `finance-write` |
| Incomes | `postMonthlyIncome` | none | `income-post` |
| Incomes | `revalidatePostedIncomes` | none | `finance-read` |
| Profile | `updateProfile`, `updatePreferences`, `updateLocale`, `updateTheme`, `removeAvatar`, `completeOnboarding`, `reopenOnboarding`, `dismissGettingStarted`, `setFeatureFlag`, `updateDashboardWidgets` | none | `profile-write` |
| Labs | `recordFeatureEvent` | none | `feature-event` for beacons, `feature-vote` for votes |
| Notifications | `markNotificationRead`, `markAllNotificationsRead`, `updateNotificationPreferences` | none | `notification-write` |
| Data | `deleteAccount` | returns “disabled” | no limit |
| Helpers | `requireUser`, `verifyCategoryKind`, `verifySavingsAccount` | not actions | no limit |

No custom `POST` route handler exists. `components/history/export-download-button.tsx` fetches the export `GET`; that route is already limited.

### Buckets and limits

| Bucket | Covers | Limit | Window |
|---|---|---|---|
| `finance-write` | 34 create/update/delete actions across transactions, goals, debts, savings, rules, budgets, categories, incomes | 120 | 60 s |
| `finance-read` | `getBudgetPreviews`, `revalidatePostedIncomes` | 120 | 60 s |
| `profile-write` | 10 profile and settings writers | 60 | 60 s |
| `feature-event` | `recordFeatureEvent` beacons | 60 | 3600 s |
| `feature-vote` | `recordFeatureEvent` votes | 60 | 3600 s |
| `notification-write` | 3 notification writers | 120 | 60 s |
| `income-post` | `postMonthlyIncome` | 10 | 3600 s |
| `savings-settle` | `settleSavingsRuleAction` | 30 | 3600 s |
| `export` | existing | 20 | 3600 s |
| `avatar-upload` | existing | 10 | 3600 s |
| `prune-challenge` | existing | 10 | 3600 s |
| `prune-data` | existing | 3 | 3600 s |
| `login` | existing `consume_login_attempt` | 10 | 900 s |

Why these: a global finance bucket stops runaway loops and scripted row growth while allowing two writes per second, enough for fast manual entry. `deleteCategory` and `payDebt` are heavier than a single insert but share the bucket as a cost ceiling. `postMonthlyIncome` and `settleSavingsRuleAction` are hourly because they materialise or settle several rows. `recordFeatureEvent` is hourly because it is only used for Labs use and votes.

### Not doing

- **Proxy-wide POST limit.** It adds a database round trip to every POST and cannot distinguish a cheap preference write from `deleteCategory`. The action-level buckets are precise and cheap enough.
- **Database triggers / PostgREST enforcement.** A user can bypass app limits with their own token. RLS still prevents cross-tenant access. A trigger-based limiter is a separate design if strict enforcement is ever needed.
- **Limiting `signOut` or `signInWithGoogle`.** No user data write and no amplification.

---

## Tasks

### Task 1: Typed action list and v2 RPC wrapper

**Files:**
- Create: `lib/rate-limit-actions.ts`
- Modify: `lib/rate-limit.ts`
- Test: `tests/rate-limit-actions.test.ts` (extend)

**Interfaces:**
- Produces: `RATE_LIMIT_ACTIONS` (readonly tuple) and `RateLimitAction = (typeof RATE_LIMIT_ACTIONS)[number]`.
- Changes `consumeRateLimit(client, action, limit, windowSeconds)` to accept `RateLimitAction` and call `consume_rate_limit_v2`.

- [ ] **Step 1: Add the constant**

```ts
// lib/rate-limit-actions.ts
export const RATE_LIMIT_ACTIONS = [
  "export",
  "avatar-upload",
  "prune-challenge",
  "prune-data",
  "finance-write",
  "finance-read",
  "profile-write",
  "feature-event",
  "notification-write",
  "income-post",
  "savings-settle",
] as const;

export type RateLimitAction = (typeof RATE_LIMIT_ACTIONS)[number];
```

- [ ] **Step 2: Switch the wrapper to the v2 RPC**

In `lib/rate-limit.ts`, import the type, type the `action` parameter, and call `consume_rate_limit_v2`. Keep the fail-open behavior and the `retryAfter` value.

- [ ] **Step 3: Extend the SQL sync test to the new migration**

Update `tests/rate-limit-actions.test.ts` to find the latest `supabase/migrations/*rate_limit*.sql` file by sorting and taking the last. Assert:
- the SQL allow-list equals `[...RATE_LIMIT_ACTIONS]` after sorting;
- the function name is `consume_rate_limit_v2`;
- the signature, `security definer`, `search_path`, and grants are unchanged;
- the clamp and retention statements are present;
- the caller scan looks for both `consumeRateLimit(` and `enforceRateLimit(` literal action names.

The test will fail until Task 2 adds the migration and Tasks 4–7 add the callers. That is the intended RED.

---

### Task 2: Add the v2 migration

**Files:**
- Create: `supabase/migrations/0027_rate_limit_coverage.sql`

**Interfaces:**
- Produces: `public.consume_rate_limit_v2(text, integer, integer) returns boolean`, granted to `authenticated` only.

- [ ] **Step 1: Copy the 0025 body and rename the function**

Use the same clamps (`least(greatest(coalesce(p_limit, 0), 1), 1000)`, `greatest(coalesce(p_window_seconds, 0), 60)`), the same fixed-window insert, and the same 2-day retention delete. Replace the four-action allow-list with the eleven actions from `RATE_LIMIT_ACTIONS`.

```sql
-- supabase/migrations/0027_rate_limit_coverage.sql
-- Adds the coverage buckets. The old consume_rate_limit stays for rollback.
-- Apply after 0026.

create or replace function public.consume_rate_limit_v2(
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

  if p_action is null or p_action not in (
    'export', 'avatar-upload', 'prune-challenge', 'prune-data',
    'finance-write', 'finance-read', 'profile-write', 'feature-event',
    'notification-write', 'income-post', 'savings-settle'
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

revoke all on function public.consume_rate_limit_v2(text, integer, integer) from public;
revoke all on function public.consume_rate_limit_v2(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit_v2(text, integer, integer) to authenticated;
```

- [ ] **Step 2: Run the SQL sync test**

Run: `npx vitest run tests/rate-limit-actions.test.ts`
Expected: PASS.

- [ ] **Step 3: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 3: Add the action helper and its test

**Files:**
- Create: `lib/actions/rate-limit.ts`
- Test: `tests/rate-limit-helper.test.ts`

**Interfaces:**
- Consumes: `consumeRateLimit`, `RateLimitAction`.
- Produces: `enforceRateLimit(client, action, limit, windowSeconds): Promise<{ ok: true } | { ok: false; error: string }>`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/rate-limit-helper.test.ts
import { describe, expect, it, vi } from "vitest";
import { enforceRateLimit } from "@/lib/actions/rate-limit";

type Client = Parameters<typeof enforceRateLimit>[0];

function fakeClient(result: { data: boolean | null; error: { message: string } | null }) {
  return { rpc: vi.fn().mockResolvedValue(result) } as unknown as Client;
}

describe("enforceRateLimit", () => {
  it("passes when the counter is under the limit", async () => {
    await expect(
      enforceRateLimit(fakeClient({ data: true, error: null }), "finance-write", 120, 60),
    ).resolves.toEqual({ ok: true });
  });

  it("returns the shared bilingual message when over the limit", async () => {
    await expect(
      enforceRateLimit(fakeClient({ data: false, error: null }), "finance-write", 120, 60),
    ).resolves.toEqual({ ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." });
  });

  it("fails open when the RPC errors", async () => {
    await expect(
      enforceRateLimit(
        fakeClient({ data: null, error: { message: "function does not exist" } }),
        "finance-write",
        120,
        60,
      ),
    ).resolves.toEqual({ ok: true });
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/rate-limit-helper.test.ts`
Expected: FAIL, cannot resolve `@/lib/actions/rate-limit`.

- [ ] **Step 3: Implement the helper**

```ts
import type { createClient } from "@/lib/supabase/server";
import { consumeRateLimit, type RateLimitAction } from "@/lib/rate-limit";

type Client = Awaited<ReturnType<typeof createClient>>;

export type RateLimitGate = { ok: true } | { ok: false; error: string };

export async function enforceRateLimit(
  client: Client,
  action: RateLimitAction,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitGate> {
  const result = await consumeRateLimit(client, action, limit, windowSeconds);
  if (result.ok) return { ok: true };
  return { ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/rate-limit-helper.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 4: Instrument transactions and goals

**Files:**
- Modify: `lib/actions/transactions.ts` (3 actions)
- Modify: `lib/actions/goals.ts` (5 actions)
- Test: `tests/rate-limit-coverage.test.ts` (create)

**Interfaces:**
- Consumes: `enforceRateLimit`.
- Produces: the coverage count map that later tasks extend.

- [ ] **Step 1: Write the failing coverage test**

```ts
// tests/rate-limit-coverage.test.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const EXPECTED: Record<string, number> = {
  "transactions.ts": 3,
  "goals.ts": 5,
};

describe("rate-limit coverage", () => {
  for (const [file, count] of Object.entries(EXPECTED)) {
    it(`limits every action in ${file}`, () => {
      const source = readFileSync(
        new URL(`../lib/actions/${file}`, import.meta.url),
        "utf8",
      );
      expect(source.match(/enforceRateLimit\(/g)?.length ?? 0).toBe(count);
    });
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/rate-limit-coverage.test.ts`
Expected: FAIL, 0 calls in both files.

- [ ] **Step 3: Add the guard to each action**

Import `enforceRateLimit`, then place this immediately after `requireUser()` and before the first business read or write:

```ts
const limit = await enforceRateLimit(supabase, "finance-write", 120, 60);
if (!limit.ok) return limit;
```

Apply to every exported action in the two files: `createTransaction`, `updateTransaction`, `deleteTransaction`; `createGoal`, `updateGoal`, `deleteGoal`, `contributeToGoal`, `updateGoalStatus`.

- [ ] **Step 4: Run the coverage test and typecheck**

Run: `npx vitest run tests/rate-limit-coverage.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 5: Instrument debts and savings

**Files:**
- Modify: `lib/actions/debts.ts` (7 actions)
- Modify: `lib/actions/savings.ts` (5 actions)
- Test: `tests/rate-limit-coverage.test.ts` (extend)

- [ ] **Step 1: Extend the coverage map and run it (RED)**

Add `"debts.ts": 7` and `"savings.ts": 5` to `EXPECTED`.

Run: `npx vitest run tests/rate-limit-coverage.test.ts`
Expected: FAIL for the two new files.

- [ ] **Step 2: Add the guard to every action**

Use the same `finance-write` 120/60 guard after `requireUser()` in `createDebt`, `updateDebt`, `deleteDebt`, `payDebt`, `deleteDebtPayment`, `settleDebt`, `reopenDebt`; and in `createSavingsAccount`, `updateSavingsAccount`, `setSavingsAccountArchived`, `deleteSavingsAccount`, `recordSavingsEntry`.

- [ ] **Step 3: Run the coverage test and typecheck**

Run: `npx vitest run tests/rate-limit-coverage.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 6: Instrument rules, budgets, categories, and incomes

**Files:**
- Modify: `lib/actions/savings-rules.ts` (5 actions)
- Modify: `lib/actions/budgets.ts` (5 actions)
- Modify: `lib/actions/categories.ts` (3 actions)
- Modify: `lib/actions/incomes.ts` (5 actions)
- Test: `tests/rate-limit-coverage.test.ts` (extend)

- [ ] **Step 1: Extend the coverage map and run it (RED)**

Add:

```ts
"savings-rules.ts": 5,
"budgets.ts": 5,
"categories.ts": 3,
"incomes.ts": 5,
```

Run: `npx vitest run tests/rate-limit-coverage.test.ts`
Expected: FAIL for the new files.

- [ ] **Step 2: Add the guards**

| File | Action | Bucket | Limit/window |
|---|---|---|---|
| savings-rules.ts | create/update/delete/activate | `finance-write` | 120/60 |
| savings-rules.ts | `settleSavingsRuleAction` | `savings-settle` | 30/3600 |
| budgets.ts | create/update/delete/update mode | `finance-write` | 120/60 |
| budgets.ts | `getBudgetPreviews` | `finance-read` | 120/60 |
| categories.ts | create/update/delete | `finance-write` | 120/60 |
| incomes.ts | create/update/delete | `finance-write` | 120/60 |
| incomes.ts | `postMonthlyIncome` | `income-post` | 10/3600 |
| incomes.ts | `revalidatePostedIncomes` | `finance-read` | 120/60 |

Place each guard after `requireUser()`. For `getBudgetPreviews`, place it before `getProfile` so a spam call does not read the profile. For `postMonthlyIncome`, place it before the RPC. For `revalidatePostedIncomes`, place it before `revalidatePath`.

- [ ] **Step 3: Run the coverage test and typecheck**

Run: `npx vitest run tests/rate-limit-coverage.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 7: Instrument profile, Labs, and notifications

**Files:**
- Modify: `lib/actions/profile.ts` (12 gated calls; `uploadAvatar` stays on v1)
- Modify: `lib/actions/notifications.ts` (3 actions)
- Test: `tests/rate-limit-coverage.test.ts` (extend)

- [ ] **Step 1: Extend the coverage map and run it (RED)**

Add `"profile.ts": 12` and `"notifications.ts": 3`.

Run: `npx vitest run tests/rate-limit-coverage.test.ts`
Expected: FAIL.

- [ ] **Step 2: Add the guards**

| File | Actions | Bucket | Limit/window |
|---|---|---|---|
| profile.ts | `updateProfile`, `updatePreferences`, `updateLocale`, `updateTheme`, `removeAvatar`, `completeOnboarding`, `reopenOnboarding`, `dismissGettingStarted`, `setFeatureFlag`, `updateDashboardWidgets` | `profile-write` | 60/60 |
| profile.ts | `recordFeatureEvent` beacons | `feature-event` | 60/3600 |
| profile.ts | `recordFeatureEvent` votes | `feature-vote` | 60/3600 |
| notifications.ts | all three | `notification-write` | 120/60 |

Do not change `uploadAvatar` (it keeps its dedicated `avatar-upload` limit) or the disabled `deleteAccount` stub.

- [ ] **Step 3: Run the coverage test and typecheck**

Run: `npx vitest run tests/rate-limit-coverage.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

### Task 8: Update the SQL sync test, docs, and verification

**Files:**
- Modify: `tests/rate-limit-actions.test.ts`
- Modify: `TASK.md`
- Modify: `docs/api/README.md`
- Modify: `docs/api/smoke.http`

- [ ] **Step 1: Confirm the sync test reads the latest limiter**

Check that `tests/rate-limit-actions.test.ts` scans the latest `*rate_limit*.sql` and both helper names. If Task 1 already did this, no change is needed; do not weaken the assertions.

- [ ] **Step 2: Document the new buckets**

`TASK.md` and `docs/api/README.md`: add the bucket table, the deployment note (apply `0027` before or with the deploy; v2 fails open if missing), and the rule that a new action must be added to `RATE_LIMIT_ACTIONS` and a new migration that redefines `consume_rate_limit_v2` with the new list. Do not tell maintainers to edit `0027` after it is applied.

`docs/api/smoke.http`: add a SQL check:

```sql
select public.consume_rate_limit_v2('finance-write', 1, 60); -- true
select public.consume_rate_limit_v2('finance-write', 1, 60); -- false
select public.consume_rate_limit_v2('not-a-real-action', 1, 60); -- false, no row
```

- [ ] **Step 3: Run the full verification**

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Expected: all four pass.

- [ ] **Step 4: Live smoke**

Apply `0027` to the linked project. With a user token, call a new action past its limit and confirm the app shows the bilingual rate-limit message. Confirm the export, avatar, prune, and login limits still work. Restart with `0027` unapplied and confirm a new action still succeeds (fail open).

- [ ] **Step 5: Checkpoint**

Run `git diff --stat`. Do not commit unless a release was requested.

---

## Verification Matrix

| Bucket | Automated | Manual |
|---|---|---|
| `finance-write` | coverage count 34 calls; helper test | Add transactions past 120/min, confirm message |
| `finance-read` | coverage count 2 | Open the transaction dialog across months, confirm no limit |
| `profile-write` | coverage count 10 | Toggle locale/theme past 60/min |
| `feature-event` | coverage count 2 (beacon + vote branches) | Vote/use a lab past 60/hour |
| `notification-write` | coverage count 3 | Mark notifications repeatedly |
| `income-post` | coverage count 1 | Post incomes 11 times in an hour |
| `savings-settle` | coverage count 1 | Settle rules 31 times in an hour |
| SQL allow-list | sync test vs `RATE_LIMIT_ACTIONS` | `consume_rate_limit_v2` unknown action returns false |
| Deployment safety | helper fail-open test | Unapplied migration keeps writes working |
