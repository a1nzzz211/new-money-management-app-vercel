# Cash-Flow Forecast Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a `cash_forecast` lab card on the dashboard showing planned in, planned out, and net cash flow for the next 30 days.

**Architecture:** A pure `buildCashForecast()` helper turns existing `monthly_incomes` and unpaid `debts` rows into dated items. The dashboard computes it only when the lab is enabled and passes it to a client card. No migration, no new query.

**Tech Stack:** Next.js 16 App Router, React 19, Supabase, date-fns, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-13-cash-forecast-lab-design.md`

## Global Constraints

- Local first. No commit or push without a release request.
- New user-visible feature starts in Labs (`lib/features.ts`).
- Every visible string in `id` and `en`; no `;`, `—`, `–`.
- User-entered names (schedule name, counterparty) are never translated.
- Money is IDR; render through `useCurrency()`.
- `@/` imports, Server Components by default, `"use client"` only for the card.

## Review Focus

- A current-month schedule already posted must not be counted twice.
- A day-31 schedule must clamp to the last day of each month.
- The 30-day window can span two months; both must be considered.
- Receivables, paid debts, and debts after the window must not appear.
- Currency and both locales must render the headline and item rows correctly.

---

### Task 1: Pure forecast helper

**Files:**
- Create: `lib/cash-forecast.ts`
- Test: `tests/cash-forecast.test.ts`

**Interfaces:**

- Produces:
  - `CASH_FORECAST_DAYS = 30`
  - `CashForecastItem { id, date, label, amount, direction: "in" | "out", kind: "income" | "bill" | "debt", overdue }`
  - `CashForecast { from, to, incoming, outgoing, net, items }`
  - `CashForecastInput { today, incomes, debts, postedRecurringIds? }`
  - `buildCashForecast(input: CashForecastInput): CashForecast`

- [ ] **Step 1: Write failing tests**

Create `tests/cash-forecast.test.ts` with a `today` of `2026-11-13` (window ends `2026-12-12`) and helpers that build full `MonthlyIncome`/`Debt` objects. Cover:

1. Recurring income on day 25 and a bill on day 1 (Dec 1) are both included; net is `in − out`.
2. A day-31 schedule clamps to Nov 30 in the window; the Dec 31 occurrence is outside.
3. A current-month schedule in `postedRecurringIds` is skipped.
4. An unpaid payable debt due Nov 20 uses `amount - paid_amount`; a receivable, a paid debt, and a debt after Dec 12 are excluded.
5. An overdue payable due Nov 10 is included with `overdue: true`.
6. A schedule whose `start_month` is after the window or `end_month` is before it is excluded.
7. Empty inputs return zero totals and no items.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npm test -- tests/cash-forecast.test.ts`
Expected: FAIL because `@/lib/cash-forecast` does not exist.

- [ ] **Step 3: Implement `lib/cash-forecast.ts`**

- `to = addDays(parseISO(today), CASH_FORECAST_DAYS - 1)` formatted `yyyy-MM-dd`.
- Iterate month keys from `today` to `to` with `addMonths`; for each active schedule, check `start_month <= monthStart` and `end_month >= monthStart`.
- Occurrence day is `Math.min(day_of_month, endOfMonth(monthStart).getDate())`.
- Skip dates before `today` or after `to`.
- Skip a current-month occurrence whose schedule id is in `postedRecurringIds`.
- Direction is `income` for `kind === "income"`, otherwise `bill`/`out`.
- Debts: only `direction === "payable"`, `status === "unpaid"`, `due_date <= to`, and `debtRemaining(debt) > 0`; `overdue = due_date < today`.
- Sort by date, then outgoing before incoming, then label.
- Totals are sums of `direction`.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npm test -- tests/cash-forecast.test.ts`
Expected: PASS.

---

### Task 2: Lab flag and copy

**Files:**
- Modify: `lib/features.ts`
- Modify: `components/settings/labs-card.tsx`
- Modify: `lib/i18n/dictionaries.ts`

- [ ] **Step 1: Register the lab**

Add `cash_forecast: { stage: "labs" }` to `FEATURES`.

- [ ] **Step 2: Add the Labs row copy**

Add `cash_forecast` to `LAB_COPY` with `labsCashForecastTitle` and `labsCashForecastDesc`.

- [ ] **Step 3: Add both locales**

Add to the `id` and `en` dictionaries: `labsCashForecastTitle`, `labsCashForecastDesc`, `cashForecastTitle`, `cashForecastDesc`, `cashForecastNet`, `cashForecastIn`, `cashForecastOut`, `cashForecastNext`, `cashForecastEmpty`, `cashForecastAdd`, `cashForecastNote`, `cashForecastOverdue`. Use the copy in the design doc; no semicolons or dashes.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS; missing dictionary keys would fail.

---

### Task 3: Dashboard card and wiring

**Files:**
- Create: `components/dashboard/cash-forecast-card.tsx`
- Modify: `app/(dashboard)/dashboard/page.tsx`
- Modify: `components/dashboard/dashboard-overview.tsx`

- [ ] **Step 1: Build the card**

`CashForecastCard({ forecast }: { forecast: CashForecast })` uses `useCurrency()` and `useI18n()`. Render a `Card` with:

- title `cashForecastTitle`, description `cashForecastDesc`;
- headline `cashForecastNet` with `+`/`−` and `text-positive`/`text-negative` (neutral at zero);
- `cashForecastIn` and `cashForecastOut` rows;
- `cashForecastNext` list of every item in the window with `tanggalPendek(item.date, locale)`, label, amount sign, and `cashForecastOverdue` for overdue debts;
- `cashForecastNote`;
- empty state `cashForecastEmpty` plus a `Link` to `/pemasukan` with `cashForecastAdd`.

- [ ] **Step 2: Compute the forecast on the server**

In `app/(dashboard)/dashboard/page.tsx`:

- Import `buildCashForecast`, `isFeatureEnabled`, and `hariIni`.
- Build `postedRecurringIds` from `currentMonthTxs`.
- If `isFeatureEnabled(profile, "cash_forecast")`, call `buildCashForecast({ today: hariIni(), incomes: monthlyIncomes, debts: unpaidDebts, postedRecurringIds })`; otherwise `null`.
- Add `forecast` to `DashboardOverview` props.

- [ ] **Step 3: Place the card**

In `DashboardOverview`, add `forecast: CashForecast | null` to the props. After the four-metric rail, render a motion wrapper with `<CashForecastCard forecast={forecast} />` only when `forecast` is not null. The card is full width, before the two-column widget grid.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

---

### Task 4: Test-case doc and TASK entry

**Files:**
- Create: `docs/test-case/cash-forecast.md` (gitignored)
- Modify: `TASK.md`

- [ ] **Step 1: Write the manual QA cases**

Cover both locales, lab off/on, empty state, a recurring income, a bill, a payable debt, an overdue debt, and a day-31 schedule. Map each to the helper test where possible.

- [ ] **Step 2: Record the lab**

Add `3.49 Cash-Flow Forecast, Third Lab` to `TASK.md` with status, scope, non-goals, and verification. No migration.

---

### Task 5: Verification

- [ ] `npx tsc --noEmit`
- [ ] `npm test`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Browser check with the lab off (no card) and on (card renders), both locales, and the empty state.

No commit or push.

---

## Execution log (2026-11-13)

- Task 1: `tests/cash-forecast.test.ts` RED (module missing) → GREEN 7/7.
- Task 2: `cash_forecast` registry entry, Labs row copy, 12 dictionary keys per locale; `tsc` passed.
- Task 3: card component, dashboard gate, and placement; `tsc` passed.
- Task 4: `docs/test-case/cash-forecast.md` and `TASK.md` 3.49.
- Task 5: 107/107 tests, lint, build. SSR check: lab off has no card; the Labs row is present; lab on renders the card with the test account’s active income schedules and two overdue payables. Features restored after the check.
- Follow-up: the card sliced the item list to four, so the `11,950,000` planned-in total only showed the `9,500,000` Gaji item. Removed the slice and added the `from`–`to` window dates. Browser check: all three incomes (`9,500,000`, `450,000`, `2,000,000`) and three outflows are visible, so the total matches the detail.
