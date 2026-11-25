# Savings-Funded Expense Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new expense can be paid from a savings account, recording a linked expense and withdrawal in one action.

**Architecture:** One Postgres RPC inserts the pair atomically; the existing expense row keeps every cash-flow and budget rule. The dialog gains a create-only source switch behind the `savings_funded_expense` lab.

**Tech Stack:** Next.js 16 server actions, Zod, Supabase Postgres/RLS, Base UI, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-17-savings-funded-expense-design.md`

**Status:** implemented 2026-11-17. Static checks pass. Runtime QA waits for migration `0020`.

## Global Constraints

- Money is stored in IDR, rendered through `<Money>` or `useCurrency()`.
- Every query and mutation is scoped by `user_id`.
- Both `id` and `en` dictionary keys. No `;`, `—`, `–` in dictionary values.
- Server actions start with `requireUser()` and call `revalidateFinance("transactions")`.
- New user-visible features start in Labs (`lib/features.ts`).
- Local only. Do not commit or push.
- Verify with `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.

## Review Focus

- Spending more than the account balance: expected to be blocked with a clear message, not a raw Postgres error.
- An archived account: expected to be absent from the picker and rejected on the server.
- Editing a funded expense amount: expected to move the linked withdrawal, keeping the balance and cash flow honest.
- Deleting a funded expense: expected to remove the withdrawal and restore the account balance.
- A user without the lab: expected to see the old form and to have server-side funding requests rejected.

---

### Task 1: Database pair and RPC

**Files:**
- Create: `supabase/migrations/0020_savings_funded_expense.sql`
- Modify: `lib/types.ts`

**Interfaces:**
- Produces: `record_savings_funded_expense(p_category_id uuid, p_savings_category_id uuid, p_amount numeric, p_occurred_on date, p_description text, p_request_id uuid) returns uuid`
- Produces: `Transaction.linked_transaction_id: string | null`

- [ ] Add `linked_transaction_id` with `on delete cascade`, a partial unique index, and a lookup index.
- [ ] Add the RPC. It checks `auth.uid()`, returns an existing row for a repeated `request_id`, verifies the expense category, locks the active account, checks the balance, then inserts the expense and the linked withdrawal.
- [ ] Run `npx tsc --noEmit` to confirm the type addition compiles.

### Task 2: Input schema

**Files:**
- Modify: `lib/validation.ts`
- Test: `tests/validation.test.ts`

**Interfaces:**
- Produces: `transactionSchema` accepts optional `savingsAccountId: string (uuid)`.

- [ ] Write a failing test: an expense with a uuid `savingsAccountId` parses and keeps the id, a non-uuid is rejected, and an expense without it still parses.
- [ ] Run `npm test -- tests/validation.test.ts` and watch it fail.
- [ ] Add `savingsAccountId: z.string().uuid().optional()` to `transactionSchema`.
- [ ] Re-run the test and watch it pass.

### Task 3: Server actions

**Files:**
- Modify: `lib/actions/transactions.ts`

**Interfaces:**
- Consumes: RPC from Task 1, schema from Task 2.
- Produces: `createTransaction` accepts `savingsAccountId`; `updateTransaction` syncs a linked withdrawal; `deleteTransaction` blocks removing a linked withdrawal.

- [ ] In `createTransaction`, when `type === "expense"` and `savingsAccountId` is present, read `profiles.features`, require `isFeatureEnabled(profile, "savings_funded_expense")`, reject other types, resolve the account, run the budget guard, then call the RPC.
- [ ] In `updateTransaction`, select `linked_transaction_id`. Reject editing a row that has it. For a parent expense with a linked withdrawal, reject type changes, then update the withdrawal's amount, date and description after a balance check.
- [ ] In `deleteTransaction`, select `linked_transaction_id` and reject deleting a linked withdrawal. The parent's cascade removes the pair.
- [ ] Run `npx tsc --noEmit`.

### Task 4: Lab registry and copy

**Files:**
- Modify: `lib/features.ts`
- Modify: `components/settings/labs-card.tsx`
- Modify: `lib/i18n/dictionaries.ts`
- Modify: `lib/i18n/action-errors.ts` if a new server message is introduced

**Interfaces:**
- Produces: `savings_funded_expense: { stage: "labs" }` and lab copy keys.

- [ ] Register the lab and add `LAB_COPY` entries so the registry stays type-complete.
- [ ] Add dictionary keys for source of funds, account label, empty state, manage link, funding note, and lab copy in `id` and `en`.
- [ ] Run `npm test -- tests/i18n.test.ts`.

### Task 5: Dialog, table, and page

**Files:**
- Modify: `components/transactions/transaction-dialog.tsx`
- Modify: `components/transactions/transaction-table.tsx`
- Modify: `app/(dashboard)/transaksi/page.tsx`

**Interfaces:**
- Consumes: `savingsAccountId` from Task 2, lab key from Task 4.
- Produces: the dialog reads `useFeature("savings_funded_expense")` itself. No prop threading.

- [ ] Add the source switch for new expenses only: two buttons, account select with balances, `/tabungan` link, empty state, balance hint under the amount, and a client-side balance guard.
- [ ] Send `savingsAccountId` only for a new expense with savings selected.
- [ ] Read the lab with `useFeature` inside the dialog, since the dashboard layout already provides the feature snapshot.
- [ ] Run `npx tsc --noEmit`.

### Task 6: Docs and verification

**Files:**
- Modify: `TASK.md`
- Modify: `README.md` if it lists migrations
- Create: `docs/test-case/savings-funded-expense.md`

- [ ] Record the migration and lab in `TASK.md`.
- [ ] Write the local test script for both locales.
- [ ] Run `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- [ ] Apply the migration, start `npx next dev -p 3100`, and review with user A.
