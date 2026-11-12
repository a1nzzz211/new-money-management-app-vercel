# Transaksi Switcher Performance — Design

**Date:** 2026-11-13
**Status:** Approved
**Scope:** `/transaksi` month/range switcher only.

## Intent

The month/range switcher takes 1.35–1.65 s per change. The ledger should answer a click immediately and stop re-reading data it already has, without adding prefetching or a second data layer.

## Evidence

Measured against production `next start`, warm, three runs per URL:

| URL | TTFB |
| --- | --- |
| `/transaksi?month=2026-11` | 1.44–1.53 s |
| `/transaksi?month=2026-10` | 1.56–1.65 s |
| `/transaksi?mode=range&from=2026-09-01&to=2026-11-12` | 1.30–1.34 s |
| `/transaksi` | 1.32–1.42 s |

The test account has 19 transactions, so row volume is not the cause. Each Supabase round trip is ~200–250 ms. The page does `auth.getUser()` in `proxy.ts`, then awaits `ensureMonthlyIncomePosted()` alone, then runs seven queries in parallel. That is a serial chain of three round trips. `router.push` for a same-route search param change also keeps the old UI on screen, so the click looks ignored.

## Goals

- One fewer Supabase call on every switch: no serialized recurring-income RPC.
- Reuse the filtered totals query when the view is exactly the current month.
- Instant visual feedback on the control that was clicked.
- Keep the ledger's scroll position when the filters change.
- Repeat switches within 30 s cost no server work.
- Switching back from Range to Month opens the current month, not the whole ledger.

## Non-goals

- No prefetching, no client-side data cache or server action for the ledger.
- No pagination, filter, export, or CRUD behavior changes.
- No Postgres aggregate RPC or migration.
- No auth changes.
- No new user-facing copy.

## Constraints

- Local first. No commit or push (`AGENTS.md`).
- Every query stays scoped by RLS; no change to the data path.
- `@/` imports, Server Components by default, `"use client"` only for the filter bar.
- Preserve page clamping, exports, and the savings/goal cap.

## Approaches

**A. Trim + client cache + pending UI (chosen).** Parallelize the recurring-income RPC, dedupe the current-month totals, use `useTransition`/`useOptimistic` for instant control feedback, and set `experimental.staleTimes.dynamic = 30`. Lowest server work: one fewer call per switch and no extra renders.

**B. Client-cached server action.** True instant switching after the first fetch, but a new data path for pagination, stats, filters, and exports, plus more client state. Rejected: it buys smoothness by adding work to maintain.

**C. Hover prefetch.** Full page prefetch per hovered month. Rejected: one server render per hover even when nothing is clicked.

## Decisions

1. `lib/transaction-filters.ts` holds three pure helpers: `filterHref`, `modeChangeUpdates`, and `canReuseMonthTotals`.
2. Range mode starts on the current month instead of an unbounded range. Month mode returns to the current month.
3. `TransactionFilters` gets optimistic values for mode, month, type, category, dates, and sort, plus a small pending spinner and `aria-busy`. Filter changes call `router.push(href, { scroll: false })`; the dashboard shell scrolls inside `<main>`, so the default scroll-to-top would otherwise jump the ledger to the top on every switch.
4. `page.tsx` runs `ensureMonthlyIncomePosted` inside the existing `Promise.all`. If it inserted rows, the page, filtered totals, and current-month totals are fetched once more.
5. `canReuseMonthTotals` returns true when the filters are exactly the current month (month key or matching from/to) with no type, category, or search filter.
6. `next.config.ts` sets `experimental.staleTimes.dynamic = 30`. Mutations already call `revalidateFinance`, which calls `revalidatePath`, so the client cache is invalidated after writes. Because the auto-post RPC inserts during render, the page renders `AutoPostCacheInvalidator` when it inserted rows; after hydration that calls `revalidatePostedIncomes()`, which clears the client cache so any page cached before the insert picks up the new income.
7. The date pickers receive `min`/`max` bounds so the start cannot pass the end and the end cannot precede the start. A reversed range from the URL renders the filter bar with `t.fromAfterTo` and no ledger, instead of silently swapping the bounds.

## Trade-offs

- The first switch to an uncached month still costs one server render. Expected ~0.9–1.1 s after removing the serial RPC, with immediate control feedback.
- The 30 s client cache can show data changed by another tab up to 30 s old. Writes made in this tab invalidate it immediately.
- `staleTimes` is global, not per route. All dynamic pages get the same 30 s client cache. Locale and profile writes already call `revalidatePath("/", "layout")`.

## Verification

`npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`. Production timing against the same URLs. Browser check for control feedback, cached repeat switches, and fresh data after a CRUD action.
