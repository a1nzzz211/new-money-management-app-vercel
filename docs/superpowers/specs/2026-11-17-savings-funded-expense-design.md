# Savings-funded expense design

**Date:** 2026-11-17
**Status:** approved approach A, implementation in progress

## Intent

Let a new expense say where the money came from: this month's cash flow, or a
savings account. Choosing savings records the expense and a matching withdrawal
on that account in one action, without leaving `/transaksi`.

Why it matters: today a purchase paid from savings needs two manual entries.
Skipping the withdrawal leaves the account balance wrong. The form makes the
honest pair the easy path.

## Scope

- Applies only when **creating** an expense.
- Editing keeps the existing form (no source switch).
- The savings account list comes from `/tabungan`. No new savings features.
- The whole option sits behind the `savings_funded_expense` lab.

## Approaches considered

- **A. Two linked rows** (chosen). Insert the expense and a withdrawal linked to
  it. Savings balance, cash flow, budgets and analytics keep their current
  definitions.
- B. One tagged expense row, with the balance view and cash flow changed to
  subtract it. Fewer rows, but redefines expense across every aggregate.
- C. Two rows with the withdrawal hidden from lists and exports. Same
  accounting as A, but every query and export needs to know about hidden rows.

A wins because it changes no existing formula and matches how debt payments and
goal contributions already create linked ledger rows.

## Behavior

### Create

Form order: entry type, amount, **source of funds**, category, date, notes.

Source of funds has two buttons: `Arus kas` and `Tabungan`. Picking `Tabungan`
opens an account dropdown with each balance, a `Kelola tabungan` link to
`/tabungan`, and a note that the expense is recorded as a withdrawal.

When no account exists, the savings option shows an empty state with a link to
create one.

Saving with savings selected:

1. Budget guard runs exactly as a normal expense (strict budgets still apply).
2. The account must belong to the user and not be archived.
3. The amount cannot exceed the account balance.
4. One RPC inserts the expense and a linked withdrawal with the same amount,
   date and description.
5. Revalidate `transactions` (already covers `/tabungan`, dashboard, analytics).

The expense row carries `request_id`. The withdrawal carries
`linked_transaction_id` pointing at the expense, which makes the pair one-to-one
and lets a delete cascade.

### Ledger

Both rows appear. The withdrawal is labelled `Penarikan` with the account's
savings category, so the pair reads as money leaving the account. This is the
same transparency debt payments already have.

### Edit

Editing the expense keeps the pair in sync: amount, date and description are
copied to the withdrawal. The withdrawal's balance guard runs with the current
amount credited back first.

Changing the type of a savings-funded expense is rejected, because the
withdrawal would be orphaned.

Editing the withdrawal directly is rejected with a hint that it belongs to the
expense.

### Delete

Deleting the expense cascades the withdrawal, restoring the account balance.
Deleting the withdrawal directly is rejected.

## Data

Migration `0020_savings_funded_expense.sql`:

- `transactions.linked_transaction_id uuid` referencing `transactions(id)` with
  `on delete cascade`.
- Partial unique index on `linked_transaction_id` so one expense has at most one
  linked row.
- Partial index on `(user_id, linked_transaction_id)` for lookup.
- RPC `record_savings_funded_expense(...)` returning the expense id. Security
  invoker, scoped by `auth.uid()`. Locks the account row, checks the balance,
  inserts both rows, and returns the existing expense for a repeated
  `request_id`.

## Constraints

- IDR in the database, display through `useCurrency`.
- Both `id` and `en` copy, no semicolons or em dashes.
- New features start in Labs, gated on the server and in the UI.
- Absolute money formatting via `format` from `useCurrency`.
- Actions use `requireUser`, Zod, and `revalidateFinance`.

## Out of scope

- Funding debt payments, goal contributions or recurring income from savings.
- Changing the source of an existing expense.
- Editing or reversing a linked withdrawal on its own.
- Hiding linked rows from the ledger or exports.
