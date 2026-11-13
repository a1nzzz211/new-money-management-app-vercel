# Cash-Flow Forecast Lab — Design

**Date:** 2026-11-13
**Status:** Approved 2026-11-13; shipped as a lab.
**Scope:** A dashboard card behind the `cash_forecast` lab. No migration.

## Intent

The dashboard tells you what happened this month and how much is safe to spend until month end. It does not tell you what is already scheduled for the next 30 days. This lab adds a forward-looking number from data the app already holds: recurring income, recurring bills, and unpaid payable debts.

## Why now

The daily hook is currently `Sisa aman`, which only looks at the current month. A user who gets paid on the 25th cannot see that three bills and a debt are due before then. The recurring schedules and debt due dates already cover that; no new table is needed.

## Goals

- One dashboard card: next 30 days, planned in, planned out, net.
- Show every dated item so the total is explainable.
- Reuse existing queries and helpers; no migration.
- Start in Labs under `cash_forecast`, gated on the server and the client.
- Both locales, no new dependence on user-entered names being translated.

## Non-goals

- No projected ending balance. The app does not track a single spendable cash balance, and savings accounts are not a wallet.
- No receivables as expected income.
- No averages or variable-spend prediction.
- No 60-day or custom window in this slice.
- No push notifications, no background job, no schema change.
- No free ordering or new widget-shelf entry.

## Constraints

- `@/` imports; pure calculation in `lib/`.
- User-entered names (schedule name, counterparty) are never translated.
- Money stays IDR; render with the existing currency provider.
- New user-visible feature starts in Labs.
- Local first; no commit or push without a release request.

## Approaches

**A. Dashboard card (chosen).** A full-width card after the metric rail. The dashboard already fetches `monthlyIncomes`, `unpaidDebts`, and the profile, so the forecast is a pure transform of existing props. Most discoverable, smallest surface.

**B. Extend `Sisa aman`.** Rejected: it is a current-month number, and mixing a 30-day forecast into the same hero would make the daily number harder to read.

**C. Separate `/forecast` route.** Rejected for the first lab: another route, guide tour, nav item, and empty state for one card. Revisit if the forecast grows into a planning tool.

## Decisions

1. Window: `today` through `today + 29 days` inclusive, using the app timezone. Label: “Next 30 days.”
2. Inflows: active monthly income schedules whose occurrence falls in the window. Planned, not received.
3. Outflows: active monthly expense schedules plus unpaid `payable` debts with `due_date <= window end`. Debts use `debtRemaining()`.
4. A current-month schedule is skipped when a transaction with its `recurring_income_id` is already posted. The helper receives the posted IDs from the current-month rows.
5. Overdue payables are included and marked overdue. They remain expected outflows.
6. Receivables, paid debts, and debts after the window are excluded.
7. Headline is net planned cash flow (`in − out`). Positive/negative uses a sign plus tone, never color alone.
8. Card details: planned in, planned out, every item in the window sorted by date (date, label, amount), and a footnote that these are planned amounts.
9. Placement: full-width card between the four-metric rail and the two-column widget grid.
10. Gate: `cash_forecast` in `lib/features.ts`, checked server-side before computing and client-side with `useFeature`.

## Data flow

`app/(dashboard)/dashboard/page.tsx` already has:

- `monthlyIncomes` (all kinds, active and inactive)
- `unpaidDebts` (status `unpaid`, both directions)
- `currentMonthTxs` (for posted recurring IDs)
- `profile`

When `isFeatureEnabled(profile, "cash_forecast")`, call `buildCashForecast({ today, incomes, debts, postedRecurringIds })` and pass the result to `DashboardOverview`. No new query. When the flag is off, pass `null` and render nothing.

## Edge cases

- Day 31 clamps to the last day of each month.
- A 30-day window can span two months; iterate both.
- A schedule outside its `start_month`/`end_month` is skipped.
- A schedule already posted this month is skipped; next month’s occurrence is still included.
- No active schedules and no payable debts: empty card with a link to `/pemasukan`.
- Net zero: neutral label, no sign.

## Verification

- Pure tests in `tests/cash-forecast.test.ts`: clamping, window bounds, posted skip, payables only, remaining amount, overdue, empty.
- `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- Browser: lab off = no card; lab on = card renders; month-end schedule clamps; toggling a debt paid removes it after reload.
- Manual QA script: `docs/test-case/cash-forecast.md` (gitignored).
