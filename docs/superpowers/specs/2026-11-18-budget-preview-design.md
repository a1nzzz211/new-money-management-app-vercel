# Budget preview and menu order design

**Date:** 2026-11-18
**Status:** implemented

## Intent

While recording an expense, show how much of that category's monthly budget is
left, so the user sees the consequence before saving instead of after a strict
budget rejects the transaction.

The menu order then follows the same idea: the pages used while recording and
checking the month sit first.

## Budget preview

### Approach

- One server action, `getBudgetPreviews(month, excludeTransactionId?)`, returns
  a compact map per category. It reuses `budgetStatuses`, so the numbers match
  `/anggaran`.
- The dialog calls it once on open and again when the transaction date moves to
  another month. Results are kept per month and ignored while stale.
- No page-load cost and no extra query for the normal `/transaksi` render.

### Display

Under the category select, only for expense entries that have a budget in the
transaction's month:

```
Sisa anggaran                    Rp 1.395.000
[█████░░░░░]
Terpakai Rp 105.000 dari Rp 1.500.000   Setelah ini Rp 1.295.000
```

- The bar shows projected usage after the typed amount.
- Amber from 80% used, red when over.
- "Over by" replaces the remaining amount when the budget is already exceeded.
- Strict budgets add a line when the transaction would be rejected.
- Percent budgets use the month's income base. When there is no base, the card
  stays hidden.
- Editing excludes the current row from spent.

### Calls

- Hide rather than show a zero or unavailable limit.
- Show on edit as well as create, because adjusting an overspend is the moment
  the number matters.
- Lab: `budget_preview`, gated in the client and re-checked in the action.

## Menu order

`NAV_ITEMS` drives the desktop sidebar, the mobile drawer and the command
palette. Order by expected use:

1. Dashboard
2. Transaksi
3. Anggaran
4. Tabungan
5. Hutang
6. Pemasukan
7. Analisis
8. Goals

Recording and checking the month come first. Pemasukan drops because schedules
are set once. Reports and goals are checked less often.

## Out of scope

- Budget preview for income, savings, debt or goal entries.
- Editing a budget from the transaction form.
- Personalized or telemetry-driven menu order. The app has no page-view data.
