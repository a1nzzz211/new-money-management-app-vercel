# Security Audit — Ainzz's Planner

| | |
|---|---|
| **Target** | `money-tracker-new` (Next.js 16 App Router + TypeScript + Supabase) |
| **Commit** | `1b743e5` (`chore(skills): install the modern web guidance skill`) |
| **Date** | 2026-11-26 |
| **Method** | Static review of all server actions, route handlers, auth, storage, export, CSP/proxy, and 22 SQL migrations; dependency audit; header review |
| **Result** | **0 critical, 0 high, 1 medium** (SEC-01), 9 low, 4 informational, plus 10 moderate dev-only dependency advisories |

> This was a code-level review. Live RLS behavior was not exercised with two real Supabase users, and the deployed response headers were not probed. Those checks are listed in **Verification still required**.

---

## Executive summary

The security posture is strong for a single-tenant-per-user finance app. The core boundaries are correctly placed:

- Every table with user data has Row Level Security with per-user `select` / `insert` / `update` / `delete` policies.
- All views (`monthly_summary`, `savings_account_balances`) use `security_invoker = true`.
- Every server action begins with `requireUser()` and every mutation re-scopes by `user_id` even though RLS already applies.
- The service-role key is confined to `lib/supabase/admin.ts` (`server-only`) and the deletion path is currently disabled.
- Auth cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production; the browser Supabase client is unused.
- CSV export has a working formula-injection guard; XLSX strings are written as typed strings, not formulas.
- Avatar uploads sniff magic bytes, enforce a 2 MB cap, the bucket is private, and storage RLS is scoped to `{auth.uid()}/*`.
- OAuth redirects go through `safeRedirectPath()`; there is no `dangerouslySetInnerHTML`, no string-built SQL, and no `eval`.

No cross-tenant read/write primitive was found. The medium and low findings are hardening gaps: a brute-force surface on password login, error-message disclosure, two object-reference checks that rely on RLS, a caller-parameterised rate-limit RPC, and a few header/config improvements.

Recommended fix order:

1. Add `Strict-Transport-Security` and derive OAuth redirects from `NEXT_PUBLIC_SITE_URL` (SEC-05, SEC-08).
2. Stop returning raw Supabase error messages to clients (SEC-04).
3. Rate-limit password sign-in (SEC-01).
4. Harden `consume_rate_limit` and `ensure_debt_category` (SEC-06, SEC-07).
5. Add the savings-account ownership check on goal create/update (SEC-03).
6. Pin dependency updates in CI (`npm audit --omit=dev`) (SEC-11).

---

## Findings

### SEC-01 — Medium — Password sign-in has no application-level rate limit or lockout

**Location:** `lib/auth/actions.ts:20-53`

`signInWithPasswordAction` validates input, calls `supabase.auth.signInWithPassword`, and returns a generic error. It never calls `consumeRateLimit`, and there is no per-email or per-IP throttle or lockout.

**Why it matters:** Supabase Auth applies its own project/IP limits, but those are coarse and shared by the serverless egress. Preview deployments explicitly enable this path (`NEXT_PUBLIC_AUTH_MODE=password`, `lib/auth/password-login.ts:6-16`), and preview URLs are often reachable by anyone with the link. If a preview DB holds real accounts or weak test passwords, credential stuffing is unthrottled at the app layer.

**Fix:** Add an unauthenticated limiter keyed by IP + normalised email (a separate `consume_auth_attempt` RPC or Upstash/Redis), return `429` after N attempts, and log failures server-side. Keep the generic `invalid` response so accounts cannot be enumerated.

```ts
// before signInWithPassword
const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
const gate = await consumeLoginAttempt(email, ip);
if (!gate.ok) return { ok: false, error: "rate_limited" };
```

**Verification:** After the fix, 10 rapid wrong-password attempts from one IP should be rejected with a retry window, while a correct password still works.

---

### SEC-02 — Low — Direct PostgREST writes bypass server-action validation and business guards

**Location:** `supabase/migrations/0001_init.sql:150-151` (profiles update policy), plus table policies for `transactions`, `budgets`, `savings_goals`, `categories`

RLS isolates users correctly, but it is the *only* boundary. Any signed-in user can read their session JWT from the browser (HttpOnly stops JS, not devtools), then call PostgREST directly with the public anon key. That bypasses every rule implemented only in server actions:

- Set `profiles.features` to enable Labs flags without `setFeatureFlag()`.
- Insert a `transactions` row that violates the strict-budget or savings cash-flow guards.
- Change `categories.kind` even when the category is already used.
- Move `savings_goals.status` straight to `achieved` or back to `active`.

**Impact:** Self-data integrity only. No cross-user access, no privilege escalation (retired feature keys stay off because `isFeatureEnabled` checks the registry). Still worth documenting, because code comments imply the actions are the guard for these invariants.

**Fix (choose one):**
- Move the sensitive invariants into `security definer`/`invoker` RPCs and drop direct column grants (`grant update (display_name, locale, theme, currency) on profiles to authenticated`), or
- Add DB triggers that enforce the same transitions, or
- Explicitly accept it as product behaviour and note it in the threat model.

Column-level grants are the cheapest option for `profiles`:

```sql
revoke update on public.profiles from authenticated;
grant update (display_name, locale, theme, currency, avatar_url,
              onboarding_completed_at, getting_started_dismissed_at,
              budget_mode, notification pref columns, dashboard_layout)
  on public.profiles to authenticated;
```

(Feature writes should then go through an RPC that rejects non-`labs` keys.)

---

### SEC-03 — Low — Goal create/update does not verify savings-account ownership

**Location:** `lib/actions/goals.ts:44` and `lib/actions/goals.ts:81` (`savings_account_id: normalizeId(...)`), schema at `lib/validation.ts:179`

`createGoal` and `updateGoal` store any UUID supplied as `savingsAccountId`. There is no ownership check and no RLS predicate tying `savings_goals.savings_account_id` to an account owned by the caller. `contributeToGoal` is safe because `contribute_to_goal()` re-checks `where id = p_account_id and user_id = v_uid` (`supabase/migrations/0005_product_feedback.sql:929-943`), but the goal row itself can still point at another tenant's account.

**Impact:** BOLA defence-in-depth gap. Reads join through RLS, so the foreign account name/balance is not exposed, and contribution fails at the RPC. The association still records a cross-tenant object reference and can produce confusing/incorrect UI if a future query joins without RLS.

**Fix:** Resolve the account before writing, exactly like `createTransaction` does:

```ts
if (parsed.data.savingsAccountId) {
  const { data: account } = await supabase
    .from("savings_accounts")
    .select("id")
    .eq("id", parsed.data.savingsAccountId)
    .eq("user_id", user.id)
    .eq("is_archived", false)
    .maybeSingle();
  if (!account) return { ok: false, error: "Rekening tabungan tidak ditemukan" };
}
```

Optionally add a composite FK `(user_id, savings_account_id)` → `savings_accounts(user_id, id)` so the database enforces it.

---

### SEC-04 — Low — Raw Supabase/Postgres error messages returned to clients

**Location (examples):**
`lib/actions/transactions.ts:241,442,457` · `lib/actions/debts.ts:53,134,150,190,210,258,275` · `lib/actions/goals.ts:51,89,115,197,273` · `lib/actions/savings.ts:53,108,124,150,221,231,288` · `lib/actions/incomes.ts:75,135,161,193` · `lib/actions/budgets.ts:182,244,301` · `lib/actions/savings-rules.ts:138,213,236,302` · `lib/actions/profile.ts:272,282` · `lib/actions/categories.ts:61,160`

Many failure paths return `error.message` verbatim. PostgREST/Postgres messages can disclose constraint names, column names, function names, and occasionally query fragments.

**Fix:** Map known codes to the existing dictionary messages (`lib/i18n/action-errors.ts`) and log the detail server-side:

```ts
if (error) {
  console.error("createTransaction failed", { code: error.code, message: error.message });
  return { ok: false, error: "Gagal menyimpan transaksi" };
}
```

**Note:** This is also a UX/dictionary gap — raw English DB text bypasses the bilingual `localizeActionError()` path.

---

### SEC-05 — Low — OAuth callback builds redirects from the request `origin`

**Location:** `app/auth/callback/route.ts:20,33`

```ts
const response = NextResponse.redirect(new URL(next, origin));
...
return NextResponse.redirect(`${origin}/login?error=auth`);
```

`origin` comes from `new URL(request.url)`, which derives from the incoming `Host` header. Behind a proxy/CDN that forwards untrusted `Host`, a request with `Host: attacker.example` produces a redirect to `https://attacker.example/...`. `safeRedirectPath()` correctly blocks absolute/`//` paths, so this is host-poisoning rather than a classic `?next=https://evil` redirect, but it is still an off-site redirect primitive.

**Fix:** Use the configured site URL, not the request host:

```ts
const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
return NextResponse.redirect(new URL(next, base));
```

Vercel normalises Host, so real-world exposure is low; the fix is still one line and removes the class of bug.

---

### SEC-06 — Low — `consume_rate_limit` accepts caller-controlled action, limit, and window

**Location:** `supabase/migrations/0010_rate_limits.sql:27-67`

The RPC is `security definer`, granted to `authenticated`, and takes `p_action`, `p_limit`, `p_window_seconds` from the caller. A signed-in user can call it directly:

```
POST /rest/v1/rpc/consume_rate_limit
{"p_action":"<random-64-char>","p_limit":1,"p_window_seconds":1}
```

Each distinct `(action, window_start)` pair inserts a row. Because `action` is arbitrary text (≤64 chars) and the window is caller-chosen, an authenticated user can grow `public.rate_limits` without bound. Cleanup only runs if `pg_cron` exists (`0010_rate_limits.sql:72-82`), so on projects without it the table grows forever.

The app's own limits are not bypassable (the route always passes fixed values and the function only increments), so this is resource abuse, not a quota escape.

**Fix:**
- Replace the free-form parameters with a server-owned config table / enum of known actions, or
- Keep the signature but clamp inside the function (`p_limit := least(p_limit, 100)`, `p_window_seconds := greatest(p_window_seconds, 60)`), and
- Guarantee cleanup (pg_cron job or a delete-on-insert policy), or move the limiter to Redis.

---

### SEC-07 — Low — `ensure_debt_category(uuid)` exposes an arbitrary user-id parameter

**Location:** `supabase/migrations/0017_rename_debt_category.sql:25-69`

The function is `security invoker` and RLS prevents cross-tenant writes, so this is not exploitable today. But it is granted to `authenticated` and accepts `p_user_id uuid`; a caller can probe whether another user id has a debt category (the select is RLS-filtered, so it returns null rather than data) and the parameter invites future misuse if the function is ever switched to `security definer`.

**Fix:** Drop the parameter and derive the id from `auth.uid()`:

```sql
create or replace function public.ensure_debt_category()
returns uuid ... v_uid uuid := auth.uid();
```

Update `record_debt()`/`pay_debt()` call sites (same migration) accordingly, and revoke the old signature.

---

### SEC-08 — Low — Missing `Strict-Transport-Security`

**Location:** `next.config.ts:5-14`

`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` are set, and CSP is per-request in `proxy.ts`. HSTS is absent, so the first request can still be downgraded to HTTP.

**Fix:**

```ts
{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
```

Only add `preload` after confirming every subdomain is HTTPS-only.

---

### SEC-09 — Low — Rate-limit table cleanup depends on `pg_cron`

**Location:** `supabase/migrations/0010_rate_limits.sql:72-82`

The `do $cleanup$` block is a no-op when `pg_cron` is not installed. Combined with SEC-06, an authenticated user can create unbounded rows.

**Fix:** Schedule the delete from the Supabase dashboard, or add a retention trigger, and document the dependency in `TASK.md`. If `pg_cron` is not part of the project, drop the conditional block so the gap is visible.

---

### SEC-10 — Low — Prune confirmation cookie is unsigned and client-forgeable

**Location:** `lib/actions/data.ts:35-69` and `109-124`

The typed confirmation code is stored as plain JSON in `prune-data-challenge`:

```ts
JSON.stringify({ code, userId: user.id, expiresAt: ... })
```

A client that can set cookies on the app origin (XSS, sibling-subdomain cookie injection) can forge a matching code and skip the "type the code" friction. The action still calls `requireUser()` and `prune_financial_data()` is `security invoker` scoped to `auth.uid()`, so no other user's data can be deleted.

**Fix (optional):** sign the payload (HMAC with a server secret) or store the challenge server-side keyed by user id. Treat this as an accidental-deletion guard, not an auth boundary, and say so in the comment.

---

### SEC-11 — Informational — Dependency audit: 10 moderate, all dev-only

`npm audit` (all dependencies):

| Package | Severity | Scope | Advisory |
|---|---|---|---|
| `minimatch` 7–11 | moderate | dev (transitive via `@ts-morph/common`, `@typescript-eslint/typescript-estree`) | GHSA-g3hv-75wg-m249 (DoS via globparts amplification) |
| `@typescript-eslint/*`, `typescript-eslint` | moderate | dev | transitive |
| `ts-morph`, `@ts-morph/common` | moderate | dev | transitive |
| `shadcn` | moderate | dev | transitive |

`npm audit --omit=dev` reports **0 vulnerabilities** across 71 production dependencies. The advisories are build/lint-time only (a crafted glob pattern DoS) and do not ship to the browser or server runtime.

**Action:** `npm update` / bump `shadcn` and `typescript-eslint` in a maintenance commit; add `npm audit --omit=dev` to CI so production-only regressions are caught. Do not block releases on the dev advisories alone.

---

### SEC-12 — Informational — Accepted CSP trade-offs

**Location:** `proxy.ts:22-42`

- `style-src 'self' 'unsafe-inline'` is required by dynamic chart/progress-bar `style` attributes. Documented in code; acceptable.
- `img-src 'self' blob: data: https:` permits any HTTPS image. This is needed for Google OAuth avatars; it also means a profile `avatar_url` pointing at a third-party host becomes a tracking pixel. `resolveAvatarUrl()` already restricts stored values to HTTPS or a signed storage path, and `isAbsoluteUrl()` rejects `javascript:`/`http:`. Consider an allow-list for known Google avatar hosts if you want to tighten it.
- `/offline.html` is excluded from the matcher and runs its own inline language script. It holds no user data and makes no requests. Documented in `proxy.ts:127-133`; acceptable.

---

### SEC-13 — Informational — XLSX export does not share the CSV formula guard

**Location:** `lib/export-xlsx.ts:108-117` vs `lib/csv.ts:7-23`

CSV cells beginning with `=`, `+`, `-`, `@` are prefixed with `'`. XLSX writes user text through `write-excel-file`, which has a distinct `Formula` cell type; plain strings are serialised as shared strings, so `=HYPERLINK(...)` in a category name is not evaluated. I verified this in `node_modules/write-excel-file/modules/xlsx/files/sheet.xml/cell.js` (only `type === Formula` emits `<f>`).

**Action:** Keep a regression test that exports a category named `=1+1` and asserts the workbook cell is a string. If the library ever changes its string handling, apply the same `escapeCsvCell`-style prefix before writing. No change required today.

---

### SEC-14 — Informational — Unbounded self-service writes and event logs

`recordFeatureEvent` (`lib/actions/profile.ts:578-629`) inserts up to 500 chars per call with no rate limit or per-key quota, and most finance mutations are also uncapped. This lets an authenticated user grow their own data (and `feature_events`) freely.

**Action:** Add a coarse per-user mutation limit if cost/abuse becomes a concern; otherwise document it as accepted for a personal finance app.

---

## Verified controls (evidence)

| Control | Evidence |
|---|---|
| Auth gate on dashboard | `proxy.ts:110-114` redirects unauthenticated users; `app/(dashboard)/layout.tsx:20-22` re-checks |
| API routes authenticate themselves | `app/api/export/route.ts:24-34`, `xlsx/route.ts:21-31`, `data/route.ts:32-39` return JSON 401 |
| Identity from session, never body | `lib/actions/helpers.ts:13-27` (`supabase.auth.getUser()`) |
| Every mutation scoped by `user_id` | e.g. `transactions.ts:438-439`, `goals.ts:83-84`, `debts.ts:130-131`, `categories.ts:153-154` |
| Category ownership + kind | `lib/actions/helpers.ts:37-71` (`verifyCategoryKind`) |
| Goal ownership + active status before contribution | `goals.ts:142-162`; re-checked in `contribute_to_goal()` (`0005:913-923`) |
| Debt actions scoped by caller | RPCs use `auth.uid()` + `user_id = v_uid` (`0014:47-50`, `0017:166-205`, `0007:60+`) |
| Atomic multi-row writes | RPCs for debt, savings entries, savings-funded expenses, goal contributions, auto-savings; all `security invoker` and user-scoped |
| Zod validation at every action boundary | `lib/validation.ts` (UUIDs, enum values, positive amounts with 1e12 cap, date/month regex, length caps) |
| RLS on every user table | 16 tables; see inventory below |
| Views do not bypass RLS | `monthly_summary` and `savings_account_balances` both `security_invoker = true` |
| Signup seeding trigger is definer but safe | `handle_new_user()` uses `set search_path = public`, fixed SQL, `auth.users` trigger only |
| Service role confined | Only `lib/supabase/admin.ts` (`import "server-only"`); deletion path commented out; `.env.local` has no service role key |
| Browser Supabase client unused | `lib/supabase/client.ts` exists but has no importers |
| Session cookie flags | `lib/supabase/cookie-options.ts:8-13` — `httpOnly`, `sameSite: lax`, `secure` in prod |
| OAuth redirect allow-list | `lib/auth/safe-redirect.ts` blocks absolute, `//`, `/\`, and origin changes |
| CSV formula injection guard | `lib/csv.ts:7-23` handles leading whitespace/control chars and quoting |
| XLSX produced by library, not hand-built XML | `lib/export-xlsx.ts` uses `write-excel-file` + `chartsheet` |
| Export resource caps | `EXPORT_ROW_LIMIT = 10_000` (`lib/export.ts:84`), 4 MB JSON cap (`app/api/export/data/route.ts:23,105-111`), 20/hour rate limit on all three export routes |
| Upload safety | magic-byte sniff (`lib/supabase/storage.ts:22-63`), 2 MB + MIME allow-list in bucket (`0003:61-72`), private bucket, per-user folder policies (`0003:82-112`), server-generated path (`profile.ts:258`) |
| No XSS sinks | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write` in `app/`, `components/`, `lib/` |
| No SQL injection | All DB access through Supabase query builders; the only `.or()` instances are static strings (`budget-guard.ts:86`, `data.ts:811`) |
| Security headers | `next.config.ts:5-14`; nonce CSP + `strict-dynamic` in `proxy.ts:22-42` |
| Read-only GET exports | `app/api/export/*` only read; all mutations are server actions |
| Rate limits on sensitive actions | export 20/h, avatar 10/h, prune challenge 10/h, prune 3/h |
| External fetch is bounded | `lib/currency-server.ts:16-22` — 5 s timeout, fallback rates, 6 h cache |
| Secret scan | No keys, JWTs, or passwords in tracked files; `.env*` gitignored except `.env.example` |

### RLS inventory

| Table | RLS | Policies |
|---|---|---|
| `profiles` | yes | select/insert/update own |
| `categories` | yes | select/insert/update/delete own |
| `transactions` | yes | select/insert/update/delete own |
| `budgets` | yes | select/insert/update/delete own |
| `savings_goals` | yes | select/insert/update/delete own |
| `goal_contributions` | yes | select/insert/update/delete own |
| `debts` | yes | select/insert/update/delete own |
| `monthly_incomes` | yes | select/insert/update/delete own |
| `savings_accounts` | yes | select/insert/update/delete own |
| `debt_payments` | yes | select/insert/update/delete own |
| `notifications` | yes | select/insert/update/delete own |
| `notification_preferences` | yes | select/insert/update own |
| `feature_events` | yes | select/insert/delete own (append-only) |
| `savings_rules` | yes | select/insert/update/delete own + account ownership |
| `savings_rule_settlements` | yes | select/insert/update/delete own + rule ownership |
| `rate_limits` | yes | **no policies by design** (only the definer RPC) |

Views: `monthly_summary`, `savings_account_balances` — `security_invoker = true`.
Storage: `avatars` — private, 2 MB, JPEG/PNG/WebP, per-uid folder policies.

---

## Verification still required

These need a live Supabase project with two users (the repo already documents the procedure in `docs/api/README.md` and `docs/api/smoke.http`):

1. Cross-user read/write attempts against every table in the inventory (expect empty result / 0 rows / 403).
2. Confirm `rate_limits` is unreadable and unwritable through PostgREST (only the RPC).
3. Confirm the `avatars` bucket rejects a write outside `{uid}/` and rejects a 3 MB / `text/html` upload.
4. Confirm `/api/export`, `/api/export/xlsx`, and `/api/export/data` return JSON `401` without a session.
5. Probe the deployed response headers: CSP, HSTS (after SEC-08), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`.
6. Confirm `profiles.features` can no longer be patched directly if SEC-02 is fixed with column grants.
7. Re-run `npm audit --omit=dev` after the next dependency bump.

### Commands used

```bash
npx tsc --noEmit          # not run in this audit (read-only review)
npm audit --json          # 10 moderate, all dev
npm audit --omit=dev      # 0 vulnerabilities
git status --short        # only untracked docs/submission, graphify-out, supabase/.temp
git ls-files | Select-String "\.env|secret|credential"   # only .env.example files
```

---

## Appendix — files reviewed

- **Auth/proxy:** `proxy.ts`, `app/auth/callback/route.ts`, `lib/auth/*`, `lib/supabase/{server,client,admin,cookie-options,storage}.ts`
- **Actions:** all 11 files in `lib/actions/`
- **Route handlers:** `app/api/export/{route,data/route,xlsx/route}.ts`
- **Validation/guards:** `lib/validation.ts`, `lib/budget-guard.ts`, `lib/savings-guard.ts`, `lib/auto-savings.ts`, `lib/rate-limit.ts`, `lib/features.ts`
- **Data/export:** `lib/data.ts`, `lib/export.ts`, `lib/export-xlsx.ts`, `lib/csv.ts`, `lib/currency-server.ts`
- **Headers/config:** `next.config.ts`, `app/layout.tsx`, `public/sw.js`
- **Migrations:** `0001`–`0022` (RLS, policies, RPCs, views, storage, triggers)
- **Config/secrets:** `.gitignore`, `.env.example`, `package.json`, `docs/submission/README.md`
