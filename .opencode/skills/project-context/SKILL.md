---
name: project-context
description: Use at the start of any task in this repo to recall the stack, routes, data model, domain rules, helper names, and verification recipes without rereading the codebase.
---

# Ainzz's Planner — project map

## Snapshot

- Next.js 16.4 App Router, React 19, TypeScript strict, Turbopack, Tailwind v4 tokens.
- Supabase Postgres + Auth through `@supabase/ssr`; Zod validation.
- UI primitives are **Base UI** (`@base-ui/react`), not Radix: no `asChild`; use `buttonVariants()` with `Link`.
- Recharts (charts), Sonner (toasts), Lucide (icons), date-fns with `id`/`enUS`.
- Fully bilingual `id`/`en`; every visible string goes through the i18n dictionaries.
- Vercel deploys from `origin/main`. `AGENTS.md` is gitignored.

## Commands

- `npm run dev`; extra port: `npx next dev -p 3100`.
- `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- Test auth users are in `docs/api/.env` (`USER_A_*`, `USER_B_*`); user B data is often pruned.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing; signed-in users go to `/dashboard` |
| `/login`, `/auth/callback` | Google OAuth sign-in and callback |
| `/fitur` | Public feature overview |
| `/dashboard` | Metrics, trend, categories, recent transactions, widgets |
| `/transaksi` | Ledger: month or date-range mode, CRUD, filters, sort, CSV/XLSX export |
| `/pemasukan` | Recurring income and bill schedules + monthly posting |
| `/anggaran` | Monthly budgets, flexible/strict modes |
| `/hutang` | Payables and receivables, payments, unpaid/paid tabs |
| `/tabungan` | Savings accounts, deposits/withdrawals, archive |
| `/goals` | Savings goals + contributions |
| `/analisis` | 1/3/6/12-month analytics |
| `/pengaturan` | Profile, avatar, locale, theme, currency, notifications, categories, data export, prune |
| `/api/export`, `/api/export/xlsx` | Authenticated exports |

Dashboard routes live in `app/(dashboard)/<name>/page.tsx`. Each has `loading.tsx` + `error.tsx` except the shared fallback.

## Data model (IDR everywhere)

| Table | Notes |
| --- | --- |
| `profiles` | 1:1 `auth.users`; `locale`, `theme`, `currency`, `budget_mode`, avatar path, onboarding flags, `features` (Labs opt-ins) |
| `categories` | per-user `income`/`expense`/`savings`; default categories protected; color |
| `transactions` | `type` + positive `amount`; `occurred_on`; optional `savings_flow`, `debt_flow`, `recurring_income_id`, `request_id`. No `goal_id`; goal links live in `goal_contributions`. |
| `budgets` | unique `(user_id, category_id, month)`; month is `YYYY-MM-01`; expense only; `limit_mode`/amount/percent; `enforcement` override |
| `savings_accounts` | bank/deposito/investment/cash; opening balance; archived; one auto savings category each |
| `savings_goals` + `goal_contributions` | contribution RPC inserts a linked savings transaction |
| `debts` + `debt_payments` | payment RPC inserts a linked debt-payment transaction |
| `monthly_incomes` | recurring schedules; `auto_post`, start/end month, day, category |
| `monthly_summary` | security-invoker view over transactions (dashboard trend) |
| `rate_limits` | export/prune throttling |
| `feature_events` | per-user Labs use and votes; append-only, RLS |

Migrations `supabase/migrations/0001…0020` in order: init, hardening, preferences, debts, product feedback, debt/category follow-up, atomic debt RPCs, debt proceeds category, manual income posting, rate limits, prune RPC, notifications, debt direction, receivable payments, recurring bill schedules, month-end paydays, debt category rename, feature labs, dashboard layout, savings-funded expense. All are applied to the linked project. A second Supabase project serves preview deployments; see `docs/preview-environment.md`.

## Reads (`lib/data.ts`)

Profile/categories/transactions/budgets/incomes/goals/savings/debts. Most-used: `getProfile`, `listTransactions`, `listAllTransactions`, `getTransactionTotals`, `listMonthTransactions`, `listTransactionsSince`, `getMonthlySummary`, `listBudgetsForMonth`, `listBudgetsBetween`, `listMonthlyIncomes`, `getMonthIncomeBase`, `ensureMonthlyIncomePosted`, `listGoalsWithProgress`, `listSavingsAccounts`, `listDebts`, `getClosestUnpaidDebt`, `listDebtPayments`.

`getMonthIncomeBase` returns the scheduled income total for the month as `base`, falling back to recorded income when no schedule applies; budgets use it.

## Writes (`lib/actions/*`)

- `requireUser()` from `lib/actions/helpers.ts`; `verifyCategoryKind`; `isDuplicateRequestError`.
- `revalidateFinance(scope)` scopes: `transactions | budgets | goals | categories | debts | savings | incomes`.
- Mutations carry `request_id` and check it first so retries are idempotent.
- RPC-backed flows: `record_savings_entry`, `contribute_to_goal`, `ensure_debt_category`, `pay_debt`, `reopen_debt`, `delete_debt`, prune RPC.

## Domain invariants

- **Cash flow** = income + debt-in − expense − debt-out − savings (`netCashFlow`).
- **Savings deposits** cannot exceed the month's net cash flow; withdrawals cannot exceed the account balance (`lib/savings-guard.ts`).
- **Budgets**: strict mode blocks expenses that exceed the category limit; total limits cannot exceed month income base (`lib/budget-guard.ts`). Guards format amounts with the active locale.
- **Debt payments** are `type="debt"`, `debt_flow="payment"`, consume the Hutang/Piutang category budget but stay outside income/expense analytics. That category is resolved by `ensure_debt_category()`, never by a hardcoded name.
- **Goals** contributions are savings transactions; deleting a goal keeps the transactions but removes contribution links.
- **Recurring income** posts once per month (`auto_post`); manual posting also includes `auto_post=false` schedules.
- **Categories**: deleting a non-default category reassigns its transactions to the fallback category; default and savings categories are protected (savings categories follow their account).
- **Exports**: 10k row cap, 20/hour rate limit, locale-aware headers/filenames, no-store.

## Currency, dates, i18n

- `lib/currency.ts`: `CURRENCIES`, `toBase`, `fromBase`, `roundForCurrency`, `formatMoney`, `formatMoneyShort`, `formatRate`.
- `lib/currency-server.ts`: cached `getRates()` (6h, fallback snapshot).
- `components/providers/currency-provider.tsx`: `useCurrency()` → `format`, `formatIdr`, `toBase`, `fromBase`.
- `components/shared/money.tsx`: `<Money value={idr} />`.
- `lib/format.ts`: `tanggal`, `tanggalPendek`, `namaBulan`, `namaBulanPendek`, `bulanIni`, `bulanValid`, `tanggalValid`, `awalBulan`, `akhirBulan`, `rentangBulan`, `hariIni`. All date helpers accept `locale`; `hariIni`/`bulanIni` use `APP_TIME_ZONE` (`NEXT_PUBLIC_APP_TIMEZONE`, default `Asia/Jakarta`).
- `lib/i18n/dictionaries.ts` (`id` canonical, `en` typed against it), `lib/i18n/server.ts` (`getServerI18n`), `components/providers/i18n-provider.tsx` (`useI18n`), `lib/i18n/action-errors.ts` + `components/providers/localized-toast.ts` (`toastError`).
- Server actions read locale from the `locale` cookie; settings writes it. Dashboard layout overrides the provider with `profiles.locale`.
- Dates/analytics helpers that take locale: `tanggal*`, `namaBulan*`, `byCategory`, `buildAnalyticsSnapshot`, `debtDueLabel`, export builders.
- Do not translate user-entered names.

## UI conventions

- `components/ui/*`: primitives (Button, Card, Dialog, AlertDialog, Select, MoneyInput, SubmitButton).
- `components/shared/*`: `Money`, `MonthPicker`, `CategorySelect`, `PageHeader`, `MetricCard`, `TabNav`.
- Feature folders: `transactions`, `budgets`, `categories`, `incomes`, `debts`, `savings`, `goals`, `analytics`, `settings`, `dashboard`, `layout`, `onboarding`.
- Forms: `useSubmitGuard` + `useRequestId` for double-submit protection; reset state with a keyed child.
- Dialogs use `GuardedDialog`; delete flows use `AlertDialog`.
- Empty/loading/error states exist per route; keep them.

## Shipping new features

- New user-visible features start in Labs: registry entry in `lib/features.ts`
  (`stage: "labs"`), copy under `labs.*`, toggle in `/pengaturan#labs`.
- Gate the UI and every data path with `isFeatureEnabled()` on the server.
- Promote to `released` only with usage plus feedback in `feature_events`, noted in
  `TASK.md`. Retire unused labs after two months.
- Every release gets a script in `docs/test-case/<feature>.md` with both locales.
- Ship a usable slice behind a flag over one big flag.
- Local first. `origin/main` auto-deploys. Do not commit or push without an explicit
  release request. Verify with the local password login, then re-check the Google path.

## Auth and security
- `proxy.ts` protects dashboard routes (not `middleware.ts`).
- Server client: `createClient()` from `lib/supabase/server.ts` (per request, uncached); browser: `lib/supabase/client.ts`.
- Every table has per-user RLS; every action scopes by `user_id`.
- OAuth redirect stays `${NEXT_PUBLIC_SITE_URL}/auth/callback`.
- Account deletion is on hold (UI removed, action stubbed, no service-role key needed).

## Where to look

| Change | Files |
| --- | --- |
| Page/header/layout | `app/(dashboard)/<feature>/page.tsx` |
| Read/query | `lib/data.ts` |
| Mutation | `lib/actions/<feature>.ts` + `helpers.ts` |
| Input rules | `lib/validation.ts` |
| Aggregates/labels | `lib/analytics.ts` |
| Dates/currency | `lib/format.ts`, `lib/currency*.ts`, `<Money>` |
| Copy | `lib/i18n/dictionaries.ts` |
| Feature lab / gate | `lib/features.ts`, `components/settings/labs-card.tsx` |
| Charts | `components/analytics/*`, `components/dashboard/cash-flow-chart.tsx` |
| Export | `lib/export.ts`, `lib/export-xlsx.ts`, `app/api/export/*` |

## Verification

1. Static checks:
   ```bash
   npx tsc --noEmit
   npm test
   npm run lint
   npm run build
   ```
2. English smoke test (only when copy changes): start `npx next dev -p 3100`, sign in user A via the password grant from `docs/api/.env`, PATCH `profiles.locale='en'`, then fetch a route with cookie `sb-<ref>-auth-token=base64-<base64url(session JSON)>; locale=en` and assert no Indonesian UI markers. Revert the profile locale afterwards.
3. DB changes: apply migrations in order, then run the two-user RLS check.

## Gotchas

- `params`/`searchParams` are Promises in pages.
- `graphify-out/` is an untracked artifact; never edit or commit it.
- Dates are one shape everywhere: `dd-MMM-yyyy` (`11-Nov-2026`), via `tanggal`/`tanggalPendek`. Do not add another format.
- Revalidation is path-map based; add new routes to `REVALIDATE_PATHS` when a scope affects them.
- Don't run the dev server for pure doc edits; static checks are enough.
