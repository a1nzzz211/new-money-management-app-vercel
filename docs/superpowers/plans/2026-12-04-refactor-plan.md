# Refactor plan: structure and size (2026-12-04)

**Status:** proposed. Awaiting owner approval. No implementation has started.
**Source data:** `docs/superpowers/reviews/2026-12-04-full-audit.md` and the
read-only size analysis run on 2026-12-04.

## Why

37,449 tracked TypeScript lines is not a size problem by itself. The cost shows
up in three places:

1. **Sequential editing.** `transaction-dialog.tsx` (1,388) and
   `dashboard-overview.tsx` (1,287) are single files with many flows. One field
   touches one huge file, so review and merge cost stay high.
2. **Duplication.** Seven delete dialogs share an 85-line skeleton (742 lines
   total). Six stat strips repeat the same markup. Six form dialogs repeat the
   same submit scaffolding.
3. **Verification gap.** 27 tests cover pure logic only. There are no component
   tests, so UI refactors carry no safety net.

## Baseline

| Scope | Files | Lines |
|---|---|---|
| Tracked TS/TSX | 271 | 37,449 |
| `components/` | 143 | 20,034 |
| `lib/` | 45 | 11,822 |
| `app/` | 40 | 2,627 |
| `tests/` | 27 | 2,302 |

Largest files: `dictionaries.ts` 2,521; `transaction-dialog.tsx` 1,388;
`dashboard-overview.tsx` 1,287; `data.ts` 880; `analytics.ts` 830;
`guide-tour.tsx` 654; `guide-tours.ts` 648; `transaction-table.tsx` 597;
`actions/profile.ts` 589; `guide-tours-en.ts` 503; `actions/transactions.ts` 499;
`budget-dialog.tsx` 487; `savings-allocation.tsx` 483; `validation.ts` 414;
`types.ts` 401.

16 files are over 400 lines.

## Order of work

Refactors come **after** the P0 and P1 audit fixes. Moving code while money math
is wrong makes both harder to verify. Phase 0 is therefore a prerequisite, not
part of the refactor.

### Phase 0: safety net (before any move)

- Add a component-test setup (`@testing-library/react` + `happy-dom`) and cover
  the five flows that will move later: transaction create/edit, transaction
  delete, budget create/edit, debt settle/reopen, goal contribution.
- Add a smoke test per refactored barrel export so a broken import fails in CI,
  not in the browser.
- Measure and record: `npm test` time, `npm run build` time, file count.

Verification: the new tests pass on the unchanged code. This is the baseline
that Phase 3 will be judged against.

### Phase 1: mechanical consolidation (low risk, ~600 to 800 lines removed)

| Target | Action |
|---|---|
| 7 delete dialogs (742 lines) | One `ConfirmDeleteDialog` with a `summary` slot and an action prop. Keep per-page copy. |
| 6 stat strips | One `StatStrip`/`MetricCard` API; keep each page's labels. |
| `lib/actions/profile.ts` | Delete the commented `deleteAccount` block and the stub duplicate. |
| `lib/format.ts` | Collapse `tanggalPendek` into `tanggal` after checking call sites. |
| ~48 single-file exports | Remove confirmed dead ones (`totalsByDay`, `getDebtTotals`, `effectiveBudgetMode`, `debtStatusSchema`, `currencySchema`, `getCurrentUser`). Verify with `tsc` and a repo-wide search before deleting. |

Risks: copy drift in confirm dialogs, and deleting an export used by a test or a
dynamic path. Mitigation: search per symbol, not per file.

### Phase 2: split data and action modules (medium risk, high payoff)

- `lib/data.ts` (880) → `lib/data/transactions.ts`, `budgets.ts`, `goals.ts`,
  `savings.ts`, `debts.ts`, `incomes.ts`, `notifications.ts`, plus a barrel.
  Move DTO types out of `lib/data.ts` into `lib/types.ts` or a `lib/data/types.ts`.
- `lib/actions/profile.ts` (589) → profile, preferences, danger-zone.
- `lib/i18n/dictionaries.ts` (2,521) → per-domain files re-exported by
  `dictionaries.ts`, keeping the existing `Dictionary` type and key names.
- `guide-tours.ts` + `guide-tours-en.ts` (1,151) → one data file per tour with
  `id`/`en` fields, so a step cannot exist in one locale only.

Expected outcome: no line reduction, but modules around 100 to 200 lines and
smaller diff surfaces. Imports change, so this phase is `tsc`-driven.

### Phase 3: decompose the UI giants (higher risk)

- `transaction-dialog.tsx` → `transaction-form`, `goal-funding-panel`,
  `debt-payment-panel`, and a shared `useMoneyForm` hook for parse, preview, and
  submit guard.
- `dashboard-overview.tsx` → `budget-widget`, `goals-widget`,
  `debt-widget`, `savings-widget`, plus a shared widget shell.
- `budget-dialog.tsx` and `savings-allocation.tsx` → form + preview sections.
- Form dialogs → one `FormDialog` shell (many already use `GuardedDialog`).

Only start this phase with the Phase 0 tests green. Each extraction should be a
single commit that changes structure but not behavior.

## Non-goals

- `components/ui/*` primitives: they are already small and shared.
- Financial formulas in `lib/analytics.ts`: extract for testability only, do not
  rewrite.
- Currency conversion and rate logic.
- Auth and security helpers, RLS, and SQL migrations.
- i18n key names and user-facing copy. Move files, keep keys.
- A framework or state-library migration.

## Metrics to track

- Total lines and the number of files over 400 lines (16 now).
- Largest file (1,388 now).
- Duplicate clusters: delete dialogs 7 → 1, stat strips 6 → 1.
- Files touched to add one transaction field.
- Test count (27 now) and the time for `npm test` and `npm run build`.
- `tsc`, lint, and build stay green after every phase.

## What could go wrong

- **Import churn in Phase 2.** A barrel keeps most imports stable, but server
  and client boundaries must be preserved; never re-export a server-only module
  from a file a client component imports.
- **Behavior drift in Phase 3.** The extraction must be judged by the Phase 0
  tests plus a manual smoke of each flow, not by the diff looking clean.
- **Refactor appetite.** Each phase is independently shippable. If the budget is
  small, Phase 1 alone removes the most duplicated code per unit of risk.
