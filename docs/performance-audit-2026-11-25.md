# Performance audit — Ainzz's Planner

Date: 2026-11-25
Scope: every query helper, server action, route page/layout, auth path, and client component.
Read-only: no product code or database objects were changed for this audit.

## Method

- Static review of `lib/data.ts`, `lib/actions/*`, all `app/**` pages and layouts, `proxy.ts`,
  `lib/supabase/*`, all `components/**`, `next.config.ts`, and migrations `0001`–`0022`.
- Request measurement with the test user A password session against `next dev` on port 3100.
- Bundle measurement from `.next/diagnostics/route-bundle-stats.json` plus gzip of the emitted chunks.
- Supabase round-trip measurement from Node and `curl` against the same REST endpoint.

## Measured baseline

| Item | Result |
| --- | --- |
| Supabase REST, warm | 50–200 ms |
| Supabase REST, spike | 5–7 s |
| `curl` to the same endpoint | 0.8 s |
| `/dashboard` first-load JS | 367 KB gzip |
| `/transaksi` first-load JS | 403 KB gzip |
| `/analisis` first-load JS | 467 KB gzip |
| Dictionary chunk on every route | 29 KB gzip |
| recharts on `/analisis` | 108 KB gzip |

Warm page responses varied with the Supabase spikes: 1.6–2.3 s when the network was warm, 5–22 s during
the spikes. The code fixes below reduce the number of round trips and the amount of client JS; they do
not remove the network spikes. The separate region migration (Sydney to Singapore) is still worthwhile.

## P0 — server-side: fix first

### S1. Auth and profile are resolved 3–4 times per request

Files: `proxy.ts:102`, `app/(dashboard)/layout.tsx:21-27`, `lib/i18n/server.ts:29-37`,
`lib/data.ts:85-90`, and pages calling `getProfile` again
(`dashboard/page.tsx:60`, `tabungan/page.tsx:48`, `anggaran/page.tsx:62`).

Every navigation pays:
- proxy `auth.getUser()`
- layout `auth.getUser()`
- `getDashboardI18n` `auth.getUser()`
- zero or one more page `auth.getUser()` through `getProfile`
- 2–3 separate `profiles` selects.

Fix: one request-scoped resolver.

```ts
// lib/auth/current.ts
import { cache } from "react";

export const getCurrentUser = cache(async () => {
  // per-request Supabase client + auth.getUser()
});

export const getCurrentProfile = cache(async () => {
  // getCurrentUser() + one profiles select
});
```

Use it in the layout, `getDashboardI18n`, and the pages. The proxy keeps its own `getUser` because its
request context cannot share the render cache.

Security: React `cache()` is request-scoped only. Never use `unstable_cache`, a module-level client, or
`getSession()` for authorization. `getUser()` remains the authorization call; RLS remains the data
boundary.

### S2. Render-time writes block the first byte

Files: `dashboard/page.tsx:36`, `anggaran/page.tsx:65-68`, `tabungan/page.tsx:45-52`,
`pemasukan/page.tsx:32`, `analisis/page.tsx:51`, and `lib/notifications.ts:74-131` through the layout.

`ensureMonthlyIncomePosted` runs alone before the page's read batch on five pages. `/anggaran` and
`/tabungan` then run `settleAutoSavings` (four reads plus one RPC per rule) before reading the same month
again. The layout awaits a three-query notification sync before the shell can render.

Fix:
- Put `ensureMonthlyIncomePosted` in the page's `Promise.all` and re-read only the affected rows when it
  returns greater than zero, as `/transaksi` already does.
- Reuse the page's month rows for the settlement instead of re-querying them.
- Move notification sync to `after()` or a once-per-day dedupe check.
- Long term, move posting and settlement to a scheduled job.

Security: keep the RPCs `security invoker` with `auth.uid()` checks. `after()` must not call `cookies()`
or `headers()`; reuse the client created during render. Keep the unique indexes that make posting
idempotent.

### S3. The month is read two or three times per page

Files: `lib/data.ts:590-623` (`getMonthIncomeBase`), `dashboard/page.tsx:51,59,61`,
`anggaran/page.tsx:80-82`, `lib/budget-guard.ts:69`.

`getMonthIncomeBase` calls `listMonthTransactions` with the category join and `listMonthlyIncomes`, then
the page fetches the same rows again. `/budget-guard` calls it for every expense.

Fix: add a pure `incomeBaseFrom(monthTxs, incomes, month)` helper and pass the rows already fetched by
the page. For guard-only callers, select `amount, recurring_income_id` with no category join. Pass
`monthTxs` and `rules` into `settleAutoSavings`.

Security: keep `user_id` filters on every lean query; do not move per-user aggregation into a
`security definer` function.

### S4. Notification sync runs on every layout render

File: `lib/notifications.ts:74-131`, consumed by `app/(dashboard)/layout.tsx:28-32`.

It reads preferences, all unpaid payable debts, and upserts the digest before the bell's own two reads.
Most renders discover that today's digest already exists.

Fix: check the `dedupe_key` first and return early. Bound the debt query to
`status='unpaid'`, `direction='payable'`, `due_date <= today + lead_days`, and select only
`id, counterparty, amount, paid_amount, due_date`. Move the sync to `after()`.

Security: keep `user_id` on every read/write and keep the unique `(user_id, dedupe_key)` guard.

### S5. Totals and the monthly trend scan the whole history

Files: `lib/data.ts:317-382` (`getTransactionTotals`), `lib/data.ts:475-488` (`getMonthlySummary`),
`transaksi/page.tsx:149,155,174`, dashboard line 54.

`getTransactionTotals` pages every matching row in 1,000-row chunks and sums in Node. `/transaksi` calls
it for the filtered set and the current month, then repeats both after posting. `monthly_summary` groups
the user's lifetime ledger and the `month` filter is applied after grouping.

Fix: add `security invoker` RPCs:
- `transaction_totals(p_from, p_to, p_type, p_category, p_search)` returning the seven sums.
- `monthly_trend_since(p_from)` with `occurred_on >= p_from` before grouping.
Use `count: "estimated"` for the ledger table.

Security: filter `user_id = auth.uid()` inside the RPC, pin `search_path = public`, grant execute to
`authenticated` only. Pass search as a parameter; never interpolate it.

## P1 — server-side and database

| Finding | Files | Fix | Security |
| --- | --- | --- | --- |
| Category usage streams every transaction row | `lib/data.ts:127-156`, `pengaturan/page.tsx:100` | `category_usage_counts()` group-by RPC | invoker + `auth.uid()` + grant |
| Budget guard reads profile before budget, then a full month base | `lib/budget-guard.ts:40-99` | Read the budget first and return early; read the mode only when enforcement is null; lean income sum | keep `verifyCategoryKind` and user scoping |
| Missing composite index for category-month reads | migrations `0001:54-59`, guards | `create index transactions_user_category_date_idx on (user_id, category_id, occurred_on)` | index only |
| Goal progress scans contributions twice | `lib/data.ts:666-739` | one projection of `goal_id, amount, transaction_id`; add explicit `user_id` | keep RLS and user filter |
| Debt payment history is unbounded | `lib/data.ts:963-975`, `hutang/page.tsx:43` | load per debt on demand or cap to recent N | tenant scoping stays server-side |
| Export uses deep OFFSET | `lib/data.ts:245-287` | keyset pagination or one server-side range | keep `user_id` and row cap |
| Savings balances re-aggregate all history | migration `0005:1052-1077`, `lib/data.ts:759-770` | cached balance or monthly snapshot | keep view `security_invoker` |
| Currency fallback is cached for 6h | `lib/currency-server.ts:16-58` | throw on failure so `unstable_cache` retries; fallback per request | server-only fetch unchanged |
| Search is leading-wildcard ILIKE | `lib/data.ts:210-212,270-272` | add `pg_trgm` GIN index or cap search to the selected month | parameterized search only |
| Over-broad revalidation and duplicate `router.refresh` | `lib/actions/helpers.ts:95-143`, settings cards | scope to `("/(dashboard)", "layout")`; drop the duplicate refresh | does not affect authorization |
| `staleTimes.dynamic = 30` on finance data | `next.config.ts:18-25` | set 0 for correctness or document eventual consistency and make writes non-blocking | client cache never crosses users |
| No Suspense boundaries | dashboard page/layout | stream independent sections with their own skeletons | none |
| Proxy auth on public paths and cookies lost on redirect | `proxy.ts:61-122` | skip auth for public paths; copy refreshed cookies onto redirects; keep protected paths on `getUser` | do not weaken protected-route checks |

## P0 — client-side: fix first

### C1. Both locales of the entire dictionary ship on every route

Files: `lib/i18n/dictionaries.ts:2464`, `components/providers/i18n-provider.tsx:4,39-42`.
Measured: 97 KB raw / 29 KB gzip on every route, including the landing and login pages.

Fix: split `dictionaries/id.ts` and `en.ts`. Pass the already-built dictionary object from the server
layout into `I18nProvider`, or dynamically import the active locale. Client components should use
`useI18n()` instead of importing `getDictionary`. Removes ~15 KB gzip of dead locale.

Security: UI copy only; no secrets.

### C2. recharts costs 108 KB gzip on `/analisis`

Files: `components/analytics/monthly-trend-chart.tsx:3-13`, dead
`components/analytics/category-pie-chart.tsx`.

Fix: port the trend chart to the existing dependency-free SVG pattern in
`components/dashboard/cash-flow-chart.tsx`, then remove `recharts`. Delete the unused pie chart.

Security: no impact.

### C3. `formatMoney` creates an `Intl.NumberFormat` on every call

Files: `lib/currency.ts:108,128`, consumed by `<Money>` and every dashboard/table render.
Measured: ~60 µs per construct+format versus ~1 µs cached.

Fix: module-level `Map` keyed by `${locale}|${currency}|${style}`, one formatter per configuration.
Apply the same to `formatRate`.

Security: no impact.

### C4. `hariIni` creates an `Intl.DateTimeFormat` per call, often per row

File: `lib/format.ts:66,129-131`; called through defaults in `debt-ledger.tsx:98,125`,
`goal-card.tsx:71`, `income-list.tsx:45`, `notification-bell.tsx:39`.
Measured: ~105 µs per construction.

Fix: cache one formatter per `APP_TIME_ZONE`; compute `today` once at the list root and pass it into
`debtHealth`/`debtDueLabel`/`goal` helpers, which already accept it.

Security: no impact.

## P1 — client-side

| Finding | Files | Fix |
| --- | --- | --- |
| One 1,342-line dashboard client component recomputes every view model on each state change | `dashboard-overview.tsx:1,212-435` | precompute server-side view models; split widgets; memoize; hoist formatters |
| Global non-passive `touchmove` listener on every dashboard page | `dashboard-shell.tsx:92-103` | attach to a narrow left-edge element with `touch-action: pan-y`; keep passive where possible |
| `/hutang` ships the whole payment table to the client | `hutang/page.tsx:43`, `lib/data.ts:963` | fetch per debt when the history dialog opens |
| Guide/onboarding and both tour locales eagerly bundled | `guide-provider.tsx:5-27`, `lib/guide-tours.ts:3-6` | `next/dynamic` on first open; lazy-load the locale copy |
| Dialogs and date picker in first-load JS | `transaction-table.tsx:16`, `ui/date-field.tsx:8` | dynamic import on first open; lazy `Calendar` |
| `MoneyInput` rebuilds a formatter per keystroke and re-renders the whole dialog | `ui/money-input.tsx:59-78,105` | cache formatter; keep the raw amount local and notify on blur/submit |
| Landing loads both light and dark hero images | `dashboard-shot.tsx:30-46` | one image or lazy-load the dark variant |
| Client list work on every render | `income-list.tsx:143-149`, `category-select.tsx:58-78`, `monthly-trend-chart.tsx:45-53` | `useMemo`; `Map`/`Set` instead of `find`/`includes` |
| `key={pathname}` remounts the page subtree | `dashboard-shell.tsx:156-160` | animate an inner presentation wrapper or use view transitions |
| Two font families on every route | `app/layout.tsx:18-26` | one UI family; rely on `tabular-nums` for numerals |
| Dead duplicate components | dashboard widgets, `category-pie-chart.tsx`, `spending-behavior-card.tsx`, `reveal.tsx` | delete after confirming no imports |

## Correctness bug found during the audit

`components/dashboard/dashboard-overview.tsx:411` calls `debtDueLabel(debt, locale)`; the signature is
`debtDueLabel(debt, today?, locale?)`. The locale string is parsed as a date, so the next-bill card
renders `Jatuh tempo dalam NaN hari`. Fix: `debtDueLabel(debt, undefined, locale)`.

## Security guardrails for every fix

- Keep `auth.getUser()` for authorization. React `cache()` is per request only; no `unstable_cache` on
  user data, no module-level Supabase client, no `getSession()` for protected routes.
- Keep RLS enabled with per-user policies and keep explicit `user_id` filters as defense-in-depth.
- Any new SQL aggregate/RPC must be `security invoker`, pin `search_path = public`, filter
  `user_id = auth.uid()`, and grant execute to `authenticated` only.
- No service role in client code. `lib/supabase/admin.ts` stays `server-only`.
- Do not weaken the nonce CSP, origin checks, or server-action CSRF behavior.
- Client-side fixes must not fetch user data directly from the browser with the anon key; keep RSC and
  server actions as the data path.
- On-demand debt/payment loading stays server-scoped; it reduces the data shipped to the client.

## Suggested delivery order

1. **Request round trips (low risk):** S1 auth/profile cache, S4 notification sync, S3 month reuse,
   the `debtDueLabel` fix.
2. **Client payload (high impact, low risk):** C1 dictionary split, C2 recharts removal, C3/C4 Intl
   caches.
3. **SQL aggregates and indexes:** S5 totals/trend RPCs, category usage RPC, composite index, goal and
   export fixes.
4. **Architecture polish:** Suspense islands, dashboard server view models, on-demand dialogs/payments,
   revalidation scope and `staleTimes`.

The region migration from Sydney to Singapore is a separate infrastructure decision and does not replace
these fixes; it reduces the base round-trip time, while the fixes reduce the number of round trips.

## Implemented 2026-11-25 (Phase 1 + 2)

- Request-scoped `getCurrentUser` / `getCurrentProfile` in `lib/auth/current.ts`, shared by the dashboard
  layout, `getDashboardI18n`, and the pages. The proxy keeps `auth.getUser()`.
- Notification sync now checks today's dedupe key before reading preferences or debts, and the debt
  query is bounded to the reminder window with only the needed columns.
- `incomeBaseFrom()` added with tests; `/dashboard` and `/anggaran` compute the income base from rows
  they already fetched instead of re-reading the month.
- Fixed `debtDueLabel(debt, locale)` to `debtDueLabel(debt, undefined, locale)`.
- `Intl.NumberFormat` and the app-timezone `Intl.DateTimeFormat` are cached.
- The server now passes the active dictionary into `I18nProvider`; no client component imports
  `getDictionary`, so the inactive locale is out of the client bundle.
- Replaced the recharts trend chart with a dependency-free SVG/CSS chart and removed `recharts` from
  the package.
- Deleted the unused `category-pie-chart.tsx`.

Measured first-load JS after the change:

| Route | Before | After |
| --- | --- | --- |
| `/` | 207 KB gzip | 177 KB |
| `/_not-found` | 182 KB | 152 KB |
| `/dashboard` | 367 KB | 337 KB |
| `/transaksi` | 403 KB | 373 KB |
| `/analisis` | 467 KB | 333 KB |

Verification: `npx tsc --noEmit`, `npm test` (139 tests), `npm run lint`, and `npm run build` pass.
The unused `locale` props left by the dictionary refactor were removed. No commits or pushes.
