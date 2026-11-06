---
name: project-context
description: Use at the start of any task in this repo to recall the stack, routes, data model, auth, currency, migrations, and key file locations without rereading the whole codebase.
---

# Ainzz's Planner Project Context

## Stack

- Next.js 16 App Router, React 19, TypeScript, Turbopack
- Tailwind CSS v4 with CSS variables
- shadcn-style primitives built on Base UI (`@base-ui/react`), not Radix
- Supabase PostgreSQL + Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- Zod validation, Recharts charts, Sonner toasts, Lucide icons
- date-fns with Indonesian locale
- Deployed on Vercel from `origin/main`

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing; signed-in users go to dashboard |
| `/login` | Google OAuth sign-in |
| `/auth/callback` | Supabase OAuth callback |
| `/dashboard` | Metrics, trend, categories, recent transactions, budget/goal/debt widgets |
| `/transaksi` | Month-based ledger with CRUD and filters |
| `/anggaran` | Monthly budgets per expense category |
| `/hutang` | Debts with due dates and unpaid/paid tabs |
| `/tabungan` | Savings goals, contributions, status tabs |
| `/analisis` | 1/3/6/12-month analytics |
| `/histori` | Date-range ledger with CSV/XLSX export |
| `/kategori` | Category management |
| `/pengaturan` | Profile, avatar, locale, theme, currency |
| `/api/export`, `/api/export/xlsx` | Authenticated exports |

## Data model

- `profiles` (1:1 auth.users): display name, avatar path, currency, locale, theme
- `categories`: per-user income/expense/savings, default protection, color
- `transactions`: type + positive amount + category + occurred_on
- `budgets`: unique per user/category/month, expense only
- `savings_goals` + `goal_contributions`: contribution creates a savings transaction via RPC
- `debts`: counterparty, amount, due_date, unpaid/paid, paid_at
- `monthly_summary`: security-invoker view over transactions

All money is stored in **IDR**. Display currency is a presentation concern.

## Auth and security

- `proxy.ts` protects dashboard routes.
- Server actions use `requireUser()` and scope every write by `user_id`.
- Every table has per-user RLS.
- Export APIs return JSON `401` when signed out.
- Account deletion is **on hold**: UI removed, action commented/stubbed, no service-role key required.

## Currency system

- `lib/currency.ts` (client-safe): metadata, fallback rates, `toBase`, `fromBase`, `formatMoney`, `formatMoneyShort`, `formatRate`.
- `lib/currency-server.ts` (server-only): `getRates()` with `unstable_cache` (6h), 5s timeout, fallback snapshot.
- `components/providers/currency-provider.tsx`: context from dashboard layout; `useCurrency()`.
- `components/shared/money.tsx`: `<Money value={idrAmount} />` for server components.
- Forms convert input with `toBase()`; exports include currency, rate, and IDR base.
- Settings persists `profiles.currency`; a `currency` cookie mirrors it.

## Key files

- `lib/data.ts` — all reads and view models
- `lib/actions/*.ts` — mutations
- `lib/actions/helpers.ts` — `requireUser`, `verifyCategoryKind`, `revalidateFinance`
- `lib/validation.ts` — Zod schemas
- `lib/analytics.ts` — pure aggregation (`budgetStatuses`, `debtHealth`, `totalsByMonth`)
- `lib/format.ts` — `rupiah` (legacy IDR), dates, month helpers
- `lib/export.ts`, `lib/export-xlsx.ts` — CSV/XLSX
- `components/nav.ts` — sidebar items
- `app/(dashboard)/layout.tsx` — profile, avatar, currency provider
- `supabase/migrations/` — `0001_init`, `0002_hardening`, `0003_profile_preferences`, `0004_debts`

## Current pending items

- Apply `0003_profile_preferences.sql` and `0004_debts.sql` to the linked Supabase project if not already applied.
- Account deletion remains paused.
- Full app i18n is partial (profile menu/settings only).
- Optional Vitest coverage for pure helpers is not set up.

## Verification

```bash
npm run lint
npm run build
```

Database work: apply migrations to a fresh project and verify two-user RLS.

## Source of truth

Always read the relevant section of `TASK.md` and `AGENTS.md` before changing behavior. `TASK.md` is the roadmap; this skill is only a map.
