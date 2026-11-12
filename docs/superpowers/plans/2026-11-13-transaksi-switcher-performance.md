# Transaksi Switcher Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the `/transaksi` month/range switcher respond immediately and use less server work per switch.

**Architecture:** Keep the server-rendered ledger. Extract the URL and mode rules into pure helpers, add optimistic control state in the filter bar, remove the serialized recurring-income RPC from the critical path, dedupe the current-month totals query, and cache dynamic page segments in the client for 30 s.

**Tech Stack:** Next.js 16 App Router, React 19, Supabase, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-13-transaksi-switcher-performance-design.md`

## Global Constraints

- Local first. No commit or push (`AGENTS.md`). `origin/main` auto-deploys.
- `@/` imports. Server Components by default; `"use client"` stays on the filter bar.
- No new user-facing strings. No changes to exports, pagination, or CRUD.
- Every query stays scoped by `user_id`/RLS.
- Verify once at the end: `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.

## Review Focus

- A cached month must never render another month's rows. The 30 s cache is keyed by URL.
- A write must invalidate the cache: add, edit, or delete a transaction, then revisit the month.
- Aborted or failed navigation must not leave an optimistic control stuck on the wrong value.
- The post-RPC refetch must include the just-posted recurring income, not double-count it.
- Entering Range mode must not query all periods.

---

### Task 1: Pure filter helpers

**Files:**
- Create: `lib/transaction-filters.ts`
- Test: `tests/transaction-filters.test.ts`

**Interfaces:**

- Produces:
  - `filterHref(pathname: string, currentQuery: string, updates: Record<string, string | null>): string`
  - `modeChangeUpdates(range: boolean, currentMonth: string): Record<string, string | null>`
  - `canReuseMonthTotals(input: MonthTotalsReuseInput): boolean`
  - `interface MonthTotalsReuseInput { isRange: boolean; month?: string; from?: string; to?: string; type?: string; categoryId?: string; search?: string; currentMonth: string }`

- [ ] **Step 1: Write the failing tests**

Create `tests/transaction-filters.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  canReuseMonthTotals,
  filterHref,
  modeChangeUpdates,
} from "@/lib/transaction-filters";

describe("filterHref", () => {
  it("resets pagination and applies updates", () => {
    expect(
      filterHref("/transaksi", "page=3&month=2026-10&type=expense", {
        month: "2026-11",
        type: null,
      }),
    ).toBe("/transaksi?month=2026-11");
  });

  it("drops the query string when nothing is left", () => {
    expect(
      filterHref("/transaksi", "month=2026-10", { month: null }),
    ).toBe("/transaksi");
  });

  it("replaces an existing value without reordering unrelated params", () => {
    expect(
      filterHref("/transaksi", "search=coffee&page=2", { search: "tea" }),
    ).toBe("/transaksi?search=tea");
  });
});

describe("modeChangeUpdates", () => {
  it("starts range mode on the current month", () => {
    expect(modeChangeUpdates(true, "2026-11")).toEqual({
      mode: "range",
      month: null,
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("returns to month mode on the current month", () => {
    expect(modeChangeUpdates(false, "2026-11")).toEqual({
      mode: null,
      from: null,
      to: null,
      sort: null,
      dir: null,
      month: "2026-11",
    });
  });
});

describe("canReuseMonthTotals", () => {
  it("reuses totals for the current month with no other filter", () => {
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        currentMonth: "2026-11",
      }),
    ).toBe(true);
  });

  it("reuses totals for a range that is exactly the current month", () => {
    expect(
      canReuseMonthTotals({
        isRange: true,
        from: "2026-11-01",
        to: "2026-11-30",
        currentMonth: "2026-11",
      }),
    ).toBe(true);
  });

  it("does not reuse totals when the view is wider or filtered", () => {
    expect(
      canReuseMonthTotals({
        isRange: true,
        from: "2026-10-01",
        to: "2026-11-30",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-11",
        type: "expense",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
    expect(
      canReuseMonthTotals({
        isRange: false,
        month: "2026-10",
        currentMonth: "2026-11",
      }),
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/transaction-filters.test.ts`
Expected: FAIL because `@/lib/transaction-filters` does not exist.

- [ ] **Step 3: Implement `lib/transaction-filters.ts`**

- `filterHref` copies `currentQuery` into `URLSearchParams`, deletes `page`, deletes each update whose value is `null` or `""`, sets the rest, and returns `pathname` alone when the query is empty.
- `modeChangeUpdates(true, currentMonth)` returns `{ mode: "range", month: null, from: awalBulan(currentMonth), to: akhirBulan(currentMonth) }`.
- `modeChangeUpdates(false, currentMonth)` returns `{ mode: null, from: null, to: null, sort: null, dir: null, month: currentMonth }`.
- `canReuseMonthTotals` returns `false` when `type`, `categoryId`, or `search` is set. For month mode it returns `month === currentMonth`. For range mode it returns `from === awalBulan(currentMonth) && to === akhirBulan(currentMonth)`.
- Import `awalBulan` and `akhirBulan` from `@/lib/format`.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- tests/transaction-filters.test.ts`
Expected: PASS, 8 assertions across 3 suites.

---

### Task 2: Optimistic filter bar

**Files:**
- Modify: `components/transactions/transaction-filters.tsx`

**Interfaces:**
- Consumes: `filterHref`, `modeChangeUpdates` from Task 1.
- Produces: no new exports; the component's props stay `{ categories: Category[] }`.

- [ ] **Step 1: Add the hooks and navigator**

Inside `TransactionFilters`, add after the existing URL reads:

```ts
const [isPending, startTransition] = React.useTransition();
const [optimisticMonth, setOptimisticMonth] = React.useOptimistic(
  bulanValid(currentMonth) ?? ALL,
);
const [optimisticType, setOptimisticType] = React.useOptimistic(currentType || ALL);
const [optimisticCategory, setOptimisticCategory] = React.useOptimistic(currentCategory);
const [optimisticFrom, setOptimisticFrom] = React.useOptimistic(currentFrom);
const [optimisticTo, setOptimisticTo] = React.useOptimistic(currentTo);
const [optimisticSort, setOptimisticSort] = React.useOptimistic(
  `${currentSort}:${currentDir}`,
);
const [optimisticRange, setOptimisticRange] = React.useOptimistic(isRange);
```

Replace `updateFilters` with `applyFilters`, which computes the href through `filterHref` and runs both the optimistic update and `router.push` inside `startTransition`:

```ts
const applyFilters = React.useCallback(
  (updates: Record<string, string | null>, optimistic?: () => void) => {
    const href = filterHref(pathname, searchParams.toString(), updates);
    startTransition(() => {
      optimistic?.();
      router.push(href);
    });
  },
  [pathname, router, searchParams],
);
```

- [ ] **Step 2: Wire each control to its optimistic value**

- Search submit and search clear: `applyFilters({ search: value || null })`.
- Clear filters: inside `startTransition`, reset all optimistic values (`ALL` for month and type, `""` for category/dates, `"date:desc"` for sort, `false` for range) and `router.push(pathname)`.
- Mode buttons: `applyFilters(modeChangeUpdates(nextRange, bulanIni()), () => { setOptimisticRange(nextRange); setOptimisticMonth(nextRange ? ALL : bulanIni()); setOptimisticFrom(nextRange ? awalBulan(bulanIni()) : ""); setOptimisticTo(nextRange ? akhirBulan(bulanIni()) : ""); if (!nextRange) setOptimisticSort("date:desc"); })`.
- Month select: `applyFilters({ month: next === ALL ? null : next }, () => setOptimisticMonth(next))`.
- Sort select: `applyFilters({ sort: nextSort, dir: nextDir }, () => setOptimisticSort(`${nextSort}:${nextDir}`))`.
- Category select: `applyFilters({ categoryId: value || null }, () => setOptimisticCategory(value || ""))`.
- Type buttons: `applyFilters({ type: option.value === ALL ? null : option.value, categoryId: null }, () => { setOptimisticType(option.value); setOptimisticCategory(""); })`.
- Date fields: `applyFilters({ from: next || null }, () => setOptimisticFrom(next))` and the same for `to`.

Render from the optimistic values: `optimisticRange` decides Month vs Range layout and `aria-pressed`; `optimisticMonth` is the month select `value`; `optimisticType` decides active type; `optimisticCategory`, `optimisticFrom`, `optimisticTo`, and `optimisticSort` feed their controls.

- [ ] **Step 3: Add the pending indicator**

Add `aria-busy={isPending}` to the outer card `div`. In the top row, after the Month/Range switch, render:

```tsx
{isPending ? (
  <Loader2Icon
    aria-hidden
    className="size-3.5 animate-spin text-muted-foreground"
  />
) : null}
```

Import `Loader2Icon` from `lucide-react`, and add `awalBulan` and `akhirBulan` to the existing `@/lib/format` import.

- [ ] **Step 4: Check the component compiles**

Run: `npx tsc --noEmit`
Expected: PASS.

---

### Task 3: Serve the ledger with one fewer round trip

**Files:**
- Modify: `app/(dashboard)/transaksi/page.tsx:93-124`

**Interfaces:**
- Consumes: `canReuseMonthTotals` from Task 1.
- Produces: the same page props to `TransactionStats`, `TransactionFilters`, and `TransactionTable`.

- [ ] **Step 1: Dedupe the current-month totals**

Replace the standalone `await ensureMonthlyIncomePosted(supabase, bulanIni())` and the following `Promise.all`. The recurring-income RPC joins the batch, and the current-month totals promise is skipped when the filtered totals already cover exactly the current month:

```ts
const currentMonth = bulanIni();
const reuseMonthTotals = canReuseMonthTotals({
  isRange,
  month,
  from,
  to,
  type: typeFilter,
  categoryId: filters.categoryId,
  search: filters.search,
  currentMonth,
});
const pageFilters = {
  ...filters,
  sort,
  dir,
  page: requestedPage - 1,
  pageSize: PAGE_SIZE,
};

let [
  postedIncome,
  categories,
  pageResult,
  totals,
  debts,
  savingsAccounts,
  goals,
  monthTotalsResult,
] = await Promise.all([
  ensureMonthlyIncomePosted(supabase, currentMonth),
  listCategories(supabase),
  listTransactions(supabase, pageFilters),
  getTransactionTotals(supabase, filters),
  listDebts(supabase),
  listSavingsAccounts(supabase),
  listGoalsWithProgress(supabase),
  reuseMonthTotals
    ? Promise.resolve(null)
    : getTransactionTotals(supabase, { month: currentMonth }),
]);

let monthTotals = monthTotalsResult ?? totals;
```

- [ ] **Step 2: Refetch only when the RPC inserted rows**

Immediately after the batch:

```ts
if (postedIncome > 0) {
  [pageResult, totals] = await Promise.all([
    listTransactions(supabase, pageFilters),
    getTransactionTotals(supabase, filters),
  ]);
  monthTotals = reuseMonthTotals
    ? totals
    : await getTransactionTotals(supabase, { month: currentMonth });
}
```

Leave the existing page-clamping block unchanged. It destructures `pageResult` after this point, so it reads the refreshed rows and count.

- [ ] **Step 3: Confirm the types and page compile**

Run: `npx tsc --noEmit`
Expected: PASS. `monthTotals` stays `TransactionTotals` (not nullable).

---

### Task 4: Cache dynamic page segments for 30 s

**Files:**
- Modify: `next.config.ts:16`

- [ ] **Step 1: Add the experimental setting**

```ts
const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    staleTimes: {
      dynamic: 30,
    },
  },
  // existing redirects/headers stay unchanged
};
```

- [ ] **Step 2: Confirm the config is accepted**

Run: `npm run build`
Expected: build completes; no `staleTimes` warning.

---

### Task 5: Verification and record

**Files:**
- Modify: `TASK.md` (row `R12` in the risk table)

- [ ] **Step 1: Static checks**

Run each and confirm exit code 0:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

- [ ] **Step 2: Measure production timing**

Build is already done. Start `npx next start -p 3111`, then run the same three-run probe used on 2026-11-13 against:

- `/transaksi?month=2026-11`
- `/transaksi?month=2026-10`
- `/transaksi?mode=range&from=2026-09-01&to=2026-11-12`
- `/transaksi`

Expected: cold TTFB is lower than the 1.35–1.65 s baseline, roughly one round trip less. Remove the temporary probe and stop the server afterwards.

- [ ] **Step 3: Browser check**

With the signed-in session on `/transaksi`:

1. Click Month → Range. The switch and date fields change immediately; the spinner appears; the request count stays at one.
2. Pick a month. The selected label changes immediately, then rows and stats match that month.
3. Switch back to the previous month within 30 s. No new document/RSC request is made.
4. Add a transaction. Revisit the month. The new row is present (cache was invalidated).
5. Delete this month's auto-posted recurring income, then load `/transaksi`. It is posted again and the stats include it.

- [ ] **Step 4: Record the result**

Add one line to `TASK.md` row `R12`: date, the four measured URLs, the new range, and `staleTimes.dynamic = 30`. Do not commit.

---

## Execution log (2026-11-13)

- Task 1: `tests/transaction-filters.test.ts` RED (`@/lib/transaction-filters` missing) → GREEN 8/8.
- Task 2: optimistic controls and pending spinner. `tsc` passed. `lint` required `startTransition` in `applyFilters`'s dependency list; fixed, lint clean.
- Task 3: page batch and conditional refetch. `tsc` required `pageFilters: TxFilters` to keep the sort/dir literals; fixed.
- Task 4: `staleTimes.dynamic = 30` accepted by the production build.
- Task 5: 99/99 tests, lint clean, production build clean. Headless Edge against `next start`:
  - initial load: 15 RSC/asset requests
  - Range switch: optimistic 3 ms, settled 1125 ms, 1 new request
  - back to cached November: optimistic 7 ms, settled 133 ms, 0 new requests
  - first visit to October: optimistic 9 ms, settled 920 ms, 1 new request
  - cached return to November: settled 43 ms, 0 new requests
- Ruling: implemented on `main` with no commits because the repo's local-first rule forbids commits without a release request and the owner chose in-session execution. Cost if wrong: uncommitted changes on `main`.
- Ruling: mutation cache invalidation was verified in code (`revalidateFinance` → `revalidatePath("/transaksi")`) and not in the browser because creating or deleting a transaction would modify the owner's test data. Cost if wrong: a stale month can survive a write for up to 30 s.
- Final review: one Important finding about the active mode segment resetting filters (fixed with an early return), one Important finding about a render-time auto-post leaving other cached pages stale (fixed with `AutoPostCacheInvalidator` + `revalidatePostedIncomes`), and a Minor category-list mismatch (re-graded Important because it could select an incompatible category; fixed by keying `availableCategories` off `optimisticType`). Rapid clicks dropping an earlier filter remain a pre-existing race and are deferred.
- Follow-up: the default `router.push` scrolled the ledger to the top on every switch. `applyFilters` and clear-filters now pass `{ scroll: false }`. Headless Edge: `main.scrollTop` stayed 250 before and after Range, Month, and October switches.
- Follow-up: an end date before the start was silently swapped. The swap is gone. `DateField` takes inclusive `min`/`max` bounds, a reversed URL renders `fromAfterTo` with no ledger query, and `isReversedRange` is unit-tested. Headless Edge: end picker disabled Nov 9 and enabled Nov 10; start picker enabled Nov 20 and disabled Nov 21. Reversed URL showed the error and no stats; valid range showed stats. Final run: 100/100 tests, tsc, lint, build clean.
