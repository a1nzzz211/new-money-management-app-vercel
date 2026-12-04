# Project Tasks & Roadmap: Ainzz's Planner

> **Notice for AI Agents & Developers**:  
> This file contains the complete, up-to-date roadmap, architecture context, completed milestones, and actionable backlog for the **Ainzz's Planner** application. Always refer to this document alongside `AGENTS.md` before starting any new task.

---

## 1. Project Overview & Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, React 19)
- **Language**: TypeScript (`tsconfig.json`, `@/*` alias)
- **Styling**: Tailwind CSS with CSS variables, Lucide React icons
- **UI Components**: shadcn-style Base UI primitives (`@base-ui/react` in `components/ui/`)
- **Backend & Auth**: Supabase (PostgreSQL, Row Level Security, Google OAuth, `@supabase/ssr`)
- **Validation**: Zod (`lib/validation.ts`)
- **Charts**: Recharts (`components/dashboard/trend-chart.tsx`, etc.)
- **Notifications**: Sonner (`toast` from `sonner`)
- **Language & Locale**: Indonesian (IDR currency `Rp`, dates formatted with `date-fns/locale/id`)

---

## 2. Completed Milestones (✅)

### 2.1 Foundation & Architecture
- [x] Next.js 16 App Router scaffolding with TypeScript & Tailwind CSS.
- [x] UI component library installed in `components/ui/` (Button, Dialog, AlertDialog, Sheet, Input, Label, Badge, Card, Table, Select, Popover, Progress, Sonner, etc.).
- [x] Supabase server & client factories (`lib/supabase/server.ts`, `lib/supabase/client.ts`).
- [x] Route protection proxy (`proxy.ts` replacing legacy middleware) with public path guards (`/`, `/login`, `/auth`).
- [x] Helper utilities:
  - Indonesian currency & date formatting (`lib/format.ts`).
  - Zod schemas and TypeScript types (`lib/validation.ts`, `lib/types.ts`).
  - Analytics calculation utilities (`lib/analytics.ts`).
  - Centralized database query helpers (`lib/data.ts`).
- [x] Complete SQL migration schema written (`supabase/migrations/0001_init.sql`) with tables, triggers, RPC function, and RLS policies.

### 2.2 Authentication & App Shell
- [x] Landing page with hero CTA and automated auth redirect (`app/page.tsx`).
- [x] Login page with Google OAuth trigger (`app/(auth)/login/page.tsx`, `lib/auth/actions.ts`).
- [x] OAuth callback route handler (`app/auth/callback/route.ts`).
- [x] Protected dashboard layout with user profile retrieval (`app/(dashboard)/layout.tsx`).
- [x] Responsive app shell (`components/layout/dashboard-shell.tsx`) with desktop sidebar, mobile drawer sheet, and topbar (`components/layout/topbar.tsx`). The header profile is a static placeholder until the post-MVP backlog (3.12); logout stays accessible via the separate "Keluar" button.
- [x] Central navigation definitions (`components/nav.ts`).

### 2.3 Dashboard Overview (`/dashboard`)
- [x] Overview page (`app/(dashboard)/dashboard/page.tsx`) with 4 metric cards:
  - Saldo Bersih (Net Cash Flow)
  - Total Pemasukan (+ MoM%)
  - Total Pengeluaran (+ MoM%)
  - Total Tabungan (+ Savings Rate%)
- [x] 6-Month Income vs Expense Trend Bar Chart (`components/dashboard/trend-chart.tsx`).
- [x] Top 5 Category Spending Breakdown with progress bars (`components/dashboard/category-breakdown.tsx`).
- [x] Recent Transactions List widget (`components/dashboard/recent-transactions.tsx`).
- [x] Monthly Budget Health widget (`components/dashboard/budget-summary-widget.tsx`).
- [x] Savings Goals widget with progress percentages (`components/dashboard/goals-summary-widget.tsx`).

### 2.4 Transaction System (`/transaksi`)
- [x] Server actions with Zod validation and cache revalidation (`lib/actions/transactions.ts`):
  - `createTransaction`
  - `updateTransaction`
  - `deleteTransaction`
- [x] Add/Edit transaction modal (`components/transactions/transaction-dialog.tsx`) with type toggle (Pengeluaran, Pemasukan, Tabungan), dynamic categories, Rupiah live preview, and date input.
- [x] Delete confirmation dialog (`components/transactions/delete-transaction-dialog.tsx`).
- [x] Search & filter bar (`components/transactions/transaction-filters.tsx`) supporting search text, month, type, and category filters via URL search params.
- [x] Financial summary banner (`components/transactions/transaction-stats.tsx`) displaying Arus Kas Bersih, Pemasukan, Pengeluaran, and Tabungan.
- [x] Transaction data table (`components/transactions/transaction-table.tsx`) with colored badges, date formatting, pagination, and empty state.
- [x] Transaction page (`app/(dashboard)/transaksi/page.tsx`).

### 2.5 Shared Infrastructure Ready for Remaining Modules
These helpers already existed and are consumed by the dashboard. Budget and goal helpers are now also used by the completed `/anggaran` (P1) and `/tabungan` (P2) pages; category CRUD remains dashboard-only until P5:

- [x] `listBudgetsForMonth()` in `lib/data.ts` — consumed by `/anggaran` and the dashboard widget.
- [x] `listGoalsWithProgress()` and `getGoalTotals()` in `lib/data.ts`.
- [x] `budgetStatuses()`, `largestExpense()`, `requiredPerMonth()`, `byCategory()`, `totalsByMonth()` in `lib/analytics.ts`.
- [x] Zod schemas for budgets, goals, contributions, and categories in `lib/validation.ts`.
- [x] Database tables, RLS, `contribute_to_goal` RPC, and `monthly_summary` view in `supabase/migrations/0001_init.sql`.
- [x] Dashboard widgets consume budget/goal helpers and link to `/anggaran` and `/tabungan`.

> ✅ **Dead links resolved**: `/anggaran` (P1), `/tabungan` (P2), `/analisis` (P3), `/histori` (P4), and `/kategori` (P5) are now fully implemented.

### 2.6 Environment, Database & Tooling Progress (2026-10-27)
- [x] Supabase project connected via `.env.local`; Auth health check returns HTTP 200.
- [x] Google OAuth sign-in confirmed through authenticated requests in the dev server logs.
- [x] `0001_init.sql` hardened (expression unique index, `extract(day from month)` check, `security_invoker` view, idempotent policy drops) and applied to the linked project.
- [x] RLS enabled on all app tables with the migration's policies.
- [x] Global typography switched from Geist to Roboto / Roboto Mono (`app/layout.tsx`, `app/globals.css`).
- [x] `npm run lint` and `npm run build` pass.
- [x] Local dev server runs at `http://localhost:3000`.

### 2.7 REST / RLS Smoke Test Execution (2026-11-02)
- [x] Seeded sample data for the two smoke-test users via `supabase/seed-user-data.sql` (categories, transactions for two months, budgets, goals, contributions). Re-runnable and tagged `[seed]`.
- [x] Configured `docs/api/.env` (gitignored) and `.vscode/settings.json` (`rest-client.dotenvPath`) so `docs/api/smoke.http` resolves its variables.
- [x] Executed the full smoke sequence against the linked Supabase project: **29/29 checks passed**.
  - Own reads: user A saw 13 categories, 16 transactions, 5 budgets, 2 goals, 2 contributions, 6 monthly-summary rows.
  - Cross-user reads (A → B): `200` + `[]` for categories, transactions, budgets, savings goals, profiles, and `monthly_summary`.
  - Cross-user writes: PATCH/DELETE on B's row returned `[]`; B's row remained unchanged; insert with B's `user_id` returned `403` / `42501`.
  - Anonymous reads (apikey only): `200` + `[]` for transactions and `monthly_summary`.
  - `contribute_to_goal` RPC returned a transaction UUID; all disposable test rows were cleaned up.
- [x] Disposable test rows created by the run were deleted; seeded demo data was left in place for manual UI testing.

### 2.8 Profile Menu & Settings MVP (2026-11-02)
- [x] Migration `supabase/migrations/0003_profile_preferences.sql`: `profiles.locale` (`id`/`en`), `profiles.theme` (`system`/`light`/`dark`), guarded currency check (`IDR/MYR/USD/EUR/JPY/CNY`), private `avatars` bucket (2 MB, JPEG/PNG/WebP), and folder-scoped storage RLS.
- [x] Types, Zod schemas, and server actions (`lib/actions/profile.ts`): display name, preferences (locale/theme), avatar upload/remove.
- [x] Private avatar resolution: store the storage path in `profiles.avatar_url`, sign it server-side, pass a short-lived URL to the header/settings; OAuth URLs still work unchanged.
- [x] Header profile menu (`components/layout/profile-menu.tsx`): name/email header, Bahasa Indonesia/English switcher, Pengaturan link, and Keluar. The separate logout button was removed.
- [x] `/pengaturan` page with profile name form, avatar uploader, and language/theme preferences; added `loading.tsx` and `error.tsx`.
- [x] Locale + theme cookies drive `<html lang>` and the default theme; next-themes applies changes instantly.
- [x] Partial i18n for the profile menu and settings page only (typed `id`/`en` dictionaries). Full app translation remains deferred.
- [x] **Apply `0003_profile_preferences.sql` to the linked Supabase project** before using the settings page or avatar upload.
  - **Applied.** `profiles.locale` is in use and later migrations (`0005`–`0011`) build on it.
- [x] Not included in this MVP: full app i18n, security/data sections, and account deletion (see 3.12.5).
  - **Updated 2026-11-07:** full `id`/`en` i18n shipped; data download added; account deletion still on hold.

### 2.9 Hutang/Tagihan Tracking (`/hutang`) (2026-11-03)
- [x] Migration `supabase/migrations/0004_debts.sql`: `debts` table, due-date/created indexes, `updated_at` trigger, `paid_at` consistency check, and idempotent per-user RLS.
- [x] Types, Zod schemas, and server actions (`lib/actions/debts.ts`): create/update/delete, settle/reopen, all scoped by `user_id`.
- [x] Data and analytics helpers: `listDebts`, `getClosestUnpaidDebt`, `daysUntilDue`, `debtHealth`, `debtDueLabel`, `getDebtTotals`.
- [x] `/hutang` page with Jenis tabs (Belum Lunas / Lunas / Semua), stats cards, debt grid, add/edit/delete dialogs, and paid toggle; `loading.tsx` + `error.tsx`.
- [x] Dashboard "Pengingat Hutang/Tagihan" widget showing the closest unpaid debt, with an empty state and `/hutang` link.
- [x] "Hutang" added to `NAV_ITEMS`; README routes and migrations updated.
- [x] **Apply `0004_debts.sql` to the linked Supabase project** before using the page.
  - **Applied.** Debts/payments are in use; later migrations `0005`–`0011` were applied after it.

### 2.10 Logout Confirmation (2026-11-03)
- [x] Header "Keluar" opens a confirmation dialog before calling `signOut`.
- [x] Login page keeps a confirmation message for the (currently disabled) delete-account redirect.

### 2.11 Multi-Currency Display (2026-11-03)
- [x] `lib/currency.ts`: currency metadata, cached server-side rates with fallback, conversion, and formatting helpers.
- [x] `CurrencyProvider` + `<Money>`/`useCurrency()` convert every displayed amount without rewriting stored IDR values.
- [x] Currency selector on `/pengaturan` (IDR/MYR/USD/EUR/JPY/CNY) with rate source and `asOf` date.
- [x] Forms enter amounts in the selected currency and convert to IDR on submit; CSV/XLSX exports include currency, rate, and base IDR columns.
- [ ] Account deletion remains on hold (see 3.12.5.6); no service-role key is required.

### 2.12 Public Feature Page, Branding & ToS (2026-11-03)
- [x] Public `/fitur` page with detailed feature overview, how-it-works steps, development notice, and login CTA.
- [x] Landing CTA "Pelajari Lebih Lanjut" now opens `/fitur`; "Mulai dengan Google" routes to `/login`.
- [x] App logo (`public/app-logo.jpg`) used in the landing header/hero, login, and dashboard sidebar; `app/icon.png` + `app/apple-icon.png` generated for the browser icon.
- [x] Theme tokens aligned with the logo palette: near-black `#171717`, white, and red `#ff2c33` via `--brand`.
- [x] `/login` requires a ToS acknowledgement checkbox; the "Syarat & Ketentuan" link opens a modal explaining that the app is still in development and should be used with caution.
- [x] Shared `SiteFooter` shows the copyright and `@a1nzzz211` watermark on landing, login, dashboard, and `/fitur`.

---

## 3. Remaining Tasks & Action Plan (⏳)

> **Last audited**: 2026-11-01. This section is the execution source of truth.
> Update checkboxes as work lands. Keep the order unless a task explicitly says it can be parallelized.
> **Top priority (2026-11-01)**: Debt tracking at `/hutang` — full spec in 3.3.1. **Implemented 2026-11-03**; migration `0004` is applied.

### 3.1 Status Snapshot

| Module | Route | Status | Foundation present | Main blockers |
|---|---|---|---|---|
| Cross-cutting hardening | — | 🟢 Complete | P0.1–P0.6 implemented; `0002_hardening.sql` applied 2026-10-31 | None for app code |
| Hutang & Piutang | `/hutang` | 🟢 Built (2026-11-03), receivables + auto category 2026-11-11 | Actions, UI, page, tabs, dashboard reminder; migrations `0004`–`0008` | Migrations applied (`0004`–`0017`) |
| Anggaran | `/anggaran` | 🟢 Built; percent + modes 2026-11-03 | Actions, UI, page, month picker, flexible/strict enforcement | None |
| Tabungan | `/tabungan` | 🟢 Rebuilt 2026-11-03 as savings accounts | Bank/deposito/investment/cash accounts, deposit/withdraw, balances | None |
| Target | `/goals` | 🟢 Split from Tabungan 2026-11-03 | Target planner, funding into a savings account | None |
| Pemasukan | `/pemasukan` | 🟢 Built 2026-11-03, bills + month-end paydays 2026-11-11 | Monthly income and expense schedules, idempotent posting, day 29-31 clamping | None |
| Analisis | `/analisis` | 🟢 Built | Range-aware queries, adherence helper, Recharts, page | None |
| Histori, CSV & XLSX | merged into `/transaksi` | 🟢 Merged 2026-11-10 (3.30.3) | Sortable range queries, CSV/XLSX helpers, export routes | None |
| Kategori | merged into `/pengaturan` | 🟢 Merged 2026-11-10 (3.30.4) | Actions, grouped UI, usage counts, fallback reassignment | None |
| Profil & Pengaturan | `/pengaturan` | 🟡 MVP built (2026-11-02), multi-currency 2026-11-03 | Profile menu + logout confirmation, name/avatar forms, locale/theme/currency preferences, JSON data export, notification settings | Migrations applied; delete account on hold; bilingual `id`/`en` complete |
| Notifikasi (in-app) | Bell in topbar | 🟢 Built + live 2026-11-07 | Daily debt digest, unread badge, mark-as-read, lead-time preferences | None; `0012_notifications.sql` applied and verified |
| Product direction (3.30) | `/dashboard`, `/hutang`, `/transaksi`, `/pengaturan` | 🟢 Shipped 2026-11-11 | `safeToSpend`, debt direction, `/histori` merge, `/kategori` move, day 29-31 paydays | None |
| Supabase production | — | 🟢 Deployed | `0001` + `0002` applied; Google OAuth working; Vercel production live at `new-money-management-app-vercel.vercel.app` | RLS read + write isolation verified in production 2026-11-01 (tables, `monthly_summary`, cross-user write probe); full REST smoke (including anonymous sessions) passed 2026-11-02 |

### 3.2 Execution Order, Dependencies & Definition of Done

```mermaid
flowchart TD
    P0["P0 · Cross-cutting hardening"] --> PH["PH · Hutang (/hutang) · TOP PRIORITY"]
    P0 --> P1["P1 · Anggaran (/anggaran)"]
    P0 --> P2["P2 · Tabungan (/tabungan)"]
    P1 --> P3["P3 · Analisis (/analisis)"]
    P2 --> P3
    P3 --> P4["P4 · Histori & CSV (/histori)"]
    P4 --> P5["P5 · Kategori (/kategori)"]
    P5 --> P6["P6 · Supabase Production Setup"]
    P6 --> P7["P7 · Final QA & Release"]
    PH --> P7
```

- PH (Hutang) is the new top-priority feature and should start before any remaining feature polish. It does not block the already-completed P1–P6 modules.

- P0.5 (migration hardening) must be done before any live Supabase testing.
- P1–P5 can be developed in order; P3 depends on budgets and goals being real data producers.
- P6 is the gate before production deployment. P7 runs continuously and again at the end.
- **Definition of Done for every module**:
  - Server actions validate with Zod, scope every query by `user_id`, and revalidate all affected paths.
  - UI copy follows the active locale (`id`/`en`); amounts use `<Money>`; dates use locale-aware `tanggal()`/`tanggalPendek()`.
  - Empty, loading, and error states exist.
  - Responsive at 375 px, 768 px, and 1280 px.
  - `npx tsc --noEmit`, `npm run lint`, and `npm run build` exit with code `0`.
  - TASK.md checkboxes and README (if user-facing behavior changed) are updated.

---

### 3.3 Priority 0 — Cross-Cutting Hardening (do first)

**Goal**: Remove shared blockers and correctness gaps before building feature pages.

- [x] **P0.1 Shared month picker (`components/shared/month-picker.tsx`)**
  - Client component reading/writing the `month` URL search param (`yyyy-MM`).
  - Prev/next arrows, dropdown for the last 12 months, default `bulanIni()`.
  - Remove `month` param when selecting the current month (keeps URLs clean).
  - Reuse in `/anggaran`, `/analisis`, and `/histori`.
  - **Completed 2026-10-28.** Ready for P1/P3/P4 pages.

- [x] **P0.2 Shared action helpers (`lib/actions/helpers.ts`)**
  - `requireUser()` → returns `{ supabase, user }` or a standard `ActionResult` error.
  - `revalidateFinance()` → revalidates the full matrix:
    - Transactions → `/transaksi`, `/dashboard`, `/anggaran`, `/analisis`, `/histori`.
    - Budgets → `/anggaran`, `/dashboard`, `/analisis`.
    - Goals/contributions → `/tabungan`, `/dashboard`, `/analisis`, `/transaksi`.
    - Categories → `/kategori`, `/transaksi`, `/anggaran`, `/analisis`, `/dashboard`.
  - Refactor `lib/actions/transactions.ts` to use it. **Current gap**: transaction mutations do not revalidate `/anggaran`.
  - **Completed 2026-10-28.** `transactions.ts` now uses `requireUser()` + `revalidateFinance("transactions")`, which includes `/anggaran`.

- [x] **P0.3 Validation hardening (security & data integrity)**
  - In `createTransaction` / `updateTransaction`, verify the category:
    - exists,
    - belongs to the authenticated user,
    - `category.kind === transaction.type`.
  - In budget actions, only allow categories with `kind = 'expense'`.
  - Return Indonesian errors for cross-user or mismatched-kind attempts.
  - **Completed 2026-10-28.** Shared `verifyCategoryKind()` lives in `lib/actions/helpers.ts`. Budget actions do not exist yet; P1.1 must call `verifyCategoryKind(..., "expense")`.

- [x] **P0.4 Analytics semantics fixes (`lib/analytics.ts`)**
  - `budgetStatuses()`: change `over` to `spent > limit` (currently `>=` marks exactly-at-limit as over-budget).
  - Add a stable status field: `safe` (`usedPct < 0.8`), `warning` (`0.8 <= usedPct <= 1`), `over` (`usedPct > 1`).
  - Decide and document savings-rate semantics:
    - Current `savingsRate = net / income`, where `net = income - expense - savings`, i.e. it is actually a **net margin**, not a savings rate.
    - Recommended: add `savingsRate = savings / income` and `netMargin = net / income`. Use `savingsRate` for the dashboard "Rasio tabungan" and analytics; keep `net` for "Saldo Bersih".
    - Apply the same change in both `totalsByMonth()` and `totalsFromSummary()`; extract shared finalization logic to prevent drift.
  - Update dashboard copy if the semantic decision changes the displayed number.
  - **Completed 2026-10-28.** `MonthTotals` now carries `savingsRate` (savings/income) and `netMargin` (net/income); both aggregators share `finalizeTotals()`. `BudgetStatus.status` is used by the dashboard widget. Month-range calculation now reuses `rentangBulan()`/`bulanIni()` to avoid the UTC/local boundary drift from R10.

- [x] **P0.5 Database migration hardening (BLOCKER) — `supabase/migrations/0001_init.sql`**
  - **Completed 2026-10-27.** The script failed on a fresh PostgreSQL/Supabase project. The fixes below are now in the repo:
  - **2026-10-28 update:** `0001_init.sql` remains the canonical fresh-install schema. Because the initial migration was already applied to the existing project, the fixes are also packaged as an idempotent `supabase/migrations/0002_hardening.sql`. **Apply `0002_hardening.sql` to the linked project before further DB work.** It is safe to re-run and includes a duplicate-name pre-check for the category unique index.
    1. `budgets.month` check uses `day(month)`, which is not a PostgreSQL function. Replace with:
       ```sql
       check (extract(day from month) = 1)
       -- or: check (month = date_trunc('month', month)::date)
       ```
    2. `categories` uses `unique (user_id, kind, lower(name))` as a table constraint. PostgreSQL does not allow expressions in table-level unique constraints. Remove it and add:
       ```sql
       create unique index if not exists categories_user_kind_name_key
         on public.categories (user_id, kind, lower(name));
       ```
    3. `monthly_summary` cannot have RLS enabled / policies applied directly on a view. Replace the tail with a security-invoker view:
       ```sql
       create or replace view public.monthly_summary
       with (security_invoker = true) as
       select ...;
       ```
       Remove `alter view ... enable row level security` and `create policy ... on public.monthly_summary`.
    4. Make policies idempotent (`drop policy if exists ...` before `create policy`, or a guarded `do $$` block) so re-running migration scripts does not fail.
  - If `0001_init.sql` has **never** been applied, fix it in place.
  - If it has already been applied, add `supabase/migrations/0002_hardening.sql` instead and document the change.
  - Verify by running the script against a fresh Supabase project or local Supabase stack.

- [x] **P0.6 Dead-link handling (only if deploying before all modules exist)**
  - Create lightweight "Segera Hadir" placeholder pages for unbuilt routes, or hide not-yet-built items from `NAV_ITEMS`.
  - Remove this task once P1–P5 are complete.
  - **Completed 2026-10-28.** Added `components/shared/coming-soon.tsx` and placeholder pages for `/anggaran`, `/tabungan`, `/analisis`, `/histori`, and `/kategori` so navigation no longer 404s.

**P0 acceptance criteria**
- [x] `npm run lint` and `npm run build` pass.
- [x] Migration applies cleanly to a fresh database.
- [x] Exactly-at-limit budgets are `warning`, not `over`.
- [x] A transaction cannot reference another user's category or a category of the wrong kind.
- [x] Adding/editing/deleting a transaction refreshes `/anggaran`.

---

### 3.3.1 Top Priority — Fitur Hutang (`/hutang`) (requested 2026-11-01)

**Goal**: Let users record debts they owe, track to whom and when each debt is due, and surface the closest unpaid debt on the dashboard so it is never missed.

**Files**
- `supabase/migrations/0004_debts.sql` (new — `0003` is reserved by 3.12.5.1, so use the next free number at implementation time)
- `lib/actions/debts.ts` (new)
- `components/debts/debt-dialog.tsx`, `debt-card.tsx`, `debt-list.tsx`, `delete-debt-dialog.tsx`, `debt-stats.tsx` (new)
- `components/dashboard/closest-debt-widget.tsx` (new)
- `app/(dashboard)/hutang/page.tsx` (new) + `loading.tsx` + `error.tsx`
- Updated: `components/nav.ts`, `lib/types.ts`, `lib/validation.ts`, `lib/data.ts`, `lib/analytics.ts`, `lib/actions/helpers.ts`, `app/(dashboard)/dashboard/page.tsx`

**Action plan** (completed 2026-11-03)
- [x] **PH.1 Database, types & validation**
  - `debts` table: `id uuid pk`, `user_id uuid references auth.users on delete cascade`, `counterparty text not null` (to whom), `amount numeric(14,2) not null check (amount > 0)`, `due_date date not null`, `notes text null`, `status text not null default 'unpaid' check (status in ('unpaid','paid'))`, `paid_at timestamptz null`, `created_at`/`updated_at`.
  - Indexes: `(user_id, status, due_date)` for the closest-debt query and `(user_id, created_at desc)` for the list.
  - RLS enabled with per-user policies (`auth.uid() = user_id`) for select/insert/update/delete; idempotent policy drops like `0002_hardening.sql`.
  - `Debt` / `DebtStatus` in `lib/types.ts`; `debtSchema` (counterparty 1–120 chars, amount > 0, valid ISO `due_date`, optional notes ≤ 500) and status schema in `lib/validation.ts`.
  - **Completed.** Added `0004_debts.sql`, an `updated_at` trigger, and a `paid_at`/`status` consistency check. **Apply `0004_debts.sql` to the linked Supabase project before using `/hutang`.**
- [x] **PH.2 Server actions (`lib/actions/debts.ts`)**
  - `createDebt`, `updateDebt`, `deleteDebt`, `settleDebt` / `reopenDebt` using `requireUser()`; scope every write with `.eq("user_id", user.id)`.
  - Indonesian success/error messages; reject zero/negative amounts; normalize the date to `yyyy-MM-dd`.
  - Extend `revalidateFinance()` with a `"debts"` case that revalidates `/hutang` and `/dashboard`.
- [x] **PH.3 Data & analytics helpers**
  - `listDebts(client, { status })` and `getClosestUnpaidDebt(client)` (nearest `due_date` where `status = 'unpaid'`, `limit 1`).
  - `daysUntilDue(dueDate)` plus a status helper: `overdue` (before today), `dueSoon` (0–7 days), `upcoming` (> 7 days), `paid`.
  - `getDebtTotals()` for the stats cards.
  - **Completed.** Pure helpers live in `lib/analytics.ts` (`daysUntilDue`, `debtHealth`, `debtDueLabel`, `getDebtTotals(debts)`); reads live in `lib/data.ts`.
- [x] **PH.4 UI (`components/debts/`)**
  - `debt-dialog.tsx`: add/edit with Jumlah hutang (Rupiah live preview), Kepada siapa, Jatuh tempo (date), and optional catatan.
  - `debt-card.tsx`: counterparty, amount, due date, countdown/status badge (Terlambat / Jatuh tempo dalam X hari / Akan datang / Lunas), edit/delete + "Tandai lunas".
  - `debt-stats.tsx`: Total Hutang Aktif, Jatuh Tempo 7 Hari, Terlambat, Jumlah Pemberi Hutang.
  - `delete-debt-dialog.tsx`: confirmation with counterparty and amount.
  - Empty/loading/error states; responsive grid.
- [x] **PH.5 Page (`app/(dashboard)/hutang/page.tsx`)**
  - Status tabs via `?status=unpaid|paid|all` (default `unpaid`), sorted by `due_date` ascending.
  - Header + stats + "Tambah Hutang" button + debt grid.
  - Empty state copy: "Belum ada hutang tercatat" + CTA.
  - **Completed.** Added `loading.tsx` and `error.tsx`.
- [x] **PH.6 Navigation**
  - Add "Hutang" (`/hutang`, Lucide `HandCoins` or `Receipt`) to `NAV_ITEMS` in `components/nav.ts`, keeping the existing Indonesian ordering.
- [x] **PH.7 Dashboard reminder card**
  - `closest-debt-widget.tsx`: show the nearest unpaid debt (counterparty, amount, due date, countdown, overdue highlight), or a calm empty state + "Catat hutang" CTA when none.
  - Render on `/dashboard` alongside the budget/goal widgets and link to `/hutang`.
  - Reuse the existing `Card` primitives, `rupiah()`, and `tanggal()`.
- [x] **PH.8 Docs**
  - Update the README routes list and this checklist once the feature lands.

**Acceptance criteria**
- [x] A user can add a debt with amount, counterparty, and due date; it appears immediately on `/hutang`.
- [x] Editing and deleting a debt refreshes the list, stats, and dashboard card.
- [x] "Tandai lunas" removes the debt from the closest-debt reminder and from the default `unpaid` tab.
- [x] The dashboard card always shows the closest unpaid debt by due date; overdue debts are visually prioritized and labelled "Terlambat".
- [x] Every query is scoped by `user_id` and protected by RLS; cross-user access is impossible.
- [x] Empty/loading/error states exist; responsive at 375/768/1280 px.
- [x] `npm run lint` and `npm run build` exit `0`.
- [x] Apply `0004_debts.sql` to the linked Supabase project (required before the UI can persist data).
  - **Applied**; `0005`–`0011` were applied afterwards.

**Edge cases**
- No unpaid debts → the dashboard card shows an empty state, never a blank card.
- Due date today → "Jatuh tempo hari ini"; past → "Terlambat X hari".
- Multiple debts with the same due date → stable secondary sort by amount/created_at.
- Zero or negative amount → rejected by Zod and the database check.
- Very large amount → `numeric(14,2)` with `rupiah()` formatting.
- Deleting a user cascades their debts (no orphan rows).

---

### 3.4 Priority 1 — Fitur Anggaran (`/anggaran`)

**Goal**: Allow users to set monthly spending limits per expense category, track progress in real time, and get warned when approaching or exceeding limits.

**Files**
- `lib/actions/budgets.ts` (new)
- `components/budgets/budget-dialog.tsx`
- `components/budgets/delete-budget-dialog.tsx`
- `components/budgets/budget-card.tsx` (or `budget-list.tsx`)
- `components/budgets/budget-stats.tsx`
- `app/(dashboard)/anggaran/page.tsx`
- Optional: `app/(dashboard)/anggaran/loading.tsx`

**Action plan**
- [x] **1.1 Server actions (`lib/actions/budgets.ts`)**
  - `createBudget(values)`: parse with `budgetSchema`; normalize month to `${month}-01`; verify expense category ownership; translate unique-constraint violation (`23505`) into "Anggaran untuk kategori ini sudah ada di bulan tersebut".
  - `updateBudget(id, values)`: scope by `id` + `user_id`; keep category/month immutable in edit mode (only limit changes) to avoid duplicate conflicts.
  - `deleteBudget(id)`: scope by `id` + `user_id`.
  - Use `revalidateFinance()`; revalidate `/anggaran`, `/dashboard`, `/analisis`.
  - **Completed 2026-10-28.**
- [x] **1.2 Data helpers**
  - Reuse `listBudgetsForMonth(client, month)` (already implemented).
  - Fetch budgets and month transactions in parallel on the page.
  - Verify `budgetStatuses()` output after P0.4.
  - **Completed 2026-10-28.** Page fetches budgets, month transactions, and expense categories in parallel.
- [x] **1.3 UI components (`components/budgets/`)**
  - `budget-dialog.tsx`: add/edit limit. Add mode shows expense categories that do not already have a budget for the selected month; edit mode only edits the nominal.
  - `delete-budget-dialog.tsx`: confirmation with category and limit.
  - `budget-card.tsx`: category color dot, limit vs spent, remaining, progress bar, status badge.
    - `< 80%` → green "Aman".
    - `80%–100%` → yellow "Mendekati Batas".
    - `> 100%` → red "Melebihi Batas" plus overage amount.
  - `budget-stats.tsx`: Total Anggaran, Total Terpakai, Sisa Anggaran, Kategori Melebihi Batas.
  - Use the shared `MonthPicker` from P0.1.
  - **Completed 2026-10-28.** Added `budget-list.tsx` to own dialog state and the empty state.
- [x] **1.4 Page (`app/(dashboard)/anggaran/page.tsx`)**
  - Read `month` from `searchParams` (Promise in Next.js 16); default `bulanIni()`; validate `yyyy-MM` and fall back to current month.
  - Parallel fetch budgets + month transactions.
  - Render header, stats, month picker, budget grid, and "Tambah Anggaran" button.
  - Empty state: "Belum ada anggaran bulan ini" + CTA.
  - **Completed 2026-10-28.** Also added `loading.tsx` (skeleton cards) and `error.tsx` (retry state).
- [x] **1.5 Integration**
  - Ensure P0.2 adds `/anggaran` to transaction revalidation.
  - Dashboard budget widget already renders these rows; confirm it reflects changes.
  - **Completed 2026-10-28.** Transaction mutations already revalidate `/anggaran` via `revalidateFinance("transactions")`; budget mutations use `revalidateFinance("budgets")`.

**Acceptance criteria**
- [x] One budget per category per month; duplicate attempts show a friendly message.
- [x] Create/edit/delete updates the list, stats, and dashboard widget.
- [x] Spent amount matches expense transactions in the selected month.
- [x] Progress colors and labels match the thresholds.
- [x] Month switching works via URL and survives refresh.

**Edge cases**
- Invalid `month` param → fallback, no crash.
- Category deleted → its budget cascades away (database behavior).
- Month with no budgets → empty state; month with budgets but no transactions → 0% used.
- Exactly 100% used is "Mendekati Batas", not "Melebihi Batas".

---

### 3.5 Priority 2 — Fitur Tabungan / Target Finansial (`/tabungan`)

**Goal**: Enable users to create savings goals, record contributions (which also create savings transactions), and view target timelines.

**Files**
- `lib/actions/goals.ts` (new)
- `components/goals/goal-dialog.tsx`
- `components/goals/contribution-dialog.tsx`
- `components/goals/delete-goal-dialog.tsx`
- `components/goals/goal-card.tsx`
- `components/goals/goal-stats.tsx`
- `app/(dashboard)/tabungan/page.tsx`

**Action plan**
- [x] **2.1 Server actions (`lib/actions/goals.ts`)**
  - `createGoal` / `updateGoal`: parse with `goalSchema`; normalize empty deadline to `null`.
  - `deleteGoal`: scope by `user_id`. Use a confirmation that explains contributions are removed and historical savings transactions remain in `/transaksi` (decide and document this behavior).
  - `contributeToGoal`: parse with `contributionSchema`; ensure the goal is owned by the user and `status = 'active'`; call `contribute_to_goal` RPC; surface RPC error messages in Indonesian; revalidate `/tabungan`, `/dashboard`, `/analisis`, `/transaksi`.
  - `updateGoalStatus(id, status)`: validate against `GOAL_STATUSES`; define allowed transitions (recommended: active ↔ archived; achieved → archived; archived → active; never move achieved back to active unless user explicitly reactivates).
  - **Completed 2026-10-28.** Allowed transitions implemented as `active ↔ archived`, `achieved → archived`, `archived → active`; achieved goals cannot be reactivated.
- [x] **2.2 Data helpers**
  - Reuse `listGoalsWithProgress(client)`.
  - Add optional `status` filter to the query, or filter in the page after fetching.
  - **Completed 2026-10-28.** Filtering happens in the page. Added `getGoalUnlinkedContributions()` so cards can flag contributions whose savings transaction was deleted.
- [x] **2.3 UI components (`components/goals/`)**
  - `goal-dialog.tsx`: name, target amount, optional deadline; edit mode prefills.
  - `contribution-dialog.tsx`: amount, date, live Rupiah preview, current progress summary.
  - `delete-goal-dialog.tsx`: confirmation with saved amount and warning about ledger history.
  - `goal-card.tsx`: name, progress bar (cap display at 100%), saved vs target, remaining, deadline countdown, required-per-month estimate using `requiredPerMonth()`, and actions.
  - `goal-stats.tsx`: Total Target Terkumpul, Total Target Aktif, Rata-rata Capaian.
  - **Completed 2026-10-28.** Added `goal-list.tsx` to own dialog state, empty states, and status transitions.
- [x] **2.4 Page (`app/(dashboard)/tabungan/page.tsx`)**
  - Status tabs via search param `?status=active|achieved|archived`, default `active`.
  - Grid of goal cards + "Buat Target" button.
  - Empty states per tab.
  - **Completed 2026-10-28.** Also added `loading.tsx` and `error.tsx`.

**Acceptance criteria**
- [x] Contribution creates exactly one savings transaction and one contribution row via the RPC.
- [x] Goal auto-marks `achieved` when total contributions reach the target.
- [x] Progress and stats update on `/tabungan` and `/dashboard`.
- [x] Status tabs filter correctly and survive refresh.
- [x] Archived/achieved goals cannot receive contributions.

**Edge cases & decisions**
- Deadline in the past: allow saving, but show "Batas waktu terlewat".
- Deadline empty: hide per-month estimate.
- Saved amount above target: show 100% progress and "Tercapai".
- Deleting a savings transaction linked to a contribution: **decided to keep the contribution and progress** (FK is `on delete set null`). The goal card shows "{n} setoran tanpa transaksi terkait" so the state is visible.
- Deleting a goal: contributions cascade, savings transactions remain. The delete dialog explains that ledger transactions stay in `/transaksi`.
- Status transitions: `active ↔ archived`, `achieved → archived`, `archived → active`. Achieved goals cannot be moved back to active.

---

### 3.6 Priority 3 — Fitur Analisis Finansial & Grafik (`/analisis`)

**Goal**: Provide in-depth financial insights: category distribution, spending behavior, savings trends, and budget adherence.

**Files**
- `components/analytics/monthly-trend-chart.tsx`
- `components/analytics/category-pie-chart.tsx`
- `components/analytics/spending-behavior-card.tsx`
- `components/analytics/timeframe-selector.tsx`
- `app/(dashboard)/analisis/page.tsx`
- Additions to `lib/data.ts` and `lib/analytics.ts`

**Action plan**
- [x] **3.1 Range-aware data layer**
  - Read `range` from `searchParams`: `1`, `3`, `6`, or `12` months (default `6`).
  - Fetch transactions since the start of the range with `listTransactionsSince()`.
  - Fetch budgets across the range; add `listBudgetsBetween(client, fromMonth, toMonth)` or query per month.
  - Use `totalsByMonth()` for monthly series and `byCategory()` for the pie chart.
  - Guard against the Supabase default 1,000-row response cap for large ranges; paginate if needed.
  - **Completed 2026-10-28.** `listTransactionsSince()` now paginates in 1,000-row chunks and accepts an optional upper bound; `listBudgetsBetween()` was added.
  - **Performance fix 2026-10-28.** The page fetches the widest range (12 months) once, builds all four range snapshots on the server (`buildAnalyticsSnapshot()`), and the client only switches between pre-aggregated snapshots. Range changes update the URL via `history.replaceState` and never trigger another RSC round trip; charts have animation disabled so switching is instant.
  - **1-month granularity 2026-10-28.** The 1-month snapshot aggregates the trend chart per day (up to today) via `totalsByDay()` / `hariDalamBulan()` instead of rendering a single monthly bar. Labels thin out automatically with `minTickGap` and bars/dots shrink for readability.
- [x] **3.2 Analytics helpers**
  - `budgetAdherence(budgets, txs)`: total limit vs total spent, percentage, over-budget category count.
  - `dailyAverage()`: use the number of days in the selected period, not just elapsed days.
  - Apply the P0.4 savings-rate definition consistently.
  - Add `largestExpense()` usage for "Pengeluaran Terbesar".
  - **Completed 2026-10-28.** Added `budgetAdherence()`, `dailyAverage()`, `daysInRange()`, `emptyMonthTotals()`, and `parseAnalyticsRange()`.
- [x] **3.3 UI components (`components/analytics/`)**
  - `monthly-trend-chart.tsx`: Recharts `ComposedChart` with income/expense bars and savings/net line; reuse tooltip and `rupiahShort` conventions.
  - `category-pie-chart.tsx`: donut chart with category colors, legend, percentage tooltips, and empty state.
  - `spending-behavior-card.tsx`: Pengeluaran Terbesar, Rata-rata Pengeluaran Harian, Rasio Tabungan, Ketaatan Anggaran.
  - `timeframe-selector.tsx`: 1/3/6/12-month pills that update the `range` URL param (no dead state).
  - **Completed 2026-10-28.** Added `analytics-stats.tsx` for the four KPI cards.
- [x] **3.4 Page (`app/(dashboard)/analisis/page.tsx`)**
  - Assemble the timeframe selector, KPI cards, trend chart, pie chart, and behavior card.
  - Responsive grid: charts stack on mobile.
  - Empty state when the selected range has no transactions.
  - **Completed 2026-10-28.** Also added `loading.tsx` and `error.tsx`.

**Acceptance criteria**
- [x] Range selector changes all charts and KPIs consistently.
- [x] Category percentages sum to ~100% (with rounding tolerance).
- [x] Largest expense, daily average, savings rate, and budget adherence are correct for the selected range.
- [x] Budget adherence only includes expense budgets and matching expense transactions.
- [x] Charts render without hydration or Recharts container warnings.

---

### 3.7 Priority 4 — Fitur Histori & Ekspor CSV/XLSX (`/histori`)

**Goal**: Provide a full transaction ledger with date-range filters and reliable CSV/XLSX exports.

**Files**
- `app/api/export/route.ts` (new)
- `lib/export.ts` (optional helpers)
- `components/history/date-range-filter.tsx`
- `components/history/export-csv-button.tsx`
- `components/history/history-table.tsx`
- `app/(dashboard)/histori/page.tsx`

**Action plan**
- [x] **4.1 CSV export (`app/api/export/route.ts`)**
   - `GET` handler with `from` and `to` query params; authenticate with the server Supabase client.
   - Scope by the authenticated user; reject unauthenticated requests.
   - Fetch **all** matching rows, paginating in chunks of 1,000 (Supabase default limit).
   - Columns: `Tanggal, Jenis, Kategori, Nominal, Catatan`.
   - Escape quotes/commas/newlines; prepend UTF-8 BOM (`\uFEFF`) so Excel renders Indonesian characters correctly.
   - Prevent CSV formula injection: prefix cells beginning with `=`, `+`, `-`, or `@` with an apostrophe.
   - Set `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="transaksi-YYYY-MM-DD.csv"`.
   - Return a 400 with an Indonesian message when `from > to`.
   - **Completed 2026-10-30.** Added `lib/export.ts` (cell escaping, formula guard, BOM) and `listAllTransactions()` in `lib/data.ts` for chunked export reads.
- [x] **4.2 UI components (`components/history/`)**
   - `date-range-filter.tsx`: From/To date inputs synced to URL params; validation and "Reset" action.
   - `export-csv-button.tsx`: triggers the route handler with the active filters; disabled when there are no rows.
   - `history-table.tsx`: full ledger with sortable Date and Amount columns (URL `sort`/`dir` or client-side sort), pagination, and empty state.
   - **Completed 2026-10-30.** Sorting is server-side (`sort=date|amount`, `dir=asc|desc`) and pagination preserves the active range and sort.
- [x] **4.3 Page (`app/(dashboard)/histori/page.tsx`)**
   - Read `from`, `to`, `page`, `sort`, `dir` from `searchParams`.
   - Parallel fetch rows/count and category options if needed.
   - Render header, date filter, export button, summary count, and table.
   - Decide the overlap with `/transaksi`: `/transaksi` stays the quick month-based ledger; `/histori` focuses on arbitrary date ranges + export. Reuse table primitives where practical.
   - **Completed 2026-10-30.** Missing/invalid dates default to the full ledger; a reversed range is normalized (swapped) before querying. Added `loading.tsx` and `error.tsx`.
- [x] **4.4 XLSX export with native charts (extension, 2026-10-30)**
   - `app/api/export/xlsx/route.ts`: same auth/range rules as CSV; streams a `.xlsx` attachment.
   - `lib/export-xlsx.ts`: styled "Transaksi" sheet plus a "Ringkasan" sheet (cash-flow totals, expense-by-category, monthly trend) and native Excel pie/column charts.
   - Uses `write-excel-file` (only `fflate`) for workbook generation and `chartsheet` (only `jszip`) for native chart parts. `exceljs` was evaluated and removed because it pulled deprecated transitive packages (`glob`, `inflight`, `rimraf`, `fstream`) and a moderate `uuid` advisory.
   - `/histori` now shows both **Ekspor CSV** and **Ekspor XLSX** buttons.

**Acceptance criteria**
- [x] Date range is inclusive on both ends.
- [x] Export contains only the authenticated user's rows and respects the active filters.
- [x] Excel opens the file with correct Indonesian characters and no mangled currency.
- [x] Sorting and pagination preserve active filters.
- [x] No CSV injection risk.
- [x] XLSX opens without repair prompts and charts are native/editable.
- [x] New export dependencies have no `npm audit` findings.

**Edge cases**
- Empty result → export disabled or a harmless header-only file.
- Very large range → chunked fetch completes without truncation.
- `from`/`to` missing → default to current month or all data, document the choice.

---

### 3.8 Priority 5 — Fitur Manajemen Kategori (`/kategori`)

**Goal**: Let users customize expense, income, and savings categories with colors, while protecting default data.

**Files**
- `lib/actions/categories.ts` (new)
- `components/categories/category-dialog.tsx`
- `components/categories/category-list.tsx`
- `components/categories/delete-category-dialog.tsx`
- `app/(dashboard)/kategori/page.tsx`

**Action plan**
- [x] **5.1 Server actions (`lib/actions/categories.ts`)**
   - `createCategory`: parse with `categorySchema`; friendly duplicate-name message for the same kind.
   - `updateCategory`: scope by `user_id`; block changing `kind` when transactions exist (otherwise historical analytics break).
   - `deleteCategory`:
     - Block `is_default = true` categories server-side, not only in the UI.
     - For custom categories, reassign existing transactions to a fallback category of the same kind (prefer "Lain-lain" for expense / "Lainnya" for income / "Tabungan" for savings), then delete. If no fallback exists, block with an explanatory message.
     - Note: budgets referencing the category cascade-delete; surface this in the confirmation.
   - Revalidate `/kategori`, `/transaksi`, `/anggaran`, `/analisis`, `/dashboard`.
   - **Completed 2026-10-30.** Kind changes are also blocked when budgets reference the category, not only transactions, so expense-only budget semantics stay valid.
- [x] **5.2 UI components (`components/categories/`)**
   - `category-dialog.tsx`: name, kind (create only), color palette from `CATEGORY_COLORS`, live preview, duplicate-name handling.
   - `category-list.tsx`: grouped by Pengeluaran, Pemasukan, Tabungan; show color dot, name, transaction usage count, "Default" badge, edit/delete actions.
   - `delete-category-dialog.tsx`: warning that existing transactions move to the fallback category and related budgets are removed.
   - **Completed 2026-10-30.** Added `lib/category-labels.ts` for shared kind labels, descriptions, ordering, and fallback names.
- [x] **5.3 Page (`app/(dashboard)/kategori/page.tsx`)**
   - Fetch categories and usage counts.
   - Render groups, add button, empty state per group.
   - **Completed 2026-10-30.** Added `getCategoryUsageCounts()` in `lib/data.ts`, plus `loading.tsx` and `error.tsx`.

**Acceptance criteria**
- [x] Default categories cannot be deleted from either UI or server action.
- [x] Custom category creation enforces unique name per kind.
- [x] Deleting a category never leaves transactions pointing to a deleted category (reassigned or blocked).
- [x] Category changes refresh transaction forms, budgets, and analytics.

**Decisions (implemented 2026-10-30)**
- Default categories can be recolored but cannot be renamed or deleted.
- If the default fallback for a kind is missing, deletion is blocked with an explanatory message instead of orphaning transactions.
- Deleting an expense category cascades its budgets; the confirmation dialog warns about this.

---

### 3.9 Priority 6 — Supabase Production Setup & Verification

**Goal**: Connect the app to a live Supabase backend and verify auth, schema, and RLS end-to-end.

- [x] **6.1 Migration** — `0001_init.sql` applied 2026-10-27 to the linked project.
  - `0002_hardening.sql` was added 2026-10-28 for the already-provisioned project and **applied 2026-10-31** via the Supabase SQL Editor.
  - Fresh projects can run `0001_init.sql` directly (it contains the hardened definitions), then run `0002_hardening.sql` idempotently.
  - Verify tables: `profiles`, `categories`, `transactions`, `budgets`, `savings_goals`, `goal_contributions`.
  - Verify the `monthly_summary` view uses `security_invoker = true`.
  - Verify trigger `on_auth_user_created` creates a profile and default categories.
  - Verify `contribute_to_goal` exists and is callable.
- [x] **6.2 Google OAuth** — completed 2026-10-27; authenticated sessions confirmed.
  - Supabase Dashboard → Authentication → Providers → Google: enable and add Google Cloud `Client ID`/`Client Secret`.
  - Add authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
  - Google Cloud Console authorized origins/redirects must match the Supabase callback.
- [x] **6.3 Supabase URL configuration** — localhost site/redirect URLs configured.
  - Site URL: `http://localhost:3000` for dev; production URL for deployment.
  - Redirect URLs: `http://localhost:3000/auth/callback` and the production equivalent.
- [x] **6.4 Environment variables (`.env.local`, never committed)** — local values set 2026-10-27.
  ```env
  NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
  NEXT_PUBLIC_SITE_URL=http://localhost:3000
  ```
  - Set production equivalents in the hosting provider.
- [x] **6.5 RLS smoke test** — read + write isolation verified in production 2026-11-01; full REST smoke including anonymous access passed 2026-11-02 (29/29).
  - [x] **Read isolation (2026-11-01)**: signed in with two different Google accounts against the production deployment. User B (a friend) only saw their own categories, transactions, budgets, goals, and contributions — none of user A's rows appeared.
  - [x] **View isolation (2026-11-01)**: `monthly_summary` behaved the same way — user B's summary only reflected their own data, confirming `security_invoker = true` is effective in production.
  - [x] **Write isolation (2026-11-01)**: simulated an authenticated session in the SQL Editor (`begin` → `set local role authenticated` → `set_config('request.jwt.claims', '{"sub":"<user-A>","role":"authenticated"}')`) and targeted user B's rows. `select count(*)` returned `0` and `update public.transactions ... where id = '<user-B-tx>'` returned `UPDATE 0`; the transaction was rolled back. The original attempt failed because it ran as `postgres` (bypasses RLS) and used unquoted UUIDs.
  - [x] **Anonymous session (2026-11-02)**: unauthenticated requests with only the `apikey` header returned `200` + `[]` for `transactions` and `monthly_summary`; no rows leaked.
  - **Runnable checks:** `docs/api/smoke.http` (see `docs/api/README.md`) covers own reads for every table, cross-user reads/writes, the `monthly_summary` view, the anonymous case, and the `contribute_to_goal` RPC. Copy `docs/api/.env.example` to `docs/api/.env`, then run `loginA`/`loginB` first.
- [ ] **6.6 Deployment** — full checklist in `README.md` → “Deployment (Vercel)”.
  - **2026-10-31:** production deployed at `https://new-money-management-app-vercel.vercel.app`; active repo is `a1nzzz211/new-money-management-app-vercel` (auto-deploy on `main`); `0002_hardening.sql` applied. Unauthenticated smoke passed (`/` and `/login` 200, protected routes 307, export APIs 401). **2026-11-01:** logged-in OAuth and RLS read + write isolation verified (two accounts for reads; an authenticated-role simulation for the cross-user write probe). **2026-11-07:** authenticated route + export smoke passed locally (11 routes, CSV/XLSX); CRUD and the responsive pass remain manual.
  - Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` for both **Production** and **Preview**; `NEXT_PUBLIC_SITE_URL` must be the deployed origin with no trailing slash, then redeploy.
  - Update Supabase Auth **Site URL** to the production origin and add `https://<domain>/auth/callback` to **Redirect URLs** (plus a preview wildcard if preview OAuth is needed).
  - Keep the Google Cloud authorized redirect URI pointed at `https://<project-ref>.supabase.co/auth/v1/callback`; the Vercel domain is configured in Supabase.
  - Apply `0002_hardening.sql` to the linked project before smoke testing.
  - Verify Google login, callback, logout, protected-route redirects, and both exports in production.
  - Account for Vercel's 4.5 MB Function response cap: large CSV/XLSX exports can return `413`; stream the export or cap the range if needed.

**Acceptance criteria**
- [x] Fresh sign-in seeds a profile and default categories.
- [x] Google OAuth returns to `/auth/callback` and lands on `/dashboard`.
- [x] RLS blocks cross-user reads and writes. Reads (tables + `monthly_summary`), the cross-user write probe, and anonymous access were verified 2026-11-01/2026-11-02.
- [x] No placeholder credentials remain in `.env.local`.

---

### 3.10 Priority 7 — Final QA & Release Checklist

> **Audit run 2026-10-31** (production build + unauthenticated runtime):
> - [x] **Verification commands**: `npm run lint` and `npm run build` both exit `0`.
> - [x] **Route smoke test (unauthenticated)**: `/` and `/login` return `200`; every protected route (`/dashboard`, `/transaksi`, `/anggaran`, `/tabungan`, `/analisis`, `/histori`, `/kategori`) returns `307` to `/login`; `/auth/callback` without a code returns `307` to `/login?error=auth`.
> - [x] **Export API auth**: `/api/export` and `/api/export/xlsx` now return JSON `401` for signed-out requests instead of an HTML redirect (proxy no longer intercepts `/api`).
> - [x] **Production deployment (2026-10-31)**: live at `https://new-money-management-app-vercel.vercel.app` from repo `a1nzzz211/new-money-management-app-vercel` (commit `8bc422d`). Verified on production: `/login` and `/` return `200`; all protected routes return `307` → `/login`; `/api/export` returns JSON `401`. The previous `500 INTERNAL_SERVER_ERROR` is resolved.
> - [x] **Code-level checks passed**: localization, empty/loading/error states, revalidation scopes, pagination, SQL constraints/RLS policies, and the CRUD action wiring were reviewed and corrected where needed (see notes below).
> - [ ] **CRUD runtime pass still required**: click through the CRUD matrix. The authenticated route + export smoke and the 375/768/1280 px responsive pass are done (2026-11-07). The two-user RLS read isolation (tables + `monthly_summary`), the cross-user write probe, and anonymous-session access were verified in production on 2026-11-01/2026-11-02.

- [x] **Verification commands**
  - `npm run lint`
  - `npm run build`
  - Both must exit `0` with no warnings that indicate runtime problems.
- [x] **Route smoke test (unauthenticated)**: protected routes redirect to `/login`; `/login`, `/`, `/auth/*` remain public (verified 2026-10-31 against `npm run start` and the production deployment).
- [x] **Route smoke test (authenticated)**: all 11 dashboard routes return `200` with the expected page content and no error boundary; `/api/export` and `/api/export/xlsx` return `200` with the correct content types. **PASS 2026-11-07** against `next start` with the user A session (profile temporarily `locale=en` to assert English markers, then reverted).
- [x] **Unauthenticated redirects**: verified via production server (`307` → `/login`); fixed `/api/*` to bypass the proxy so handlers return `401`.
- [x] **CRUD matrix**: create/edit/delete transaction, budget, goal, contribution, category; verify list, stats, and dashboard updates. **PASS 2026-11-09** with user A against `next start`: transaction create/edit/delete updated the list, stats, and dashboard; budget create/edit/delete updated totals and the dashboard budget count; goal + deposit updated progress, savings balance, and dashboard savings; category create/edit/delete updated usage counts and reassigned the transaction to `Lain-lain`. Cleanup restored 16 transactions, 13 categories, 5 budgets, 2 goals, and 0 savings accounts.
- [x] **Category dialog close**: verified 2026-11-09. The guarded dialog closes after the save mutation settles (~1.3s), then the list refreshes (~3s). No persistent bug; the earlier check at 2.5s was premature.
- [ ] **Mutation refresh latency**: after a category save, the dialog closes in ~1.3s but the list refreshes at ~3s on the local production build. Re-measure on deployed production before changing anything.
- [x] **Profile menu localization**: replaced the hardcoded "Panduan" with `guideMenu` (`Panduan`/`Guide`). The English menu now shows "Guide"; dictionary parity test passes.
- [x] **Responsive check**: mobile drawer, tables, dialogs, and charts verified at 375/768/1280 px. **PASS 2026-11-07** (manual pass by the project owner).
- [x] **Localization check**: all copy follows the active locale (`id`/`en`), dates use the locale-aware helpers, and UI amounts use `<Money>`/`useCurrency()`. Raw ISO dates remain only in CSV payloads by design. **Updated 2026-11-07:** full app translation shipped (see 3.12.5.7); server-action errors are localized via `toastError()`, and budget/savings guard messages format amounts with the active locale.
- [x] **Empty/loading/error states**: added the missing `app/(dashboard)/dashboard/error.tsx` and `app/(dashboard)/transaksi/error.tsx`; every route now has `loading.tsx` and `error.tsx` (or the shared fallback).
- [x] **Revalidation matrix** verified after each mutation. Fixed gaps: `transactions` now revalidates `/kategori` (usage counts) and `/tabungan` (unlinked contributions); `goals` revalidates `/kategori`; `categories` revalidates `/histori`.
- [x] **Data integrity**: schema uses `on delete set null` for transactions and `on delete cascade` for budgets/contributions; category deletion reassigns to a same-kind fallback; `contribute_to_goal` writes the transaction + contribution atomically and auto-marks achieved. Two-user RLS read isolation and the cross-user write probe were verified in production 2026-11-01 (tables + `monthly_summary`); the anonymous-session check is still tracked in 6.5.
- [x] **Performance**: range/export queries paginate in 1,000-row chunks; removed the `/kategori` per-category N+1 query; `/transaksi` summary totals now cover the whole filtered range (not just the visible page) with chunked reads; indexes cover user/date, user/category, user/type, and user/month lookups.
- [x] **Docs**: README covers routes, env setup, deployment, and limitations; this checklist records the audit state.
- [x] **Quality gate**: Vitest is configured (`vitest.config.mts`, `npm test`) with 46 tests covering analytics math, debt labels, currency conversion/rounding, CSV escaping/export, date/timezone boundaries, dictionary parity, action-error translation, and validation schemas. **2026-11-07.**

---

### 3.11 Risks, Gaps & Decisions Log

| ID | Risk / gap | Impact | Mitigation / decision |
|---|---|---|---|
| R1 | `0001_init.sql` uses `day(month)`, expression inside a unique table constraint, and RLS on a view | Migration fails on a fresh project | Fixed in P0.5; `0002_hardening.sql` applied to the provisioned project 2026-10-31 |
| R2 | Nav links to unbuilt routes | 404s in deployed app | Resolved in P0.6 with "Segera Hadir" placeholders |
| R3 | `savingsRate` is actually net margin | Misleading dashboard/analytics metric | Fixed in P0.4: `savingsRate = savings/income`, `netMargin = net/income` |
| R4 | `budgetStatuses` treats exactly 100% as over budget | Wrong "Melebihi Batas" label | Fixed in P0.4: `over = spent > limit`; 100% is `warning` |
| R5 | Transactions can reference wrong-kind or another user's category | Broken budgets/analytics, cross-user data reference | Fixed in P0.3 via `verifyCategoryKind()` |
| R6 | Category deletion semantics undefined | Orphan transactions, lost budgets | Reassign custom category transactions; block defaults (P5) |
| R7 | Goal contribution vs. transaction deletion | Progress may not match ledger | Decide behavior in P2 and document |
| R8 | Supabase default 1,000-row cap | Incomplete analytics/export | Paginate range and export queries (P3/P4) |
| R9 | CSV formula injection | Spreadsheet security risk | Prefix dangerous cell starts in P4 |
| R10 | Month boundary/timezone inconsistency (`awalBulan` local vs `monthKeyMonthsAgo` UTC) | Off-by-one around midnight/month boundaries | Fixed in P0.4: range start now uses local `rentangBulan()`/`bulanIni()` helpers |
| R11 | Re-running `create policy` fails | Migration re-run errors | Fixed with idempotent policy drops in `0001` and `0002_hardening.sql` |
| R12 | `/dashboard` and `/transaksi` feel slower to navigate than `/anggaran` and `/tabungan` | Perceived navigation lag | Implemented 2026-10-28 in 3.12.2: shared/route skeletons, top progress bar, content transition, and one redundant auth call removed. Prefetch audit + timing measurements remain. **2026-11-13:** `/transaksi` runs the recurring-income RPC in parallel, skips the duplicate current-month totals query, and caches page segments for 30 s. Controls respond in 3–9 ms; cached month switches settle in 43–133 ms with 0 new RSC requests; an uncached switch is 0.9–1.1 s. Mutations invalidate via `revalidateFinance`; a render-time auto-post invalidates from the client. Filter changes use `scroll: false`, so the ledger keeps its position. |
| R13 | Vercel caps Function response bodies at 4.5 MB | Large CSV/XLSX exports fail with `413 FUNCTION_PAYLOAD_TOO_LARGE` | Documented in README deployment checklist; stream export or cap the date range if this becomes a real workload. |

---

### 3.12 Post-MVP Backlog

> Do not start these items until the main P1–P7 work is complete.

#### 3.12.1 Profil Pengguna di Header

> **Status 2026-10-28**: the header avatar is intentionally a non-interactive placeholder (`components/layout/topbar.tsx`) because there is no profile/account feature yet. Logout remains available through the adjacent "Keluar" button.
>
> **Superseded by 3.12.5 (2026-10-31)**: the avatar menu, `updateProfile`, and header items below are absorbed into the broader **Profile Menu, Settings & Multi-Currency** plan. Do not implement this subsection separately; keep it for history only.

- [x] **Profile route or modal**: show and edit display name, email, avatar, and currency preference. **Superseded by 3.12.5.**
- [x] **Server action**: `updateProfile` with Zod validation, scoped by the authenticated user. **Superseded by 3.12.5.**
- [x] **Avatar menu**: avatar opens Profil, Pengaturan, and Keluar; old logout button removed. **Superseded by 3.12.5.**
- [x] **Accessibility & responsive check**: keyboard navigation, `aria-label`, mobile layout. **Responsive pass 2026-11-07; menu behavior covered by 3.12.5.**
- [x] **Documentation**: README and TASK.md updated when the profile feature shipped. **Superseded by 3.12.5.**

#### 3.12.2 One-Page Loading Experience (requested 2026-10-28)

**Observed cause**: `/anggaran` and `/tabungan` each have a route-level `loading.tsx`, so Next.js paints an instant skeleton while the server runs auth + queries. `/dashboard` and `/transaksi` have no `loading.tsx`, so the browser keeps the old screen until the full RSC response is ready. `/dashboard` is also heavier (6 parallel data queries plus aggregation), which makes the missing skeleton more noticeable.

**Implemented 2026-10-28**: shared route skeleton, dashboard/transaksi skeletons, top progress bar, content fade-in with reduced-motion handling, and duplicate layout auth call removed.

- [x] **Shared dashboard skeleton**: `app/(dashboard)/loading.tsx` keeps the shell visible and animates only the content area.
- [x] **Route-specific skeletons**: `app/(dashboard)/dashboard/loading.tsx`, `transaksi/loading.tsx`, `anggaran/loading.tsx`, `tabungan/loading.tsx`, `analisis/loading.tsx`, and `histori/loading.tsx`; `/kategori` still reuses the shared skeleton until it gets a dedicated one.
- [x] **Top navigation progress**: `components/layout/link-progress.tsx` uses `useLinkStatus()` inside each sidebar link to show a fixed top bar while navigation is pending.
- [x] **Content transition**: `DashboardShell` keys the content wrapper by pathname and applies `animate-page-content`; `prefers-reduced-motion` disables it.
- [x] **Prefetch strategy**: keep sidebar `<Link>` prefetch enabled where safe and verify it does not trigger expensive `/dashboard` queries unnecessarily. **Verified 2026-11-09:** sidebar links keep default prefetch; `/dashboard?_rsc` prefetch payloads were 0.5–1.8 KB (loading boundary), not the full dashboard data.
- [x] **Auth latency (partial)**: dashboard layout now passes `user.id` into `getProfile()` instead of calling `auth.getUser()` twice. `proxy.ts` still performs one auth call per navigation.
- [x] **Measure before/after**: record production navigation timings for `/dashboard`, `/transaksi`, `/anggaran`, and `/tabungan` after the changes. **Local `next start` 2026-11-09, warm runs:** dashboard→transaksi 1.44s / 1.05s, transaksi→anggaran 0.82s / 0.71s, anggaran→tabungan 0.97s / 0.83s, tabungan→dashboard 1.45s / 1.03s; initial load DCL 2.32s / load 2.74s. Re-measure on Vercel after deploy.

#### 3.12.3 Session Security Policy — 7-Day Timebox (requested 2026-10-28)

**Goal**: require users to sign in again after 7 days, while keeping access tokens short-lived.

> **Free-tier constraint (2026-11-09):** Supabase session time-box, inactivity timeout, and single-session enforcement are Pro-only. Free-tier sessions last until sign-out. Access tokens still expire in 1 hour and refresh tokens still rotate. **Decision 2026-11-09:** accept and document the limitation; revisit on Pro or add an app-level cap if a hard 7-day limit becomes required.

- [x] Set Supabase Dashboard → **Authentication → Sessions → Time-box user sessions** to `168h` (7 days) on both development and production projects. **Not available on the Free tier; accepted 2026-11-09.**
- [x] Keep JWT expiry at the default 1 hour; the refresh flow should continue renewing access tokens during the session. **Verified 2026-11-09:** an expired session cookie was refreshed through `proxy.ts`; the new access token had `expires_in` 3595s and the page loaded normally.
- [x] Decide whether to also set an inactivity timeout (for example 24–48 hours); if yes, document the chosen value. **Not available on the Free tier; accepted 2026-11-09.**
- [x] Verify a fresh login, normal token refresh through `proxy.ts`, and rejection after the 7-day timebox. **Fresh login and proxy refresh passed 2026-11-09. The 7-day rejection is not applicable on Free; revisit on Pro or with an app-level cap.**
- [x] Document the setting in README; note that this is a Supabase project-level setting, not application code. **Documented in README → Deployment → Supabase Auth.**

#### 3.12.4 PWA / Mobile App Shell (requested 2026-10-28)

**Goal**: make the web app installable on Android/iOS home screens with an app-like shell. The existing UI is already responsive (`components/layout/dashboard-shell.tsx` uses a mobile drawer), so this is mostly metadata + caching work.

- [x] **Web app manifest**: add `app/manifest.ts` (Next.js 16 built-in) with `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `background_color`, `theme_color`, and Bahasa Indonesia description.
- [x] **Icons**: generate 192×192 and 512×512 PNGs (plus `apple-touch-icon` and maskable variant) into `public/`, referenced from the manifest and `metadata`.
- [x] **Viewport & theme color**: export `viewport` from `app/layout.tsx` (`themeColor`, `viewportFit: "cover"`) so the standalone window matches the app colors.
- [x] **Service worker**: minimal hand-written `public/sw.js` (or a small library) registered from a client component; precache the app shell and static assets only.
- [x] **Offline strategy**: do NOT cache Supabase API/auth responses. Cache-first for static assets, network-only for data; show an offline fallback page instead of stale financial data.
- [ ] **Install prompt**: optional custom "Pasang aplikasi" button using `beforeinstallprompt` (Android/desktop) with hidden fallback on iOS.
  - Intentionally skipped for now: Android/desktop use the native browser prompt and iOS uses Share → Add to Home Screen. Add a custom button later if installs need a nudge.
- [x] **Safe areas**: check `env(safe-area-inset-*)` padding on topbar and dialogs at 375 px in standalone mode.
  - Topbar and the mobile drawer now use `env(safe-area-inset-*)`; dialogs are centered with existing margins. The 375 px standalone pass is still worth repeating on a real device.
- [ ] **Verify**: Lighthouse PWA audit passes, install works on Android + iOS Safari, deep links to `/dashboard` keep the session, `npm run lint` and `npm run build` exit `0`.
  - **2026-11-06 local verification:** `/manifest.webmanifest` returns `application/manifest+json`, headless Edge registers `/sw.js` (scope `/`), precaches the offline shell, and with the server stopped `/dashboard` renders the `Offline | Ainzz's Planner` fallback. `npm run lint` and `npm run build` pass. Lighthouse and real Android/iOS install checks remain.
  - **2026-11-09 local verification:** CDP reported no manifest errors and no installability errors; the manifest has 192/512/maskable icons, `display: standalone`, `start_url: /`; the service worker is active at scope `/`; a direct `/dashboard` deep link kept the session. Lighthouse and device installs remain.
- [x] **Out of scope**: background Web Push and background sync. In-app debt reminders shipped in 3.24; real push remains out of scope because it needs a privileged cross-user dispatch path.

#### 3.12.5 Profile Menu, Settings & Multi-Currency (requested 2026-10-31)

**Goal**: Replace the static header avatar with an accessible **profile menu** (language switcher, Settings, Logout) and add a `/pengaturan` page that manages:
1. Display name
2. Avatar (click the avatar to upload/replace)
3. Currency (IDR, MYR, USD, EUR, JPY, CNY) with automatic display conversion
4. Account deletion with explicit confirmation
5. Additional preferences that fit the app (theme, timezone, session safety, data export)

> **Supersedes 3.12.1** for the header avatar, avatar menu, and `updateProfile` work. Do not implement both.

> **Status 2026-11-03 — MVP + multi-currency shipped.** Implemented: migration `0003_profile_preferences.sql`, header profile menu (language, Pengaturan, Keluar), logout confirmation, `/pengaturan` with display name, private avatar upload/removal, locale/theme preferences, and the multi-currency display engine (3.12.5.2). **On hold:** account deletion (3.12.5.6). **Done 2026-11-07:** full app i18n (3.12.5.7) and the JSON data download.

---

##### Architecture decisions (confirm before coding)

- **Base currency stays IDR in the database.** `transactions.amount`, `budgets.limit_amount`, `savings_goals.target_amount`, and `goal_contributions.amount` are not rewritten when the user changes currency. Only **display and form input** are converted. Switching currency is reversible and never duplicates or mutates financial history.
- **Currency codes**: the UI labels "Yen" and "Yuan", stored as the ISO codes `JPY` and `CNY`. `profiles.currency` already exists (default `IDR`) from `0001`, so `0003` only adds the allowed-value constraint plus the `locale`/`theme` columns.
- **Rates are resolved server-side only.** Use a free, no-key provider (`https://open.er-api.com/v6/latest/IDR`), cached with Next.js `unstable_cache` (TTL ~6h) plus a checked-in fallback snapshot. Never fetch rates from the browser and never expose keys.
  - Provider returns `1 IDR = X <currency>`; keep `idrPerUnit = 1 / X` for both directions.
  - Store `{ rates, asOf, source: "live" | "fallback" }` and show the timestamp in Settings.
  - If the provider fails, keep the last cached/fallback rates and show "Kurs sementara, diperbarui <tanggal>" instead of blocking the app.
- **Locale is cookie + profile based, with no URL prefix.** Add `profiles.locale` (`id` default, `en`) and mirror it in a cookie so the root layout, server actions, and client providers can resolve it. This avoids restructuring every route into `/[locale]/...`.
- **Formatting uses the UI locale for separators and the selected currency for the symbol/decimals** (`Intl.NumberFormat(locale, { style: "currency", currency })`). IDR/JPY render 0 decimals; MYR/USD/EUR/CNY render 2. Keep a compact formatter for chart axes.
- **Avatar storage is private.** New `avatars` bucket with per-user RLS; store the object **path** in `profiles.avatar_url` (not a signed URL), resolve a short-lived signed URL server-side, and fall back to initials. Validate JPEG/PNG/WebP, max 2 MB, square-cropped preview.
- **Account deletion requires a server-only service-role client.** Deleting an OAuth user cannot be done with the anon key. Use `SUPABASE_SERVICE_ROLE_KEY` in a `server-only` module (`lib/supabase/admin.ts`), never in a `NEXT_PUBLIC_*` variable and never imported by a client component. Add it to `.env.example` and Vercel (Production + Preview).
- **Exports stay auditable.** Export the nominal in the selected currency **and** the base IDR value plus the rate used, so numbers can be reconciled later.

---

##### Files (expected)

- New database migration: `supabase/migrations/0003_profile_preferences.sql`
- New: `lib/currency.ts` (rates, conversion, formatting), `lib/i18n/` (dictionaries + locale helpers), `lib/actions/profile.ts`, `lib/supabase/admin.ts`, `lib/supabase/storage.ts`
- New UI: `components/layout/profile-menu.tsx`, `components/settings/profile-form.tsx`, `components/settings/avatar-uploader.tsx`, `components/settings/preferences-form.tsx`, `components/settings/danger-zone.tsx`, `components/settings/delete-account-dialog.tsx`
- New page: `app/(dashboard)/pengaturan/page.tsx` + `loading.tsx` + `error.tsx`
- Updated: `app/layout.tsx`, `app/(dashboard)/layout.tsx`, `components/layout/topbar.tsx`, `components/layout/dashboard-shell.tsx`, `components/nav.ts` (optional settings entry), `lib/types.ts`, `lib/validation.ts`, `lib/format.ts`, `lib/data.ts`
- Updated currency consumers: dashboard cards/widgets/charts, transaction/budget/goal/contribution dialogs and tables, analytics cards/charts, `app/api/export/*`, `lib/export.ts`, `lib/export-xlsx.ts`
- Docs/env: `.env.example`, `README.md`, `TASK.md`

---

##### Action plan

**3.12.5.1 Database, types & validation**
- [x] `0003_profile_preferences.sql` (idempotent, following the `0002` style):
  - [x] `profiles.locale` (`text not null default 'id'`, check `in ('id','en')`).
  - [x] `profiles.theme` (`text not null default 'system'`, check `in ('system','light','dark')`).
  - [x] App-level timezone (`Asia/Jakarta` default, `NEXT_PUBLIC_APP_TIMEZONE` override) shipped 2026-11-07; a per-profile override is optional and skipped.
  - [x] Add a guarded check constraint for `profiles.currency` allowing `IDR, MYR, USD, EUR, JPY, CNY` (existing rows default to `IDR`).
  - [x] Create the `avatars` storage bucket (private) and RLS policies so a user can select/insert/update/delete only objects under `{auth.uid()}/*`; set size/MIME limits.
  - [x] Backfill/verify the signup trigger still seeds default categories and profile values (new columns default automatically; no backfill needed).
- [x] Update `lib/types.ts` (`Profile.locale`, `theme`, `currency` union) and `lib/validation.ts` (`profileSchema`, `preferencesSchema`, `currencySchema`, `localeSchema`, `themeSchema`; `deleteAccountSchema` still deferred).
- [x] Update all server actions to scope by `user_id` and revalidate `("/", "layout")` after profile changes.

**3.12.5.2 Currency engine (`lib/currency.ts`)** — implemented 2026-11-03
- [x] `CURRENCIES` metadata: code, label (`Rupiah`, `Ringgit Malaysia`, `Dolar AS`, `Euro`, `Yen Jepang`, `Yuan Tiongkok`), English label, and decimals.
- [x] `getRates()`: server-only fetch from `open.er-api.com` with a 5s timeout, `unstable_cache` (6h), checked-in fallback snapshot, and `asOf`/`source`.
- [x] Pure helpers: `toBase`, `fromBase`, `roundForCurrency`, `amountForInput`, `formatMoney`, `formatMoneyShort`, `formatRate`; invalid/zero rates fall back safely.
- [x] `CurrencyProvider` in `app/(dashboard)/layout.tsx` resolves profile currency/locale + rates once per request; `useCurrency()` and `<Money>` cover client and server-rendered amounts.
- [x] Replaced every `rupiah()`/`rupiahShort()` call site with `<Money>` or `useCurrency()` across dashboard, transactions, budgets, goals, debts, analytics, history, and charts.
- [x] Forms (transaction, budget, goal, contribution, debt) enter amounts in the selected currency, show a live preview plus the IDR equivalent, and store the converted IDR base value.
- [x] CSV/XLSX exports include `Mata Uang`, `Nominal`, `Kurs ke IDR`, and `Nominal (IDR)`; the XLSX summary sheet notes the display currency, rate, and rate date. Chunked export and the 4.5 MB caveat remain.
- [x] Settings currency selector saves `profiles.currency` and a mirrored cookie; `router.refresh()` applies the new display currency immediately.
- [x] Tests for conversion round-trips, JPY/IDR decimals, and fallback behavior are part of the Vitest suite (46 tests, 2026-11-07).

**3.12.5.3 Header profile menu/tooltip (`components/layout/profile-menu.tsx`)**
- [x] Replace the static avatar wrapper in `topbar.tsx` with a real `<button>` trigger (Base UI `DropdownMenu`), keeping the initials fallback and `aria-label`. (Tooltip not added.)
- [x] Menu header: display name + email (non-interactive).
- [x] **Language switcher**: "Bahasa Indonesia" / "English" with an active check; updates `profiles.locale` + cookie, then `router.refresh()`/layout revalidation so the UI and `html lang` change immediately. (Only the menu/settings copy is translated so far.)
- [x] **Pengaturan** menu item linking to `/pengaturan`.
- [x] **Keluar** item using the existing `signOut` server action; the separate "Keluar" button was removed so logout lives only in the menu.
- [x] Logout now opens a confirmation modal (`components/layout/logout-confirm-dialog.tsx`) before calling `signOut`.
- [ ] Hover/focus tooltip with the user name and an explicit 375 px manual pass. (Base UI provides arrow-key/Escape/focus-return behavior.)
- [x] Keep the avatar in sync after name/avatar changes without a full reload (layout revalidation + `router.refresh()`).

**3.12.5.4 Settings page (`/pengaturan`)**
- [x] Page header + sections; `loading.tsx` skeleton and `error.tsx` retry state; responsive two-column layout on `lg`.
- [x] **Profil**: display name (Zod: 1–80 chars, trimmed), email read-only, member-since date, avatar uploader.
- [x] **Preferensi**: language (ID/EN), theme (Terang/Gelap/Sistem), and currency (IDR/MYR/USD/EUR/JPY/CNY) with the active rate and its `asOf` date.
- [ ] **Keamanan**: note the 7-day session policy (3.12.3), "Keluar dari semua perangkat" (`signOut({ scope: "global" })`).
- [x] **Data**: “Unduh data saya” downloads a JSON snapshot (profile, categories, transactions, budgets, savings accounts, goals, contributions, income schedules, debts, payments) from `/api/export/data`; `/histori` keeps the CSV/XLSX exports. **2026-11-07.**
- [ ] **Zona berbahaya**: delete account (see 3.12.5.6).
- [x] Use the UI primitives in `components/ui/` and match the existing Indonesian copy/formatting conventions.

**3.12.5.5 Avatar upload/replace/remove (`components/settings/avatar-uploader.tsx`, `lib/actions/profile.ts`)**
- [x] Clickable avatar + "Ganti foto" button; client-side preview, size/type validation, and a loading state.
- [x] Server action receives `FormData`, validates MIME/size again, uploads to `avatars/{user.id}/{uuid}.{ext}`, updates `profiles.avatar_url` with the path, and deletes the previous object (cleanup failure must not block the profile update).
- [x] "Hapus foto" resets to the initials fallback.
- [x] Resolve signed URLs server-side with a short TTL (1 hour). Signing happens once per dashboard layout render; per-request memoization is not needed yet.

**3.12.5.6 Delete account (`components/settings/delete-account-dialog.tsx`, `lib/actions/profile.ts`)** — ⏸ on hold (2026-11-03)
- [x] Two-step confirmation UI exists (consequence summary, then typed email + acknowledgement) but is no longer rendered from `/pengaturan`.
- [x] `deleteAccount` server implementation is commented out and replaced by a disabled stub; `DangerZone` is removed from the settings page.
- [x] The admin client (`lib/supabase/admin.ts`) and `server-only` dependency are kept for a future re-enable; no service-role key is required while the feature is off.
- [ ] Re-enable the UI + action and set `SUPABASE_SERVICE_ROLE_KEY` after the data-retention decision.
- [ ] Recent-session check (`last_sign_in_at` within 10 minutes) remains deferred.

**3.12.5.7 Language / i18n**
- [x] `lib/i18n/dictionaries.ts` with typed `id`/`en` dictionaries; `getDictionary(locale)` for server components and client components. `useI18n()` context is not needed for the current scope.
- [x] Make `app/layout.tsx` read the locale cookie and set `<html lang>` dynamically. (No `I18nProvider` yet; client components receive `locale` as a prop.)
- [x] Switch `date-fns` locales (`id`/`enUS`) through the locale-aware date helpers (`tanggal`, `tanggalPendek`, `namaBulan`, `namaBulanPendek`).
- [x] Translate all user-facing copy in scope: landing, login, dashboard shell/nav, dialogs, tables, empty/loading/error states, settings, validation/action errors.
  - **Phase 1 done 2026-11-06:** added `I18nProvider` + `useI18n()` (root layout reads the cookie; dashboard layout overrides with `profiles.locale`), `getServerI18n()` for public/server pages, locale-aware date helpers, and translations for the app shell/footer, landing, login + terms, `/fitur`, the full dashboard (metrics, charts, widgets, getting-started checklist), settings, and the prune dialog. Verified in English with a cookie and with a temporary `profiles.locale = 'en'` on the test user; no Indonesian strings remained on those surfaces.
  - **Panduan done 2026-11-06:** English guide data in `lib/guide-tours-en.ts` (main flow + all 12 feature tours), localized `OnboardingDialog`, `GuideTourOverlay`, and the help button. Verified with `?panduan=1`: the guide renders `Ainzz's Planner Guide`, `Getting started`, `All features`, English tour names/statuses, and no Indonesian guide labels.
  - **Phase 2 done 2026-11-06:** `/transaksi` (page, stats, filters, table, add/edit/delete dialogs, validation toasts), `/histori` (page, date filter, table, export buttons), and `/kategori` (page, list, add/edit/delete dialogs) now use the active locale. Category **names** remain user data and are not translated. Verified in English: transaction page/dialog, history page/filters/exports, and category page show English UI labels with no Indonesian UI strings.
  - **Pass 3 in progress 2026-11-07:** `/pemasukan` (page, stats, cards, add/edit/delete dialogs, posting feedback) and `/anggaran` (page, stats, list/cards, flexible/strict mode, add/edit/delete dialogs, shared month picker) are translated.
  - **Hutang/Tagihan done 2026-11-07:** `/hutang` page metadata/tabs/header, stats cards, debt grid + cards (health badges, due labels, paid dates), add/edit/delete dialogs, payment dialog, and payment history now follow the active locale.
  - **Tabungan done 2026-11-07:** `/tabungan` page metadata/header/tabs, stats cards, account cards (locale-aware account types, badges, dates), add/edit dialog, deposit/withdraw dialog, and archive/delete confirmations are translated.
  - **Goals done 2026-11-07:** `/goals` page metadata/header/tabs, stats, goal cards (status badges, deadline labels, estimates), add/edit dialog, deposit dialog, and delete confirmation are translated.
  - **Route states done 2026-11-07:** every dashboard `loading.tsx` skeleton label and `error.tsx` boundary (title, description, retry button) now follows the active locale.
  - **Analisis done 2026-11-07:** `/analisis` metadata/header/timeframe selector, stats, cash-flow chart (legend, tooltips, dates), category pie (including the uncategorized fallback), spending-behavior insights, and empty states are translated.
  - **Errors and export done 2026-11-07:** `localizeActionError()` + `toastError()` translate known server-action/Zod messages at display time; CSV/XLSX exports and their API error responses, filenames, settings guide card, shared category select, app/manifest metadata, and remaining date calls follow the locale too. Verified English: `/analisis`, `/pengaturan`, and a CSV export (`Date,Type,Category,...`, `transactions-*.csv`) with an English cookie.
  - **UI copy pass 2026-11-08:** added the `avoid-ai-writing` skill (`.opencode/skills/avoid-ai-writing/`) and rewrote the flagged `id`/`en` strings: notification hint, toggle description, and empty state; budget income-missing; savings delete; landing free/features; plus eight guide-tour lines. Vitest now rejects semicolons and em/en dashes in dictionary values and guide-tour copy.
  - **Remaining:** none for the current i18n scope; new copy must add matching `id`/`en` dictionary keys.
- [x] Keep the language choice per user (`profiles.locale`) and in a cookie so unauthenticated pages follow the last choice.
- [x] Dictionary parity is enforced at the type level: the `en` object is typed as `Dictionary`, so a missing key fails TypeScript.

**3.12.5.8 Additional settings (recommended, fits the app)**
- [x] **Theme persistence** (Terang / Gelap / Sistem): `next-themes` is installed; the choice is persisted in `profiles.theme` + a cookie that sets the default theme on load, and applied instantly in Settings.
- [x] **Timezone** (`Asia/Jakarta` default): `hariIni()`/`bulanIni()` now derive from `NEXT_PUBLIC_APP_TIMEZONE` (fallback `Asia/Jakarta`), so month/day boundaries match the user instead of the server's UTC clock. Goal deadline comparisons use the same date key. (2026-11-07)
- [ ] **Ambang peringatan anggaran** (default 80%) if budget warnings remain in scope.
- [ ] **Reduce motion** toggle only if a user-facing need appears; the app already honors `prefers-reduced-motion`.

**3.12.5.9 QA & docs**
- [x] Tests (Vitest project gate): conversion round-trip (`IDR → USD → IDR`), JPY/IDR decimals, fallback rates, dictionary parity, delete-account confirmation validation, timezone boundaries, CSV injection, and analytics math. **46 tests pass (`npm test`), 2026-11-07.**
- [ ] Verify currency switching leaves the database untouched and switching back restores the exact IDR values.
- [ ] Verify a live rate change updates the displayed values after cache TTL without a redeploy.
- [x] Two-user RLS test for profiles and the `avatars` bucket. **Passed 2026-11-06** in the 41-check cross-user suite (profile rows + storage sign/delete isolation).
- [ ] Responsive/accessibility pass at 375/768/1280 px (menu, settings forms, dialog focus trap).
- [x] Update README (routes + migration) and this checklist. `.env.example` now documents the optional `NEXT_PUBLIC_APP_TIMEZONE`.
- [x] `npm run lint` and `npm run build` exit `0` (2026-11-02).

---

##### Acceptance criteria

- [x] The header avatar opens an accessible menu containing the language switcher, **Pengaturan**, and **Keluar**; the old standalone logout button is gone. **Verified 2026-11-09:** menu opens with language, Guide, Settings, and Log out; Escape closes it and returns focus to the trigger.
- [x] Changing the language immediately updates the UI, `html lang`, dates, and persisted preference; reloading keeps it. **Verified 2026-11-09:** English ↔ Indonesian changed `html lang` and the heading; reload persisted; reverted to English.
- [x] Changing the currency immediately converts every displayed amount (dashboard, transactions, budgets, goals, analytics, charts, dialogs, tables, exports) using server-resolved rates; no financial row is rewritten.
- [x] Switching currency back to IDR restores the exact original amounts.
- [x] Forms accept input in the selected currency, show the converted IDR equivalent, and store the correct base amount.
- [x] Name, avatar, and preferences changes persist and refresh the header without a full page reload. **Verified 2026-11-09:** name, language, currency, and avatar persist after reload.
- [x] Avatar upload enforces type/size, replaces/deletes the old object, and falls back to initials on removal. **Verified 2026-11-09:** a fake PNG was rejected with the localized error, a valid JPG uploaded, the Remove photo action cleared the avatar and storage object, and the initials fallback returned. Replacement uses the same old-object cleanup path.
- [ ] Delete account requires typed confirmation + recent session, removes the auth user and all app rows/avatar, signs out globally, and leaves no accessible data.
- [x] `SUPABASE_SERVICE_ROLE_KEY` is server-only and absent from client bundles. **Verified in 3.22.1.**
- [x] Empty/loading/error states exist for the settings page; responsive at 375/768/1280 px. **Responsive pass 2026-11-07; states present.**
- [x] `npm run lint` and `npm run build` exit `0`; docs/env updates are committed. **Verified 2026-11-09.**

---

##### Edge cases & decisions

- **Rate provider down/rate-limited**: use cached/fallback rates, show `asOf` + a subtle warning in Settings, never render `NaN`/`Infinity`.
- **Rounding drift**: convert only for display/input; store IDR with 2 decimals; show the rate and the base amount so the user can reconcile.
- **Currency changed mid-form**: recompute the preview from the stored base value; do not convert an already-converted number.
- **JPY/IDR zero decimals**: always format through `Intl` with the currency, not manual `toFixed(0)`.
- **Delete-account stale session**: force re-login if `last_sign_in_at` is older than the threshold.
- **Avatar cleanup failure**: profile save still succeeds; log/ignore the old-object deletion error.
- **Signed URL expiry**: resolve per request; store the path, not the URL.
- **Locale on unauthenticated pages**: cookie drives it; signed-in profile value wins after login.
- **Export currency ambiguity**: include both selected currency and IDR + rate; never silently drop the base value.
- **Migration safety**: `0003` must be idempotent and safe for existing users (`currency` values already `IDR`).
- **Existing `rupiah()` call sites**: migrate in one pass with `grep` to avoid mixed-currency UI; temporary IDR wrapper only during the refactor.

---

##### Risks

| ID | Risk | Impact | Mitigation |
|---|---|---|---|
| PR1 | Display-only conversion diverges from stored values | Users see different totals after switching or rate moves | Base IDR storage, show rate + base amount, round-trip tests |
| PR2 | Service-role key exposed in the client bundle | Full database compromise | `server-only` module, env naming rules, code review, rotate if leaked |
| PR3 | Rate provider outage or stale rates | Wrong converted display | Cache + checked-in fallback + `asOf` warning |
| PR4 | Storage RLS misconfiguration | Users read/modify others' avatars | Private bucket + folder-scoped policies + two-user test |
| PR5 | I18n scope creep | Partial translations, inconsistent copy | Typed dictionaries, parity check, phased page coverage |
| PR6 | Irreversible account deletion | Accidental data loss | Typed confirmation, recent-session check, clear consequences list |
| PR7 | Currency/export rounding mismatch | Reconciling exports is confusing | Emit selected currency + IDR + rate; document |
| PR8 | Vercel 4.5 MB export cap | Large converted exports fail | Existing chunked reads + documented range/cap strategy |

---

##### Out of scope

- Holding mixed currencies per transaction (each row already has one base amount).
- Crypto assets, stocks, automatic bank sync, live streaming rates.
- Email/push notifications for rate or budget alerts.
- 2FA/password settings for OAuth-only accounts (revisit with Supabase MFA).
- Full URL-prefixed i18n routing (`/[locale]`) unless SEO requirements change.

---

#### 3.12.6 Landing Dashboard Screenshot & Motion Showcase (requested 2026-11-09)

> **Status**: complete 2026-11-11. Captured after the last feature change (recurring bills and the locale date fields).

- [x] Capture the real `/dashboard` as a light and dark screenshot pair from the test account at 1440×900, stored as `public/app-preview-light.png` and `public/app-preview-dark.png`.
- [x] Replace the hand-built mock on `/` with `DashboardShot`: the same framed card, brand rail, header, and HUD corners, now wrapping the real screenshot. The pair swaps with the site theme through `dark:hidden` / `hidden dark:block`.
- [x] The interactive `AppPreview` stays on `/fitur` under a "See it in motion" eyebrow; the click-only pill, reduced-motion behavior, and bilingual labels are unchanged.
- [x] Hero reveal, color scheme, HUD accents, and the lazy Motion chunk are unchanged on `/`.
- [x] Verify both locales, 375/1280, light/dark; the screenshot matches the shipped dashboard.
- [x] Recaptured after the last feature change.

**Data note**: the 40 `Demo ...` debts from the scroll test were deleted and the demo schedules were renamed to presentation-appropriate names before capture.

---

### 3.13 Product Feedback Batch (2026-11-03) — Savings/Target, Income, Budgets, Debts & UX

> **Status**: implemented in code 2026-11-03; **migration pending application** to the linked Supabase project. **Migration**: `supabase/migrations/0005_product_feedback.sql` — apply before manual UI testing.
>
> **Decisions agreed with the user**
> - `/goals` is labelled **Target**; `/tabungan` is savings accounts.
> - Debt gets a 4th **Hutang** tab in the transaction recorder. A debt may optionally record loan proceeds as cash-in. Debt flows use a dedicated `debt` transaction type so they never inflate income, expense, budget, or savings-rate metrics.
> - Budget enforcement is hybrid: a global **Fleksibel/Ketat** default on `/anggaran` plus an optional per-budget override. Default is **Fleksibel**.
> - Savings supports **deposit and withdrawal**; withdrawals cannot exceed the account balance.

#### FB-0 Foundations

- [x] `0005_product_feedback.sql`: `savings_accounts`, `monthly_incomes`, `debt_payments`, `transactions.savings_flow`, `transactions.type = 'debt'` + `debt_flow`, `budgets.limit_mode/limit_percent/enforcement`, `debts.paid_amount/source_transaction_id`, onboarding columns, `request_id` idempotency keys, RLS, backfill.
- [x] Types, Zod schemas, data helpers, analytics helpers.
- [x] `MoneyInput` with thousand separators and currency-aware decimals.
- [x] `SubmitButton` + `useSubmitGuard` for double-submit protection.
- [x] Shared `CategorySelect` and Base UI `Select` adoption.

#### FB-1 Savings vs Target

- [x] `/tabungan` lists savings accounts (bank, deposito, investment, cash, other) with balances, deposit/withdraw, archive.
- [x] Each savings account owns exactly one `kind = 'savings'` category so `/transaksi` stays in sync.
- [x] `/goals` hosts the existing goals feature; funding a goal creates a savings deposit into a chosen account and never an expense.
- [x] `/transaksi` has a **Target** tab that contributes directly to an existing target and uses the target's linked savings account/category.
- [x] `/kategori` shows savings categories as read-only with a link to `/tabungan`.

#### FB-2 Monthly income + budgets

- [x] `/pemasukan`: CRUD monthly income, category, day of month, start/end month, auto-post toggle.
- [x] Idempotent monthly posting via `materialize_monthly_incomes`; one income transaction per income per month.
- [x] Budget limit supports **nominal** or **% of income**; percentage budgets recalculate from the month income base.
- [x] `/anggaran` Fleksibel/Ketat toggle plus optional per-budget override.
- [x] Strict mode rejects over-budget expense transactions server-side; flexible mode allows with a warning.

#### FB-3 Debts

- [x] `debt_payments` + `debts.paid_amount`; progress bar and remaining amount.
- [x] Payment input capped at the remaining amount; server rejects overpayment.
- [x] Undo payment removes the linked transaction and restores the balance.
- [x] 4th **Hutang** tab in the transaction dialog: catat hutang (optional cash-in) and bayar hutang.
- [x] Debt flows are excluded from income/expense/budget/savings metrics but included in net cash flow.

#### FB-4 Cross-cutting UX

- [x] `request_id` idempotency on every create action and RPC.
- [x] Dialogs and row actions disabled while a mutation is in flight; dialog cannot close while saving.
- [x] All amount fields use `MoneyInput`; no separate nominal preview for IDR.
- [x] Replace native selects with Base UI `Select` in filters, forms, settings, and month picker.
- [x] First-login onboarding guide + dashboard getting-started checklist; reopen from the profile menu and `/pengaturan`.
- [x] Update `README.md` routes and this checklist.

#### Acceptance

- [x] Savings balance = opening + deposits − withdrawals; withdrawal above balance is blocked.
- [x] Goal funding appears as a savings transaction, not an expense.
- [x] Income 6jt + budget 25% = 1.5jt; changing income recalculates the limit.
- [x] Strict budget blocks overage; flexible budget allows it.
- [x] 10jt debt + 1jt payment shows 10% paid / 90% remaining; overpayment is clamped and rejected server-side.
- [x] Double-clicking save creates exactly one row.
- [x] Amount typed as `1500000` renders as `1.500.000` in the input.
- [x] `npm run lint` and `npm run build` exit `0`.
- [x] Migration applies cleanly; two-user RLS smoke passes for `savings_accounts`, `monthly_incomes`, and `debt_payments`. **Passed 2026-11-06** in the 41/41 cross-user suite.

---

### 3.14 Product Feedback Follow-up (2026-11-03) — Hutang/Tagihan, Budget Allocation, Savings Guard & UI Polish

> **Migration**: `supabase/migrations/0006_hutang_tagihan.sql` — apply after `0005`.

#### Completed in code

- [x] **Hutang/Tagihan naming**: nav, page copy, dialogs, badges, dashboard reminder, onboarding, fitur/landing copy, exports, and validation now use "Hutang/Tagihan" while the route stays `/hutang`.
- [x] **Default category "Hutang/Tagihan"**: `0006` renames the legacy "Pembayaran Hutang" (or "Tagihan" for older accounts), backfills every profile, and updates the signup trigger. The legacy category is merged when both exist.
- [x] **Automatic debt-payment category**: `pay_debt()` assigns `Hutang/Tagihan` to payment transactions; historical payments are backfilled. The transaction dialog explains the behavior.
- [x] **Savings deposit cap**: `/tabungan` deposits are limited by the month's "Arus Kas Bersih"; the dialog shows available cash and the remaining amount, and the server rejects over-deposits.
- [x] **Budget allocation cap**: create/update budget actions reject totals above the month's income (fixed or percentage), while allowing existing over-allocation to be reduced. `/anggaran` shows income, allocated, and remaining allocation.
- [x] **Budget income-base fix**: `getMonthIncomeBase()` now adds planned income that has not posted yet instead of dropping the plan as soon as any actual income exists. A small freelance entry no longer shrinks scheduled salary budgets.
- [x] **Zero-limit budget fix**: percentage budgets without an income base are marked "Belum Dapat Dihitung" instead of "Aman"; their spending no longer makes the remaining amount negative or silently bypasses strict-mode enforcement.
- [x] **UI consistency**: dashboard footer sits at the bottom of short pages; goal, debt, budget, and savings cards use equal-height grid rows with bottom-aligned actions.
- [x] **Budget/report focus**: landing, `/fitur`, dashboard copy, and a new "Lihat Laporan" CTA emphasize budgeting and reporting alongside expense tracking.
- [x] **Redundancy cleanup**: consolidated the debt-payment default category, reused `netCashFlow()` for the transaction summary and savings guard, and aligned card layouts/empty states.

#### Decisions

- Deposits from Target contributions remain governed by the Target flow; the new cap applies to `/tabungan` deposits.
- Existing budgets that already exceed income can be reduced but not increased.
- When merging "Pembayaran Hutang"/"Tagihan" into "Hutang/Tagihan", a conflicting budget for the same month is dropped and the "Hutang/Tagihan" budget wins; transactions and income schedules are reassigned.
- `/hutang` remains the route name to avoid breaking links; only user-facing labels changed.

---

### 3.15 Priority Logic Fixes — Transaksi & Budgeting (2026-11-03, updated 2026-11-04)

> **Status**: implemented in code; recurring-income correction and auto-posting consistency updated 2026-11-04.

#### Fixed

- [x] **Debt payments count toward the Hutang/Tagihan budget**
  - `budgetStatuses()` and `budgetAdherence()` now treat `debt_flow = 'payment'` transactions as budget consumption.
  - `checkBudgetLimit()` includes debt payments when calculating category spending.
  - Debt payments are still excluded from income/expense analytics and are **not blocked** by strict budget enforcement, because paying a debt is an obligation.
- [x] **Savings deposit cap applies to every app path**
  - New shared helper `lib/savings-guard.ts` centralizes the month's net cash-flow check.
  - Enforced for `/tabungan` deposits, `/transaksi` savings deposits (create + edit), and Target contributions from `/transaksi`/`/goals`.
  - `/transaksi` now shows the available net cash flow and caps the deposit input the same way `/tabungan` does.
- [x] **Recurring income transactions are protected**
  - `/transaksi` badges them as **Pemasukan Rutin** and keeps a **Jadwal** link to `/pemasukan`.
  - Date and type are locked in the edit dialog; amount, category, and description can still be corrected for the current month.
  - Deleting a recurring income transaction remains blocked, preventing the auto-poster from recreating it.
- [x] **Monthly auto-posting is consistent across transaction-reading pages**
  - `/dashboard`, `/pemasukan`, `/transaksi`, `/analisis`, `/tabungan`, `/goals`, and `/histori` materialize due recurring income before calculating totals, reports, or deposit limits.

#### Decisions

- Debt payments affect budget usage but are not rejected by strict budget rules; they remain a separate ledger type.
- The savings cap is based on the selected month's **Arus Kas Bersih** (income + debt proceeds − expenses − debt payments − net savings).
- Schedule edits in `/pemasukan` apply to future postings. Current-month corrections are done by editing the posted transaction's amount/category/description in `/transaksi`.
- Per-month skipping/deleting of a recurring income transaction is still not supported; ending or deleting the schedule is the workaround.

#### Remaining follow-ups (not in this fix)

- Addressed in section 3.19 below.

---

### 3.16 Hutang/Tagihan Atomic Actions (2026-11-04)

> **Migration**: `supabase/migrations/0007_atomic_debt_actions.sql` — apply after `0006`.

- [x] **Atomic reopen**: `reopen_debt(p_debt_id)` deletes all payments and their linked transactions, then resets `paid_amount`, `status`, and `paid_at` in one database transaction.
- [x] **Atomic delete**: `delete_debt(p_debt_id)` blocks debts that still have payments, then removes the source transaction and the debt in one database transaction.
- [x] **Server actions**: `reopenDebt()` and `deleteDebt()` now call the RPCs directly instead of orchestrating multiple requests.
- [x] **Types and docs**: added the RPC signatures to `lib/types.ts` and updated migration order in `README.md`.

#### Decisions

- Reopening keeps the original loan-proceeds transaction; only payments and their transactions are undone.
- Deleting a debt that already has payments remains blocked; the user must undo payments first.
- The database RPCs are the source of truth, so a partial network failure cannot leave mixed state.

#### Remaining follow-ups

- Addressed in section 3.19 below.

---

### 3.17 Analytics Debt-Flow Visibility (2026-11-04)

- [x] Added a dedicated **Pembayaran Hutang/Tagihan** KPI to `/analisis` so debt payments are visible separately from ordinary expenses.
- [x] The **Ketaatan Anggaran** insight now explicitly notes that it includes debt payments.
- [x] Kept ordinary expense metrics—category pie chart, largest expense, and daily average—expense-only, matching the app's separate `debt` ledger type.

#### Decision

Debt payments count toward the Hutang/Tagihan budget, but they are not reclassified as expenses. Analytics shows them as their own cash-flow line instead of inflating expense charts.

---

### 3.18 Histori Pagination Clamp (2026-11-04)

- [x] `/histori` now mirrors `/transaksi`: an out-of-range `?page=` value falls back to the last valid page after the count is known.
- [x] Prevents empty tables and invalid ranges like “Menampilkan 2451–2400 dari 2400 transaksi” after filtering, deleting rows, or manually editing the URL.

---

### 3.19 Remaining Priority Fixes (2026-11-04)

> **Migrations**: `0008_debt_proceeds_category.sql`, `0009_manual_income_posting.sql` — apply after `0007`.

- [x] **`/transaksi` summary clarity**: the stats banner now states that the cards follow the active filter instead of the whole month.
- [x] **Zero-income budgets**: creating a budget requires an income base; existing budgets can be kept or reduced but not increased while income is unknown.
- [x] **`/analisis` income base**: percentage budgets now use actual + unposted planned income, matching `/anggaran`.
- [x] **Archived savings editing**: the transaction dialog includes the current category even when its savings account is archived; new entries still only see active categories.
- [x] **Debt proceeds category**: loan proceeds are tagged `Hutang/Tagihan` and historical uncategorized proceeds are backfilled (migration `0008`).
- [x] **Pagination**: `listMonthTransactions()` and goal contribution totals now read in 1,000-row chunks.
- [x] **`/pemasukan` posting feedback**: manual posting also includes `auto_post = false` schedules, returns the created count, and cards show “Sudah diposting”, “Belum diposting”, or “Menunggu tanggal N” (migration `0009`).

#### Decisions

- A missing income base blocks new budgets rather than silently bypassing the 100% rule.
- Manual income posting is explicit; automatic page/dashboard posting still respects `auto_post`.
- Goal contribution totals are chunked rather than switching the whole goals page to server-side pagination.

---

### 3.20 Guide Step Persistence (2026-11-04)

- [x] The guide CTA now waits for `completeOnboarding()` before navigating, so the target page cannot render the old guide at step 0.
- [x] The current guide step is stored in `localStorage` and restored when the guide is reopened from the profile menu or settings.
- [x] Closing, skipping, or finishing the main guide preserves the current step; only “Mulai ulang panduan” resets it to the beginning.
- [x] The guide is no longer rendered before its saved step is loaded, avoiding a first-render flash of the welcome step.

#### Decision

The guide step is device-local (`localStorage`) rather than a profile column. It is a UI walkthrough, so syncing it across devices is not worth a migration.

---

### 3.21 Per-page Guided Tours (2026-11-05)

- [x] The main guide now has **Alur awal** and **Semua fitur** tabs. Every dashboard page has its own step-by-step tour: Dashboard, Transaksi, Pemasukan, Anggaran, Hutang/Tagihan, Tabungan, Target, Laporan, Histori, Kategori, Pengaturan, and navigation/account.
- [x] Clicking a feature in the main guide navigates to its page and starts the tour with a spotlight and per-feature explanation.
- [x] Main-guide step, per-page tour step, and completed tours are stored in `localStorage`; an active tour is stored in `sessionStorage` so a refresh resumes it.
- [x] “Kembali ke panduan” reopens the main guide at the saved step without resetting it.
- [x] The guide is reachable from the profile menu, `/pengaturan`, and a new book icon in the topbar.
- [x] Missing targets (dismissed checklist, pagination, empty lists) fall back to a centered explanation instead of failing.

#### Decision

No new package was added. The overlay uses the existing React, Base UI buttons, and Tailwind tokens, so there is no new runtime dependency, network access, database change, or user-data storage.

---

### 3.22 Security Audit & Hardening (2026-11-05)

Scope: static review of auth/proxy, server actions, route handlers, Supabase RLS/storage, SQL functions, dependencies, response headers, and source-level backdoor checks. No live penetration test was performed yet; the cross-user breach tests below still need two real test accounts.

#### 3.22.1 Backdoor & supply-chain check

- [x] No `eval`, `new Function`, `child_process`, `exec`, `spawn`, `atob`/`btoa`, `dangerouslySetInnerHTML`, hidden iframes, or remote script tags in `app/`, `components/`, `lib/`, or `proxy.ts`.
- [x] Only three route handlers exist: `app/auth/callback`, `app/api/export`, and `app/api/export/xlsx`. No hidden/admin endpoints.
- [x] `next.config.ts` has no rewrites, redirects, or remote image allowlists.
- [x] No secrets in git history. Only `.env.example` was ever committed; `.env.local` and `docs/api/.env` are ignored.
- [x] No hardcoded credentials in source or `docs/api/smoke.http` (it reads `$dotenv` values).
- [x] `package.json` has no `postinstall`/`preinstall` hooks. The only dependency with an install script is `unrs-resolver` (legit ESLint resolver).
- [x] `cn` resolves to the official `shadcn-ui/cn` package. `chartsheet` is a small MIT XLSX-chart helper with no network or process access; review it again after upgrades.
- [x] `SUPABASE_SERVICE_ROLE_KEY` is only referenced by `lib/supabase/admin.ts` (`server-only`) and is not imported by any client component.
- [x] Re-run the backdoor grep after any dependency upgrade or new route handler. **Re-run 2026-11-06** after the Next.js 16.4.5 upgrade: no `eval`, `new Function`, `child_process`, `exec`/`spawn`, `atob`/`btoa`, `dangerouslySetInnerHTML`, iframes, or remote script tags in `app/`/`components/`/`lib/`/`proxy.ts`; still exactly three route handlers.

#### 3.22.2 Vulnerability findings (priority order)

- [x] **P0 — Upgrade Next.js `16.3.5` → `16.4.5+`.** `npm audit` reports critical advisories, including unauthenticated RCE in the Image Optimization API with SVG, RCE in `next/og` ImageResponse, RCE in `use cache` functions returning typed arrays, and SSRF in Image Optimization. The fix is a non-major upgrade. Re-run `npm run build` and `npm audit` after upgrading.
  - **Done 2026-11-06.** Upgraded `next` and `eslint-config-next` to `16.4.5`; `next` no longer appears in `npm audit`. `npm run lint` and `npm run build` pass on the upgraded toolchain.
- [x] **P0 — Upgrade `sharp` (`0.35.4`, high librsvg CVE) and `zod` (`4.6.4`, high DoS advisory).** Many remaining audit entries are dev-only (via `shadcn` and `eslint-config-next`); update those when compatible, but they do not ship to production.
  - **Done 2026-11-06.** `sharp` is now `0.35.5` via Next 16.4.5's optional dependency; direct `zod` is `4.6.7`. `npm audit fix` cleared all high/critical entries. Remaining: 13 dev-only advisories (2 low, 11 moderate) in `eslint-config-next`/`typescript-eslint` and `shadcn`; `shadcn` moved to `devDependencies` so it never ships with the app.
- [x] **P1 — Fix the open redirect in `app/auth/callback/route.ts`.** `next` is concatenated onto `origin`; `next=@evil.com` becomes `https://app@evil.com` and redirects off-site. Accept only same-origin relative paths (`next.startsWith("/") && !next.startsWith("//")`) and build the URL with `new URL(next, origin)` or `NEXT_PUBLIC_SITE_URL`.
  - **Done 2026-11-06.** `safeRedirectPath()` rejects absolute, protocol-relative, and backslash-prefixed values, resolves the rest against a dummy origin, and falls back to `/dashboard`; the redirect is built with `new URL(next, origin)`.
- [x] **P1 — Add security headers.** HSTS is already set by Vercel. Add `Content-Security-Policy` (nonce-based for Next inline scripts), `X-Frame-Options: DENY` / `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`. Set `poweredByHeader: false` to hide `X-Powered-By: Next.js`.
  - **Done 2026-11-06.** Static headers live in `next.config.ts`; the per-request nonce CSP is built in `proxy.ts` with `'strict-dynamic'`, forwarded to the renderer, and passed to `next-themes` from the root layout. `style-src` keeps `'unsafe-inline'` because Recharts/progress bars use style attributes. Verified with headless Edge on `/`, `/login`, and `/fitur` in both production and dev: every production script carries the nonce, hydration works, and **no CSP violations** were logged.
- [x] **P2 — Add rate limiting** for `/api/export*` and mutation server actions (Vercel WAF, Upstash, or Supabase rate limits). Supabase Auth has its own limits; the app endpoints currently have none.
  - **Done 2026-11-06.** Two layers: a Vercel WAF rule (documented in README) for `/api/export` and a per-user fixed-window counter in `0010_rate_limits.sql` + `lib/rate-limit.ts`. Exports share a limit of 20/hour; avatar uploads are limited to 10/hour. The RPC fails open if the counter is unavailable, so the migration can be applied without downtime. No new dependencies or external services. **Verified end-to-end after applying `0010`:** the RPC allowed 2 calls, blocked the 3rd, and did not affect the second user; `rate_limits` was unreadable through PostgREST; `/api/export` returned 20 × `200`, then `429` with `Retry-After: 3600` and the Indonesian message. The live WAF rule was also verified on the deployment: 10 requests reached the app (`401`), then the 11th and later returned `429`.
- [x] **P2 — Verify auth cookie flags** (`HttpOnly`, `Secure`, `SameSite`) and document why the browser Supabase client needs token access. A strict CSP becomes the main XSS mitigation if tokens stay readable by JS.
  - **Done 2026-11-06.** `lib/supabase/cookie-options.ts` now sets `HttpOnly`, `Secure` in production, `SameSite=Lax`, and `Path=/` on all Supabase cookies; `proxy.ts` and `lib/supabase/server.ts` share it. Verified with a forced refresh: the `sb-…-auth-token` response carried `Secure; HttpOnly; SameSite=lax`. The browser client is unused, so no JS needs the session; `lib/supabase/client.ts` records the trade-off.
- [x] **P2 — Avatar uploads: validate magic bytes**, not only the client-declared MIME type. Keep the bucket private, per-user folder RLS, and the 1-hour signed URL TTL.
  - **Done 2026-11-06.** `detectAvatarMime()` sniffs JPEG/PNG/WebP magic bytes; `uploadAvatar` trusts the detected type for the extension and stored content type and rejects anything else. Verified with sample headers (JPEG/PNG/WebP accepted, text rejected).
- [x] **P2 — Restrict remote avatar URLs to `https://`** (`isRemoteAvatar` currently accepts `http://`).
  - **Done 2026-11-06.** `isRemoteAvatar()` accepts only `https://`; legacy/absolute non-HTTPS values fall back to initials and are never passed to storage cleanup.
- [x] **P3 — CSV formula injection:** normalize/strip leading whitespace and control characters before the `= + - @` prefix check.
  - **Done 2026-11-06.** `escapeCsvCell()` checks the trimmed-start value so leading whitespace/control characters cannot bypass the guard, while the apostrophe is still prepended to the original cell.
- [x] **P3 — Export size:** cap date ranges or stream so CSV/XLSX stays under the Vercel 4.5 MB response limit.
  - **Done 2026-11-06.** `EXPORT_ROW_LIMIT = 10_000`; `listAllTransactions()` fetches at most one row past the cap and reports `truncated`, and both export routes return a `400` with an Indonesian message asking the user to narrow the range. The history export buttons now fetch the file and show the server message as a toast instead of downloading a JSON error.

#### 3.22.3 Checks that passed (keep as regression checks)

- [x] `proxy.ts` protects every non-public route; `/api` is public at the proxy level but both export routes return JSON `401` without a session.
- [x] Every server action calls `requireUser()` and scopes mutations by `user_id` or `id = user.id`.
- [x] Every action input is parsed with the matching Zod schema (dates, enums, amount bounds, text length).
- [x] RLS is enabled on all public tables (`profiles`, `categories`, `transactions`, `budgets`, `savings_goals`, `goal_contributions`, `debts`, `monthly_incomes`, `savings_accounts`, `debt_payments`) with per-user select/insert/update/delete policies.
- [x] `monthly_summary` uses `security_invoker = true`.
- [x] Storage: `avatars` bucket is private, policies restrict to `{auth.uid()}/*`, MIME types and 2 MB limit are enforced, and only object paths are persisted. Uploads are now also validated by magic bytes (`detectAvatarMime`).
- [x] RPCs (`record_savings_entry`, `record_debt`, `pay_debt`, `delete_debt`, `delete_debt_payment`, `reopen_debt`, `contribute_to_goal`, `materialize_monthly_incomes`, `create_savings_account`) are `security invoker` and derive the user from `auth.uid()`. `handle_new_user` is `security definer` with `search_path = public`.
- [x] No SQL string interpolation in app queries; migrations use static SQL (the one `format()` call only drops a known constraint name).
- [x] CSV export escapes quotes/newlines and prefixes formula characters, including cells whose formula marker follows leading whitespace; XLSX is generated through a library.
- [x] Exchange-rate fetch uses a fixed URL, a 5-second timeout, caching, and a checked-in fallback.
- [x] OAuth uses Supabase PKCE; `getUser()` validates the session per request in proxy and server actions.
- [x] Account deletion remains disabled.
- [x] **Profile column grants (`0026_profile_column_grants.sql`)**: table-wide `UPDATE` on `public.profiles` is revoked from `authenticated`; only the ten columns the server actions write are granted. A new `profiles` column that a server action writes must be granted UPDATE in a new migration (for example `0027_profile_column_grants.sql`), or the settings action fails with a generic error; the missing grant is visible in the Supabase logs.
  - Migration and `tests/profile-grants.test.ts` written 2026-11-26; `0026` was applied to the linked project by the owner. The `403`/`204` smoke checks in `docs/api/smoke.http` (STEP 8) and the twelve-writer checklist are still pending live verification.

#### 3.22.4 Breaching test plan (manual, requires two test users)

> **2026-11-06 run:** the cross-user RLS + storage suite passed **41/41** against the linked Supabase project using the two test accounts in `docs/api/.env`. No rows or avatar objects leaked across users; forged inserts were rejected with `42501`.

- [x] Cross-user read/write via PostgREST with user B's token for every table and view; expect zero rows / RLS denial.
  - **PASS 2026-11-06.** Own reads, cross-user reads, and anonymous reads checked for `profiles`, `categories`, `transactions`, `budgets`, `savings_goals`, `goal_contributions`, `debts`, `savings_accounts`, `monthly_incomes`, `debt_payments`, and `monthly_summary`. Cross-user `PATCH`/`DELETE` on a disposable transaction returned `[]` and left the row unchanged; inserting with user B's `user_id` returned `403` / `42501`.
- [x] Cross-user storage read/delete under `avatars/<other-uid>/...`; expect denial.
  - **PASS 2026-11-06.** Uploaded a disposable PNG under user B's folder: user A could not sign or delete it (`400`), the object survived, user B could sign it, and user A's folder list returned no objects.
- [x] IDOR on every server action and RPC with a foreign ID; expect "not found"/denial.
  - **PASS 2026-11-06.** With user A calling RPCs against disposable user-B rows: `pay_debt`, `reopen_debt`, `delete_debt`, `delete_debt_payment`, `record_savings_entry`, and `contribute_to_goal` all returned `400` and left B's debt, payment, balance, and contribution count untouched. `record_debt`, `create_savings_account`, and `materialize_monthly_incomes` take no foreign IDs (they derive the user from `auth.uid()`).
- [x] Call `/api/export` and `/api/export/xlsx` without a session (401) and with user B's cookie (own rows only).
  - **Verified 2026-11-06.** Unauthenticated both routes returned `401 application/json` locally and on the deployment. With user B's session cookie, `/api/export` returned 20 × `200 text/csv` and the 21st request returned `429` with `Retry-After: 3600`; the route always scopes rows by the authenticated `user.id`, and cross-user read isolation was covered by the 41-check suite above.
- [ ] Attempt `/auth/callback?code=...&next=@evil.com` and `next=//evil.com`; expect a same-origin redirect only.
  - The fix now lives in `lib/auth/safe-redirect.ts` and passed 11 cases (`@evil.com`, `//evil.com`, `/\evil.com`, absolute URLs, query/hash preservation). A live run with a valid PKCE code is still pending.
- [x] Verify headers and cookie flags on the deployed URL.
  - **PASS 2026-11-06.** The live deployment returns `Content-Security-Policy` (nonce, `strict-dynamic`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`, with no `X-Powered-By`. A forced session refresh on the deployed URL set `sb-…-auth-token` with `Secure; HttpOnly; SameSite=lax`.
- [x] Run `npm ci` and `npm audit` in a clean environment; confirm no unexpected install scripts.
  - **PASS 2026-11-06.** Clean `npm ci` installed 598 packages; `npm audit` reports 13 dev-only low/moderate advisories and **0 production vulnerabilities**; the only install script is `unrs-resolver` (ESLint's resolver). `npm run lint` and `npm run build` pass after the clean install.

---

### 3.23 Financial Data Prune (2026-11-06)

> **Migration**: `supabase/migrations/0011_prune_financial_data.sql` — apply after `0010` before using Settings → Hapus Data Keuangan.

- [x] **Migration + RPC**: `prune_financial_data()` deletes the caller's debt payments, debts, contributions, goals, savings accounts, budgets, transactions, income schedules, and custom categories in one transaction. Profile, avatar, preferences, and default categories are kept.
- [x] **Server actions** in `lib/actions/data.ts`: `createPruneChallenge()` writes a 6-character code to an HttpOnly 5-minute cookie; `pruneFinancialData()` validates the code, rate-limits attempts, calls the RPC, clears the cookie, and revalidates every financial route.
- [x] **Settings UI**: `PruneDataCard` + `PruneDataDialog` in `/pengaturan` with a two-step confirmation: warning/confirm, then type the displayed code before the destructive action. Indonesian/English copy added to the dictionary.
- [x] **Scope safety**: only `user_id = auth.uid()` rows are deleted; the RPC is `security invoker` with RLS, and the confirmation cookie is bound to the signed-in user id.
- [x] Apply `0011_prune_financial_data.sql` to the linked Supabase project.
  - **Confirmed 2026-11-06.** The RPC exists and an anonymous call is denied with `401 / 42501`.
- [x] Manual UI test after applying the migration (cancel path, wrong code, expired code, success).
  - **Challenge flow 2026-11-06.** Card visible, warning step opens, 6-character code shown, cookie hidden from `document.cookie`, wrong code disables submit, correct code enables it, and Cancel closes the dialog. The challenge cookie is `HttpOnly; Secure; SameSite=Lax` with a ~298-second TTL.

#### Security test (2026-11-06)

- **Anonymous:** `POST /rpc/prune_financial_data` returns `401 / 42501`; `anon` has no execute grant.
- **Cross-user:** pruning user B removed B's 8 transactions, 2 budgets, 1 goal, 1 contribution, and 2 savings accounts; user A's identical counts (16 transactions, 5 budgets, 2 goals, 2 contributions, 2 accounts) were untouched.
- **Scope:** B's profile stayed identical, all 13 default categories remained, a disposable custom category was deleted, B could insert a new transaction afterward (`201`), and a second prune returned zero counts (idempotent).
- **Finding (accepted):** the RPC is callable directly by any authenticated user, so the typed code can be bypassed outside the UI. It only deletes the caller's rows and is equivalent to deleting rows directly through PostgREST; the code is an accidental-deletion guard, not an authorization factor. Making it a hard gate would require revoking execute from `authenticated` and routing through a service-role server action, which this project deliberately avoids.

#### Decisions

- Custom categories are deleted with the ledger; seeded defaults stay so the app remains immediately usable.
- Rate limits: 10 challenge requests/hour and 3 prune attempts/hour per user.
- The typed code is a confirmation step, not a password; the server still validates it against the HttpOnly cookie and scopes every delete by `auth.uid()`. Direct RPC callers can skip the code, but they can only affect their own data.

---

### 3.24 In-App Debt Notifications (2026-11-07)

> **Migration**: `supabase/migrations/0012_notifications.sql` — apply after `0011` before using the bell or notification settings.

- [x] **Migration + RLS**: `notifications` (one row per user/day via `dedupe_key`) and `notification_preferences` (debt toggle + 0–30 day lead window), both per-user select/insert/update; notifications are deletable by their owner.
- [x] **Daily digest generation**: the dashboard layout runs `syncDebtNotifications()` as the signed-in user. It collects unpaid debts inside the reminder window (overdue included), builds a capped payload of the most urgent debts, and upserts one digest per day. Failures are non-fatal.
- [x] **Bell UI**: topbar bell with unread count, popover list, per-item mark-as-read, “mark all as read”, and `/hutang` links. Text is rendered in the active locale with the selected display currency.
- [x] **Preferences UI**: `/pengaturan` card with a debt-reminder toggle and lead-time select (due day or 1/2/3/5/7/14 days before).
- [x] **Localization + errors**: all new copy is in `id`/`en`; new action errors are covered by `localizeActionError`.
- [x] **Tests**: 9 new Vitest cases for the reminder window, digest key, remaining amount, urgency sorting, payload cap, and preference validation (55 total).
- [x] Apply `0012_notifications.sql` to the linked Supabase project before the bell or preferences can persist.
  - **Applied and verified 2026-11-07.** Both tables return `200`; an anonymous read returns no rows. A real `/dashboard` render as user A created exactly one `debt_digest:2026-11-07` row (2 debts, overdue first, remaining amounts), and a second render did not duplicate it. Cross-user RLS: user B could not select, update, or delete user A's notification. Seed data for user A was restored (16 transactions, 5 budgets, 2 goals, 2 contributions) plus two `[seed]` debts for reminder testing.
- **Decision:** no Web Push and no service-role/cross-user path. Reminders appear when the app is opened; this is documented in the settings card.

---

### 3.25 Design Rework — All Feature Pages (requested 2026-11-09)

> **Status**: next priority. The landing screenshot in 3.12.6 is blocked until this is complete. Do not change business logic, Supabase queries, server actions, or data shape.

- [ ] **Audit** every page at 375/768/1280 in light and dark. Record hierarchy, density, token drift, contrast, focus, and motion gaps. A quick pass is done on dashboard, transaksi, and anggaran; the full page audit is next.
- [x] **Direction chosen (2026-11-09): Precision Brand + semantic status colors.**
  - Brand red is identity: logo, active/selected states, focus accents, large fills.
  - Green = income; red = expense/overdue/destructive; blue = savings; amber = warning/due soon. These informational colors stay.
  - Light theme uses darker text variants for AA; the bright `#ff2c33` is for fills, large text, and dark surfaces.
  - Color is never the only signal; pair it with an icon, label, or sign.

| Role | Light | Dark | Use |
|---|---|---|---|
| `brand` | `#c81e24` | `#ff2c33` | brand text/icons, fills |
| `brand-bright` | `#ff2c33` | `#ff2c33` | large fills, top rails, preview bars |
| `brand-strong` | `#a8181d` | `#ff6b70` | hover/emphasis |
| `brand-soft` | `#fff1f1` | `#2a1517` | active nav tint, selected rows |
| `positive` | existing `--positive` | existing `--positive` | income, positive deltas |
| `negative` | existing `--negative` | existing `--negative` | expense, over budget, overdue |
| `warning` | existing `--warning` | existing `--warning` | due soon, budget warning |
| `info` | existing `--info` | existing `--info` | savings, neutral info |
| `chart-1..5` | positive / negative / info / warning / muted | same | charts only |
- [x] **Tokens and primitives**: update `app/globals.css` and `components/ui/*` once so every page inherits the direction. **First slice 2026-11-09:** brand-strong/soft/bright, accessible light brand, card elevation, denser table headers/cells.
- [x] **Shell**: sidebar active pill, topbar, mobile drawer, and route transitions. **First slice 2026-11-09:** sliding brand pill with Motion, 240px sidebar, page fade retained.
- [ ] **Pages in order**: dashboard → transaksi/histori → anggaran/tabungan/goals/hutang/pemasukan/kategori → analisis/pengaturan/login/landing/fitur. **First slice 2026-11-09:** dashboard and transaksi done; the rest inherit tokens/primitives and still need their page pass.
- [ ] **Per-page checks**: 375/768/1280, light/dark, `id`/`en`, empty/loading/error states, keyboard focus, no behavior diff. **First slice:** dashboard and transaksi checked at 1280 light/dark and 375 dark; full matrix pending.
- [x] **Design lab preview (2026-11-09)**: public `/lab/dashboard` with dummy data, an asymmetric layout, the brand system, and landing motion. Prototype only; the real dashboard and Supabase data are untouched. `/lab` was added to the public proxy paths.
- [x] **Real dashboard (2026-11-09)**: replaced the old card grid with the lab overview using live data: hero balance and sparkline, cash-flow ring, metric rail, custom animated chart with 1/3/6-month range, categories, recent activity, budgets, goals, accounts, next bill, and the getting-started card. Queries, currency, locale, and actions are unchanged.
- [ ] **Screenshot handoff**: only after the last page is final, run 3.12.6.

---

### 3.26 Public Pages Redesign — Home, Fitur, Login (requested 2026-11-09)

> **Status**: complete (2026-11-09). The previous public layout was replaced with the Precision Brand + lab language from 3.25. The 3.12.6 screenshot task stays blocked until every app page is final.

- [x] **Shared public shell**: sticky translucent header, logo, Features link, theme toggle, sign in, and the existing footer.
- [x] **Dashboard preview**: compact lab-style app window with dummy data, sliding nav pill, mini chart, and metric rows. Click-only, no auto-play.
- [x] **Home**: asymmetric hero with the preview, a 2x2 feature grid, a three-step band, and a final CTA.
- [x] **Fitur**: hero with the preview, a six-feature bento grid, the three steps, the development notice, and a final CTA.
- [x] **Login**: split brand panel and auth panel; keep Google OAuth, terms, deleted state, and the terms dialog.
- [x] **Verify**: 390/768/1280, light/dark, `id`/`en`, deleted state, terms dialog, keyboard-visible focus, and no behavior diff; then lint/build.

---

### 3.27 App Pages Lab Pass — Transactions, Planning, Reports, Settings (requested 2026-11-10)

> **Status**: complete (2026-11-10). The approved dashboard-lab system is applied to the remaining app pages. Queries, actions, dialogs, forms, filters, and empty/loading/error states are unchanged. The 3.12.6 screenshot task stays blocked until the last page is final.

- [x] **Shared primitives**: `PageHeader` (mono eyebrow, title, actions), `MetricCard` (focal and standard), and `TabNav` for link tabs.
- [x] **Transactions**: `/transaksi` and `/histori` headers, stat rail, table headers, and money alignment.
- [x] **Planning**: `/anggaran`, `/tabungan`, and `/goals` headers, stat rails, tab tracks, and card labels.
- [x] **Obligations**: `/hutang`, `/pemasukan`, and `/kategori` headers, stat rails, card labels, and group headers.
- [x] **Reports and settings**: `/analisis` header, timeframe control, chart cards, and `/pengaturan` header and surfaces.
- [x] **Verify**: 390/768/1024/1280, light/dark, `id`, dialogs unchanged, keyboard focus, no horizontal overflow, no money clipping, no behavior diff; then tsc, 67 tests, lint, build.

---

### 3.28 Dialog, State, and Settings Finish (requested 2026-11-10)

> **Status**: complete (2026-11-10). The remaining dialog, form, state, settings, and sidebar surfaces now use the lab system. Every mutation, validation rule, and dialog behavior is unchanged.

- [x] **Shared primitives**: dialog card surface with brand rail and blurred overlay, brand focus rings, compact labels, brand switch and progress, lab tab track.
- [x] **Inline dialog controls**: segmented tracks, active pills, brand links and accents in transaction, budget, goal, debt, and category flows.
- [x] **Loading and error states**: shared `PageLoading` and `PageError` across every dashboard route.
- [x] **Settings surfaces**: guide, notifications, export, prune, danger zone, profile, and preferences cards.
- [x] **Sidebar**: workspace label, divider, and lab navigation treatment.
- [x] **Verify**: dialogs at 390/1280, light/dark, settings page, loading/error components compile, keyboard focus, no behavior diff; then tsc, 67 tests, lint, build.

---

### 3.29 Transaction Feature Redesign (requested 2026-11-10)

> **Status**: complete (2026-11-10). The whole `/transaksi` feature now uses the lab system. Filters, pagination, add/edit/delete, and savings/goal/debt flows are unchanged.

- [x] **Summary band**: focal net cash flow card plus a 2x2 income, expense, savings, and debt rail.
- [x] **Filter toolbar**: search with clear, month and category controls, and a type segmented track with reset.
- [x] **Ledger**: desktop table plus mobile transaction cards, compact pagination, and a lab empty state.
- [x] **Delete surface**: lab alert-dialog surface and transaction summary.
- [x] **Verify**: 390/1280, light/dark, filtered and empty states, add/edit/delete flows, no overflow, no behavior diff; then tsc, 67 tests, lint, build.

**Fix 2026-11-12**: the entry type track forced five tabs into equal columns. "Debts/Receivables" was wider than its cell, so it overlapped the neighbour and squeezed its icon. The tab now uses the short label `typeDebtShort` ("Hutang" / "Debt"), the icon is `shrink-0`, and the label is wrapped in a truncating span so no future label can overlap. The full `typeDebt` label stays in the filter select.

---

### 3.30 Product Direction — Daily Hook, Debt Direction, Navigation Compression (requested 2026-11-10)

> **Status**: 3.30.1 shipped 2026-11-10. 3.30.2 to 3.30.4 not started. Order matters: 3.30.1 first, it sets the daily surface the rest has to keep clean.
> **Non-goals**: offline transaction entry, CSV import, real push notifications, payday-cycle budgeting.
> 3.12.6 (landing screenshots) stays blocked until this section ships.

**Why**: the app already covers the hard parts (partial debt payments, savings capped by real cash flow, budgets that follow income). The gaps are that nothing on the dashboard is a daily reason to open the app, and that recording a day and finding an old row both take more navigation than they should.

---

#### 3.30.1 Make — "Sisa aman" safe-to-spend

> **Status 2026-11-10**: helper (`safeToSpend`), dashboard hero, `id`/`en` copy, and 6 tests shipped. Net Balance is no longer a second headline; it is the subtotal inside the breakdown. Browser check at 375/768/1280 in both locales still manual.

**Goal**: one number at the top of `/dashboard` that answers "how much can I still spend before the next income".

```
Sisa aman sampai 25 Nov        Rp 1.840.000
≈ Rp 115.000 / hari · 7 tagihan sudah dipotong
```

**Formula** (derived only, no schema change):

```
sisaAman = income received this month    // posted income + loan proceeds
         − expense transactions (month)
         − unpaid payable debt remaining, due on/before month end
         − debt payment transactions (month)
         − net savings (deposits − withdrawals)
```

- **Decision 2026-11-10: received income only, not `getMonthIncomeBase()`.** Counting salary that has not arrived would suggest spending money the account does not hold yet. The dashboard already posts due recurring income, so the number is correct on payday.
- Equivalent to `netCashFlow()` minus upcoming obligations.
- **Do not subtract goal contributions separately.** They already exist as savings transactions and would double count. Guarded by a test.
- The daily figure divides by remaining days in the month from `APP_TIME_ZONE`, today included.

**Files**
- `lib/analytics.ts`: pure `safeToSpend({ incomeBase, expense, debtDue, debtPaid, savings })` plus a `perDay` helper.
- `lib/data.ts`: reuse the existing reads; add `listUnpaidDebtsDueBy(client, monthEnd)` if the current `listDebts({ status })` fetch is too wide.
- **Decision 2026-11-10: merged into the existing hero.** A separate strip next to the Net Balance card showed two near-identical numbers (net cash flow, and net cash flow minus bills); on a month with no unpaid bills they were identical. One headline now, with `net cash flow → bills → sisa aman` as its breakdown, so the relationship is visible instead of duplicated.
- `components/dashboard/dashboard-overview.tsx`: the hero shows Sisa aman with its per-day figure and the receipt breakdown below it.
- `lib/i18n/dictionaries.ts`, `tests/analytics.test.ts`.

**Edge cases**
- No income base → show `Belum ada pemasukan tercatat` and a link to `/pemasukan`. Never render a number.
- Negative result → show it negative with warning copy. Do not clamp to 0, that hides over-commitment.
- Last day of the month → divide by 1, never 0 or `NaN`.
- Amounts stay IDR in the database; render through `useCurrency()`.

**Acceptance**
- [ ] The number equals `netCashFlow() − unpaid payable due this month` for the test account, verified in the browser.
- [ ] The breakdown shows each subtraction with the category or debt it came from, checked visually.
- [ ] Refreshes after transaction, debt, savings, goal, and income mutations.
- [x] `id`/`en` copy, no hardcoded currency, tests for the double-count guard and the negative case. **6 tests, 73 passing 2026-11-10.**
- [x] One headline number: net cash flow renders once, as the breakdown subtotal. **2026-11-10.**

---

#### 3.30.2 Change — debt direction (`hutang` / `piutang`)

**Goal**: track money I lent, not only money I owe, without a second app.

**Migrations**: `supabase/migrations/0013_debt_direction.sql` (applied 2026-11-10) and `supabase/migrations/0014_receivable_payments.sql` (**written 2026-11-10, apply before using Receive**).

**Shipped 2026-11-10**
- Direction column, guarded check, index, and RLS re-asserted in `0013`.
- `/hutang` is one page with **two tables**: Hutang on top, Piutang below. Each has its own header, count, and subtotal, so a row's side is obvious without a chip or a filter step. Each table shows three rows and scrolls inside itself, so the page stays short regardless of how many records exist.
- Stats are a single strip (Total Hutang, Total Piutang, Posisi Bersih, near-due count) instead of a four-card rail, which frees the screen for the tables.
- Desktop shows both tables side by side at 2xl and stacks below that, so the page fits one screen at common laptop widths.
- The payment dialog opens with the full remaining amount pre-filled, so settling a bill is one confirmation instead of typing the number.
- The debt dialog asks for the type on create and hides the cash-in option for receivables. Editing keeps the original direction.
- Row copy follows the side: "Remaining receivable", "Received", "Receive".
- Dashboard next-bill and the notification digest are payable-only.
- `0014` makes `pay_debt` write `debt_flow = 'proceeds'` (cash in, outside the expense budget) for receivables, with a receivable description. Until it is applied, receiving a receivable records an outflow.

**Acceptance**
- [x] A receivable shows under Receivable, never in next-bill or notifications.
- [x] Receiving payment reduces the receivable and creates one linked transaction. *(Row behavior verified with temporary data; the cash-flow sign needs `0014`.)*
- [ ] Receivables never appear in income, expense, budget, or savings-rate metrics. *(Depends on `0014`.)*
- [ ] Two-user RLS re-check for the new column.

---

#### 3.30.3 Remove — merge `/histori` into `/transaksi`

**Goal**: one ledger instead of two tables that must stay in sync.

- `/transaksi` header gets a range control: `Bulan ini` (default) / `Rentang tanggal`. Range mode reveals the existing from/to inputs and resets pagination.
- Port `/histori`'s server-side `sort`/`dir` into `/transaksi`; keep page clamping (3.18).
- Export CSV/XLSX buttons move to the ledger header and keep the 10k row cap, 20/hour limit, and disabled-when-empty behavior.
- Delete `app/(dashboard)/histori/**`; keep `components/history/date-range-filter.tsx` if `/transaksi` reuses it, move the rest into `components/transactions/`.
- Add a permanent redirect `/histori` → `/transaksi` in `next.config.ts` so bookmarks do not 404.
- Update `REVALIDATE_PATHS` in `lib/actions/helpers.ts` (drop `/histori`), `components/nav.ts`, guide tours, dictionaries, `proxy` protected paths if present, `README.md`, and any `/fitur` copy.

**Acceptance**
- [ ] One table handles month mode, range mode, search, type, category, sort, pagination, and both exports.
- [ ] Filters survive refresh and pagination; reversed ranges are blocked in the date pickers and a direct reversed URL shows the range error instead of swapping.
- [ ] No route, nav item, tour step, or revalidation entry still references `/histori`.

**2026-11-13:** reversed ranges no longer swap silently. The start picker cannot pass the end date, the end picker cannot precede the start, and a reversed URL renders the filter bar with `fromAfterTo` and no ledger query.

---

#### 3.30.4 Remove — move `/kategori` into `/pengaturan`

- New "Kategori" card on `/pengaturan` reusing `components/categories/*` unchanged.
- Delete `app/(dashboard)/kategori/**`; redirect `/kategori` → `/pengaturan#kategori`.
- Update the `categories` revalidation scope to `/pengaturan`, remove the nav item and its page tour.
- Keep every rule: default categories protected, rename rules, fallback reassignment, usage counts.

**Acceptance**
- [ ] Category CRUD and all protections behave exactly as before, from settings.
- [ ] Sidebar has 8 items: Dashboard, Transaksi, Pemasukan, Anggaran, Hutang, Tabungan, Target, Laporan.
- [ ] No dead links, no orphaned tour steps, dictionary parity passes.

---

#### 3.30.5 Deferred — payday-cycle budgeting

Recorded so it is a decision, not a side effect: budgets key off `budgets.month = YYYY-MM-01`, and every helper (`getMonthIncomeBase`, `listBudgetsForMonth`, `MonthPicker`, analytics ranges, exports) assumes calendar months. A gajian anchor needs a period concept across data, analytics, exports, and UI. **Revisit only after 3.30.1 proves the daily number gets used.**

#### 3.30.6 Docs & verification

- [ ] `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- [ ] Update the 3.1 status snapshot and the route list in `README.md`.
- [ ] Re-run the two-user RLS check for `debts.direction`.

---

### 3.31 App Shell Scroll Container (2026-11-10)

> **Status**: fixed 2026-11-10. Navigation no longer requires scrolling back to the top.

**Problem**: on desktop the sidebar and the topbar scrolled away with the page, so changing pages meant scrolling up first.

**Root cause**: the document itself was the scroll container (`min-h-screen` shell) and the `<aside>` had no height constraint or positioning, so it stretched with the page content and left the viewport. The topbar relied on `position: sticky` inside that same document scroll.

**Fix**: one viewport-height shell with a single inner scroller.

- Shell: `fixed inset-0 overflow-hidden`, so it is out of flow and the document has no scrollable area.
- Sidebar: fixed 240 px column with `overflow-y-auto`, outside the scroller, always visible.
- Topbar: static flex child above `<main>`; the `sticky` class was removed because it no longer applies.
- `<main>`: `flex-1 min-h-0 overflow-y-auto`; the footer moved inside it so it still sits at the end of the content.
- Route changes reset `main.scrollTop`, because the window no longer scrolls.
- Scrollbars are themed: thin, rounded, token-driven thumb (muted ink, transparent track) with a stronger hover, in both themes. Chromium uses `::-webkit-scrollbar`, Firefox uses `scrollbar-color`.

**Correction 2026-11-10**: `h-dvh overflow-hidden` fixed the sidebar but `/dashboard` still scrolled the window. Measured at 1440×900: the document reported `scrollHeight` 1855 against a 900 px viewport, so `window.scrollTo` moved the header and sidebar even though every box was clipped at 900. `position: fixed; inset: 0` removes the shell from flow and drops `scrollHeight` to exactly 900.

**Verified 2026-11-10**: signed-in session, headless Edge, production build, 1440×900.
- `/dashboard`: document `scrollHeight` 900, `window.scrollTo(0, 500)` stays at 0, `main` scrolls 600 px with the header and sidebar at `top: 0`.
- `/transaksi`: same result.

**Not verified**: 375 px with a real device, the guide overlay, and dialog scroll behavior.

---

### 3.32 Design Direction Correction (2026-11-10)

> **Decision**: the lab / precision-brand design is the approved direction and stays on every page. The dashboard is not part of any redesign pass.

**What happened**: a monochrome "Ledger" direction was proposed and briefly applied (desaturated status colours, hairline cards, flattened hero, flat transaksi summary). It was rejected: the dashboard hero is approved as it was, and the colour-coded status system is part of the product.

**Reverted 2026-11-10**: tokens, card elevation, the focal metric card, the transaction summary, and the dashboard hero all match the approved design again.

**Kept**, because these were requested separately from the palette: no `RUANG KERJA` breadcrumb, and no page eyebrow where it only repeated the title. The dashboard keeps its `RINGKASAN · <month>` eyebrow because it carries different information. The route skeletons show the brand bar only for the dashboard variant.

**Correction 2026-11-10 (second pass)**: the dashboard eyebrow and its month subtitle are restored; the eyebrow stays wherever it adds information instead of repeating the `h1`.

**Page pass** (lab direction, no palette change):
- [x] Money inputs 2026-11-10: the active currency sits inside the field as a small mono prefix, and the field labels stopped repeating `(IDR)`.
- [x] `/anggaran` 2026-11-10: header reduced to one line, income context moved to a compact meta row, a section header introduced for the card grid, and the per-card enforcement label now appears only when it overrides the global mode (which was wrapping the meta line).
- [x] `/tabungan` 2026-11-10: header reduced to one line with the deposit cap as its own meta row; shared `TabNav` now hugs its content instead of spanning the page (also affects `/goals` and `/hutang`).
- [x] `/tabungan` account card 2026-11-10: the balance now sits on the same dark focal panel as the dashboard hero (dot grid, muted label, 24px value) with opening balance and last movement inside it; the account type is a neutral chip, notes are plain text, and the deposit/withdraw actions anchor the bottom. The account colour is a dot beside the name, not a full-width rail.
- [x] Accent roles 2026-11-10: neutral totals (active accounts, total budget, total debt, goal total, income total) use the neutral icon tone instead of brand red. Red stays identity plus expense, overdue, and destructive. A saturated 2px rail across the savings card also read as a status accent, so it became a dot.
- [x] Route skeletons 2026-11-10: the `table` variant mirrors `/transaksi` (focal block plus 2x2 metrics, filter toolbar, ledger rows) and placeholder bars use a visible tone instead of the near-white muted.
- [x] `/goals` 2026-11-10: removed the red rail from every goal card and the brand-red "Aktif" badge, so red no longer marks a healthy goal. Progress is blue for active goals, green for achieved; the card grid gets the same section header as the other planning pages.
- [x] `/hutang` 2026-11-10: the three-column card grid became a grouped ledger. Debts are grouped as overdue, due in 7 days, upcoming, and paid, each row with a date block, countdown, payment progress, remaining amount, and inline actions. The rail-and-badge card is gone.
- [x] `/pemasukan` 2026-11-10: the four stat cards became one runway strip (received against planned, progress bar, the next schedule), and the card grid became a day-ordered timeline so the month reads as a payday sequence.
- [x] `/histori` 2026-11-10: merged into `/transaksi`. The ledger has a Month / Range switch, sort controls in range mode, date inputs, and both export buttons in the header. `/histori` permanently redirects to `/transaksi`; the route, nav item, and guide tour are gone.
- [x] `/kategori` 2026-11-10: moved into `/pengaturan#kategori` as a card, reusing the list and dialogs. `/kategori` permanently redirects there; the route, nav item, and guide tour are gone.
- [x] `/analisis` 2026-11-10: the report opens with its conclusion — top category and share, daily average, savings rate, budget adherence — then one full-width trend chart and a ranked category list instead of a pie. A Print report action renders the page without the app shell.
- [x] `/pengaturan` 2026-11-10: a sticky section index (Profile, Preferences, Notifications, Categories, Download my data) sits beside the cards on desktop and becomes a scrollable chip row on mobile, so the page can grow without becoming a single long scroll.
- [x] App page pass complete. Public pages (`/`, `/fitur`, `/login`) keep their existing look by decision.

**Verified 2026-11-10**: `npx tsc --noEmit`, 73 tests, `npm run lint`, `npm run build`; `/transaksi` and `/anggaran` re-checked at 1280 light after the revert.

---

### 3.33 Local Email/Password Sign-in (requested 2026-11-10)

> **Status**: shipped 2026-11-10. This is a testing convenience, not a production feature.

- `/login/email` signs in with email and password, then redirects to `/dashboard`.
- Enabled by default in development. In production the route returns 404 unless `NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN=true`, so the public deployment keeps Google as the only entry.
- The action returns one generic error for a wrong password and an unknown email, so the form cannot be used to test which emails exist.
- `/login` shows a "Masuk dengan email" link only when the page is enabled.
- No new dependency. Zod schema in `lib/validation.ts`, flag in `lib/auth/password-login.ts`.

**Verified 2026-11-10**
- Production build with the flag: the page renders, the real test account signed in, and the browser landed on `/dashboard`.
- Production build without the flag: `/login/email` returns `404`.
- `npx tsc --noEmit`, 73 tests, `npm run lint`, `npm run build`.

**Environment**: `NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN` documented in `.env.example` and the README local-setup section.

---

### 3.34 Dashboard Locale Follows the Profile (2026-11-10)

**Bug**: dashboard pages rendered a mixed language. Server strings came from the `locale` cookie while client components used `profiles.locale`. After a fresh sign-in the cookie is `id` by default, so an English profile showed Indonesian titles, tabs, stat labels, and page descriptions on every page except `/dashboard`, which already read the profile.

**Fix**: `getDashboardI18n()` in `lib/i18n/server.ts` reads the profile locale, with React `cache()` deduping it per request. The ten dashboard pages use it instead of `getServerI18n()`. Public pages keep the cookie.

**Verified 2026-11-10**: with `profiles.locale = 'en'` and a stale `locale=id` cookie, `/anggaran` and `/hutang` render fully English; user data such as category names stays exactly as entered.

---

### 3.35 Capture From Anywhere (2026-11-11)

> **Status**: shipped 2026-11-11.

**Why**: recording is the loop the app exists for, and it required walking to `/transaksi` first. From any dashboard page there is now a `+` in the topbar, plus the `N` shortcut.

- The button links to `/transaksi?add=1`, which seeds the dialog open and strips the param so a refresh does not reopen it.
- On `/transaksi` the button dispatches a window event instead of navigating, so a second press just reopens the dialog.
- The shortcut ignores inputs, textareas, selects, contenteditable, and open dialogs, so typing `n` in a form is safe.
- Copy is `id`/`en`; the label carries the shortcut hint.

**Verified 2026-11-11**: from `/dashboard`, clicking the topbar button reached `/transaksi` with the Record Transaction dialog open. `tsc`, 73 tests, `lint`, `build` pass.

---

### 3.36 Repeat a Transaction (2026-11-11)

> **Status**: shipped 2026-11-11.

- Expense and income rows get a copy action. It opens the recorder prefilled with the same type, category, amount, and description, dated today, and saves as a new row.
- Debt rows, recurring-income rows, and savings/goal entries do not offer it: those carry links (a debt, a schedule, an account cap) that a blind copy would break.
- The dialog shows "Record again" and a hint that the date moved to today, so it never looks like an edit.

**Verified 2026-11-11**: 22 repeat buttons rendered on the ledger; opening one showed `Record again`, `2026-11-11`, and `1,000,000`. `tsc`, 73 tests, `lint`, `build` pass.

---

### 3.37 Recurring Bills (2026-11-11)

> **Status**: code shipped 2026-11-11. **Migration `0015_recurring_expenses.sql` must be applied before the page works.**

**Goal**: rent, subscriptions, and installments post themselves each month, the way recurring income already does.

- `monthly_incomes.kind` (`income` / `expense`, default `income`) decides the transaction type when a schedule posts. The posting RPC (`materialize_monthly_incomes`) now writes `type = kind`.
- `/pemasukan` became **Pemasukan & Tagihan**: the runway strip and income timeline stay, and a **Tagihan Rutin** section lists expense schedules with their own add dialog copy.
- Expense schedules verify an expense category server-side; income schedules still verify an income category.
- Budgets, analytics, and the dashboard pick up posted bills automatically because they are ordinary expense transactions.
- The nav label is now "Pemasukan & Tagihan" / "Income & Bills"; the route stays `/pemasukan`.

**Verified 2026-11-11**: `tsc`, 73 tests, `lint`, `build` pass. Runtime verification is blocked until `0015` is applied, because the list filters on the new column.

**Decision**: one table, not a second `monthly_expenses`. The posting engine, idempotency key, and RLS already existed; a parallel table would have duplicated all three.

---

### 3.38 Date Fields Follow the App Locale (2026-11-11)

**Problem**: native `input[type=date]` and `input[type=month]` render in the browser's locale. An Indonesian user saw `11/10/2026`, English month names in the calendar, and `November 2026` in month fields, no matter the app language.

**Fix**: two shared fields in `components/ui/`:
- `DateField`: a button that shows `11-Nov-2026` in both locales (the month abbreviation is localized), opening a `Calendar` popover with the matching date-fns locale. One rule instead of a per-locale order, so the same field never reads differently between languages. Optional clearing for fields like a goal deadline.
- `MonthField`: a `Select` of months labelled through `namaBulan`, so the month name and order are the app's, not the browser's.

Replaced all 13 native date/month inputs: transaction date, goal contribution date, debt due date, debt payment date, savings entry date, goal deadline, ledger range filter (two), income start and end months.

**Verified 2026-11-11**: the transaction date showed `11-Nov-2026` in both Indonesian and English, each with its own calendar locale. The profile locale was restored to English afterwards. `tsc`, 73 tests, `lint`, `build` pass.

---

### 3.39 Month-End Paydays (2026-11-11)

**Problem**: Indonesian salaries commonly land on the 30th or 31st, but the schedule field stopped at 28 and the posting math assumed the day always exists. A user paid at month end could not record the real date.

**Fix**: `0016_month_end_payday.sql` allows `day_of_month` 1..31 and clamps the posting date to the month's last day (`31` posts on 30 November, on 28/29 in February). The form accepts 31 and shows a hint when the day exceeds 28.

**Not built**: the payday-cycle period model. The case review showed it only pays off for a fixed mid-month payday (five or more days from the 1st). Month-end, twice-monthly, weekly, seasonal, freelance, THR, and UMKM pay cycles are all better served by calendar months. Revisit if the payday moves mid-month.

**Verified**: `tsc`, 73 tests, `lint`, `build`. Runtime posting for a 31st schedule is not testable today because the 31st is in the future this month.

---

### 3.40 Feature Screenshots on `/fitur` (2026-11-11)

**Problem**: the six feature cards were text only, so the page claimed capabilities without showing the app.

**Fix**: `public/features/*.png` holds one real screenshot per feature, captured at 1280 wide from the signed-in app. Each card renders the shot above the copy at a fixed 160px strip (`object-cover object-left-top`), so the number badge, icon, and title stay aligned across cards regardless of the source crop. The wide preferences card puts the tall settings form on the right at a fixed 180x220 panel.

**Capture notes**: the page header offset (118px) is skipped so the shots start at real content. Recapture after any redesign, clearing `.next/cache/images` first or the optimizer serves the old file.

---

### 3.41 Consistency Pass (2026-11-11)

**Text**
- Debts copy said "hutang/tagihan" (debt/bill) even after receivables shipped. It now says "hutang/piutang" / "debts/receivables" across dictionaries, guide tours, exports, and server actions. References to the actual database category keep "Hutang/Tagihan".
- Dead nav keys (`navHistory`, `navCategories`) removed; `/kategori` links now point at `/pengaturan#kategori` because the route is gone.
- Singular forms added where a count could be one: goals, debts, categories, budgets, income schedules, savings accounts. "1 active items" was visible on `/hutang`.
- `/pemasukan` used a bare "Add" for income schedules while every sibling page named its object. It now reads "Add Income".
- The mobile drawer's `<html>`-level labels and the email placeholder were hardcoded Indonesian. Both come from the dictionary now.
- 15 server errors had no English entry, so English users saw Indonesian toasts. All are mapped, including the day-range message that still said 28.

**Dates**
- Every displayed date now uses `dd-MMM-yyyy` (matching `DateField`): tables, cards, notification timestamps, and "member since". Before this, the app showed three shapes (`6 Nov`, `6 November 2026`, `Nov 1`).

**Design**
- Stat eyebrows unified on `font-mono 10px uppercase tracking-[0.16em]`; the two summary strips and the sort label were sans 11px.
- The transaction empty state was the only one with `rounded-2xl` and corner ticks. It now matches the other page-level empty states.
- Category group headings dropped `font-heading text-base` for the shared `text-sm`.
- `/analisis` y-axis labels were clipped ("DR 12M") by a negative chart margin.
- The dashboard trend legend was hardcoded Indonesian inside `lab-chart.tsx`, so English users saw "Pemasukan/Pengeluaran".

**Locale plumbing**
- `<html lang>` and the public pages read the `locale` cookie while the app reads `profiles.locale`, so a fresh browser with an English profile rendered the landing page in Indonesian. Sign-in now writes the cookie from the profile, and the dashboard provider owns `document.documentElement.lang`.
- Feature screenshots recaptured after the text and date changes.

**Known mismatch (not changed)**: the default expense category is still named `Hutang/Tagihan` in the database. Renaming it needs a migration that also updates the signup trigger and `pay_debt()`, which look the category up by name. Budget and transaction rows are keyed by id, so a rename is safe whenever it is done.

**Verified**: `tsc`, 73 tests, `lint`, `build`; `/dashboard`, `/transaksi`, `/anggaran`, `/goals`, `/hutang`, `/pemasukan`, `/tabungan`, `/analisis`, `/pengaturan` captured at 1280 and reviewed.

---

### 3.42 Debt Category Rename and Lab Route Removal (2026-11-11)

**Category rename**: the default expense category was `Hutang/Tagihan` from before receivables existed. `0017_rename_debt_category.sql` renames the rows to `Hutang/Piutang`, reseeds the signup trigger with the new name, and replaces the duplicated name lookups in `pay_debt()` and `record_debt()` with `ensure_debt_category(user)`. That resolver prefers the new name, accepts the old one, and only inserts when neither exists, so a payment made before the migration cannot spawn a second category afterwards.

Users who already created a custom `Hutang/Piutang` category next to the default keep both rows: merging would have to deduplicate budgets, which are unique per month and category. The resolver prefers the new name in that case.

**Copy**: budget hint, payment dialog, feature card, and guide tours now name `Hutang/Piutang` / `Debts/Receivables`.

**Lab route removed**: `app/lab/dashboard` and `components/lab/dashboard-lab.tsx` are gone, and `/lab` is out of the public proxy paths. The two components the real dashboard used moved to `components/dashboard/`: `cash-flow-chart.tsx` (`LabChart` renamed to `CashFlowChart`) and `progress-ring.tsx`.

**Applied 2026-11-11**: `0017` ran on the linked project. Verified with a create-assert-delete round trip: `record_debt` and `pay_debt` both wrote the single `Hutang/Piutang` category, and no duplicate row was created.

---

### 3.43 Mobile Install Polish (2026-11-11)

**Problem**: the Apple touch icon had a transparent background, so iOS filled the corners behind its rounded mask with black. Older iOS also ignored the manifest's `display: standalone`, and the installed app launched on the landing page before redirecting.

**Fix**: `app/apple-icon.png` is now an opaque 180×180 icon flattened onto the app background; the root layout emits `appleWebApp` (`capable`, `title`, `status-bar-style: default`) plus the legacy `apple-mobile-web-app-capable` meta; `manifest.start_url` is `/dashboard`.

**Not added**: a custom install button. Android and desktop still use the browser's native prompt, iOS uses Share → Add to Home Screen.

**Android pass 2026-11-11**: Chrome offers "Install app" (not just a shortcut); the home-screen icon and name are correct; the launch lands on `/dashboard` and on `/login` while signed out; the session survives a force-stop; topbar, gesture bar, hamburger drawer, and rotation are clear; back follows history as expected; deep links stay in Chrome on purpose (Android App Links for a WebPWA need a per-install WebAPK fingerprint in `assetlinks.json`, so the icon is the entry point). The offline copy now follows the app language, confirmed on device.

**Resolved 2026-11-11**: the splash is white with the icon, as the manifest asks. The black screen seen on first launch is the login page under system dark mode, because a fresh install has no theme cookie yet. Nothing to change.

**Open**: iOS pass only.

---

### 3.44 Offline and 404 Copy (2026-11-11)

**Problem**: the Android pass showed the offline page in Indonesian while the app was set to English. `public/offline.html` is a static document cached by the service worker, so it could not be rendered per request. The 404 page had the same gap from the other side: `app/not-found.tsx` did not exist, so every user got Next's English default.

**Fix**: the offline page carries both languages and picks one from the `locale` cookie, falling back to `navigator.language`. `offline.html` is now excluded from the proxy matcher because the nonce CSP with `strict-dynamic` blocks inline scripts, and the page holds no data. `sw.js` moved to `v3` so installed clients re-fetch the page. A localized `app/not-found.tsx` replaces the English default.

**Verified**: `locale=en` renders "You are offline" and "Page not found"; `locale=id` renders the Indonesian versions; `apple-icon`/manifest checks still pass; `tsc`, 73 tests, `lint`, `build`.

---

### 3.45 Feature Labs and Release Discipline (2026-11-12)

> **Status**: code shipped 2026-11-12. **Migration `0018_feature_labs.sql` must be applied before the Labs card works.**

**Goal**: ship developer-led ideas to real users without changing the app for everyone. This replaces a staging split, which costs a second database and does not test the production build with production data.

- Registry in `lib/features.ts`: `FEATURES` maps each key to `stage` (`labs`, `released`, `retired`). Adding an experiment is a one-line entry, no migration.
- Opt-ins live in `profiles.features` (jsonb, only enabled keys stored). `isFeatureEnabled()` is the single gate. Server actions re-check it, so a client flag never authorizes a write.
- `feature_events` records `enabled`, `disabled`, `used`, `helpful`, and `not_helpful` per user under RLS. Promotion needs usage from more than one user plus feedback. A lab that nobody keeps on is retired within two months.
- Surface: `Labs` card at `/pengaturan#labs`, plus a profile-menu entry. One switch per row and a `Berguna?` vote after the feature is enabled.
- No rate limit on events. Rows are user-scoped, and `used` is written on every palette open. Promotion counts distinct users and distinct days, so one keen user cannot inflate adoption.

**Release discipline** (also in the `project-context` skill):

- Local first. `origin/main` auto-deploys, so a push is a release. No commit or push without an explicit release request.
- The local password login (`/login/email`) is on in development and off in production. Use it for fast checks, then re-check auth, session, cookie, and redirect changes through the Google path.
- Release gate: all test cases pass in both locales, `tsc` / `test` / `lint` / `build` pass, migration applied, Google path checked, Labs evidence recorded here.

**Manual QA**: `docs/test-case/labs.md` (gitignored, kept local).

**Verified 2026-11-12**: `tsc`, 83 tests, `lint`, `build`. Runtime toggling is blocked until `0018` is applied.

---

### 3.46 Command Palette, First Lab (2026-11-12)

> **Status**: code shipped 2026-11-12, stage `labs`. Enable in `/pengaturan#labs`.

- `components/layout/command-palette.tsx`: Base UI dialog, no new dependency. `Ctrl/Cmd+K` or the topbar search icon.
- Groups: every `NAV_ITEMS` page plus Settings, and `Catat transaksi`. The action reuses the quick-add behavior, so it opens the dialog in place on `/transaksi` and navigates with `?add=1` elsewhere.
- Keyboard: arrows, Enter, Escape. The shortcut does not stack over another open dialog. Plain `k` in a field is untouched.
- `used` is recorded once per tab session through `sessionStorage`, with a module flag as a fallback when storage is blocked.
- Copy lives under `palette.*` and `labs.*` in both dictionaries.

**Fix 2026-11-12**: `used` was recorded in `onOpenChange`, which Base UI only emits when the dialog itself requests a change. A controlled `setOpen(true)` never reaches it. The recorder now runs in `openPalette()`, shared by the shortcut and the trigger, and writes one row per open. The floating brand rule is gone: the header carries a brand search mark and a keyboard footer, and `DialogContent` gained `overflow-hidden` so the shared accent clips on every dialog.

**Manual QA**: `docs/test-case/command-palette.md`.

**Verified 2026-11-12**: migration applied. `Ctrl K` in headless Chrome opened the palette and wrote one `used` row. Flag off hides the trigger and the vote row. Flag on keeps the Labs card. `tsc`, 83 tests, `lint`, `build`.

---

### 3.47 Budgets Page Redesign (2026-11-12)

> **Status**: local, pending review. Not pushed.

**Why**: `/anggaran` stacked five bands before the data: an unstyled income strip, a full mode card, four metric cards, a section heading, and a 3-column card wall. The most useful number, remaining budget, was the smallest element on the page.

**Direction**: one overview surface plus a ledger list. No tokens, primitives, queries, or actions changed.

- `BudgetOverview` merges the income strip, mode control, four metric cards, and the health counts into one card. Remaining budget is the headline, with one progress bar, three inline stats, and the income/debt notes on a hairline footer that shares the card background.
- `BudgetList` is a single surface with rows instead of a card wall. Each row: category with its enforcement chip and progress bar underneath, spent/limit, status, edit/delete. Status is a colored dot and label, not a pill per row. Rows are separated by a hairline, and the header uses `py-3`.
- Mode is a block in the overview header: shield icon, current mode, the consequence text, and the segmented control. It is not a separate band.
- When no category is over, near a limit, or uncalculated, the overview shows "All categories within limit" with a check. Otherwise it shows the counts.
- Empty month: the overview shows income and mode, and the dashed card keeps the CTA. The "no budget" message renders once.
- Deleted `budget-card.tsx` and `budget-stats.tsx`. Tour anchors (`anggaran-header`, `anggaran-mode`, `anggaran-stats`, `anggaran-add`, `anggaran-list`) are unchanged.
- Added four dictionary keys: `budgetOf`, `budgetAllocationLabel`, `budgetColCategory`, `budgetColProgress`.

**Verified 2026-11-12**: screenshots at 1280 and 390 in light and dark, empty month included. `tsc`, 83 tests, `lint`, `build`.

**Not changed**: budget math, guards, server actions, RLS, month handling.

**Manual QA**: `docs/test-case/anggaran.md`.

---

### 3.48 Dashboard Widget Shelf, Second Lab (2026-11-12)

> **Status**: code shipped 2026-11-12, stage `labs`. Migration `0019` verified applied 2026-11-13; the save path works.

**Why**: the dashboard stacks nine widgets. A user who does not use Goals or Accounts still scrolls past them every day. This is also the home for future widgets: they can land on the shelf instead of forcing themselves onto the page.

- `lib/dashboard-widgets.ts`: seven hideable widgets and a pure `hiddenDashboardWidgets()` helper. Labels reuse the card titles, so the dialog cannot drift.
- `profiles.dashboard_layout` jsonb: `{ hidden: string[] }`. Order stays fixed by the composition. The object leaves room for `order` later without another migration.
- `updateDashboardWidgets` validates keys with Zod, re-checks the lab server-side, and revalidates `/dashboard`.
- Dashboard: with the lab on, a `Customize widgets` button opens a dialog with one switch per widget. Hidden widgets render nothing, and a column with nothing left collapses so the grid never leaves an empty rail.
- Lab off: the dashboard is exactly as before, and stored hidden keys are ignored.
- **Not built**: free ordering. It fights the two-column composition and would leave holes; revisit only if users ask.

**Verified 2026-11-12**: dialog opens with all seven widgets; SSR contains the Customize button only when the lab is on; `tsc`, 89 tests, `lint`, `build`.

**Save path verified 2026-11-13** after `0019`: toggling Goals off persisted `{"hidden":["goals"]}`, survived a hard reload, and toggled back on. A non-object layout is rejected by the check constraint (`23514`).

**Fix 2026-11-12**: the dialog initialized from raw storage, so an unknown key such as `closed_beta` was sent back on every save and Zod rejected it. Turning a widget back on then failed silently from the user's view. The client now starts from `savedHiddenWidgets()`, which drops unknown and duplicate keys. Verified against the real stored layout: toggling Goals back on saved `{"hidden":[]}` with no error.

**Manual QA**: `docs/test-case/widget-shelf.md`.

---

### 3.49 Cash-Flow Forecast, Third Lab (2026-11-13)

> **Status**: code shipped 2026-11-13, stage `labs`. Enable in `/pengaturan#labs`. No migration.

**Why**: the dashboard covers this month and “Sisa aman,” but not what is already scheduled before the next payday. Recurring schedules and unpaid payables already hold that data.

- `lib/cash-forecast.ts`: pure `buildCashForecast()` for the next 30 days. Income and bill occurrences clamp to month end, skip past dates, and skip a current-month schedule already posted. Only unpaid `payable` debts count, using `debtRemaining()`.
- `components/dashboard/cash-forecast-card.tsx`: net planned cash flow, planned in, planned out, every dated item in the window, and an empty state linking to `/pemasukan`.
- Dashboard computes the forecast only when `isFeatureEnabled(profile, "cash_forecast")`; the card also checks `useFeature("cash_forecast")`. No new query.
- **Non-goals**: projected ending balance, receivables as income, variable-spend averages, a 60-day window, notifications, schema changes.
- Copy in `id` and `en`; user-entered schedule names and counterparties stay untranslated.

**Verified 2026-11-13**: 107 tests, `tsc`, `lint`, `build`. With the lab off, `/dashboard` has no card. With it on, the card renders and shows the test account’s active income schedules and two overdue payables. Features restored afterwards.

**Fix 2026-11-13**: the item list was capped at four, so the `11,950,000` planned-in total only showed the `9,500,000` Gaji row. The card now lists every item in the window and shows the `from`–`to` dates, so `9,500,000 + 450,000 + 2,000,000` reconciles with the total.

**Fix 2026-11-14**: the card was a full-width band above the two-column grid, and at `lg` it split into two columns of unequal height, so at 1920 px it was 1616 px wide with a tall void under the summary. It is now the first card in the right rail (627 px at 1920, 376 px at 1280), so the rows sit at card width and the band is gone. The body is one column at every width: planned net, then planned in/out beside it where the rail is wide enough, the note under it, and Next up below. Next up caps at `max-h-60` and scrolls, so a busy month no longer pushes the dashboard down. The card is still gated only by the `cash_forecast` lab, not by the widget shelf.

The rail grid also gained `grid-cols-1`: the single implicit column had been growing to the min-content of Recent Transactions (411 px), so every card on a 390 px screen rendered 21 px wider than the viewport and was clipped. Recent Transactions now truncates its meta line and pins its amount, which keeps the row shrinkable.

**Manual QA**: `docs/test-case/cash-forecast.md`.

### 3.50 Savings-Funded Expense, Fourth Lab (2026-11-17)

> **Status**: code shipped 2026-11-17, stage `labs`. Migration `0020_savings_funded_expense.sql` must be applied before the option works. Enable in `/pengaturan#labs`.

- A new expense can pick a money source: this month's cash flow or a savings account. The switch appears only when creating an expense, never when editing.
- The RPC `record_savings_funded_expense()` inserts the expense and a linked withdrawal in one transaction. `transactions.linked_transaction_id` links the pair, is unique per parent, and cascades on delete.
- Budget rules still apply to the expense. The withdrawal is capped by the account balance. Archived accounts are not offered and are rejected on the server.
- Editing a funded expense moves amount, date and description onto the withdrawal, with the current withdrawal credited back first. Changing its type is rejected. Editing or deleting the withdrawal directly is rejected, because the expense owns the pair.
- Spending from savings does not change the month's net cash flow: the expense and the withdrawal cancel out, and the account balance drops.
- Copy in `id` and `en`. User-entered account names stay untranslated.
- **Non-goals**: funding debt payments, goal contributions, income, or recurring schedules. Changing the source of an existing expense. Hiding linked rows from the ledger.

**Verified 2026-11-17**: `tsc`, 109 tests, `lint`, `build`. **2026-11-18:** `0020` is applied. A 100,000,000 expense attempt from the form wrote no row.

**Manual QA**: `docs/test-case/savings-funded-expense.md`.

### 3.51 Budget Preview and Menu Order (2026-11-18)

> **Status**: code shipped 2026-11-18, stage `labs` (`budget_preview`). No migration.

- The transaction form shows the selected category's budget for the transaction date's month: remaining, spent of limit, a usage bar, and the projected remainder after the typed amount.
- Works on create and edit. On edit, the current row is excluded from spent.
- The bar turns amber at 80% and red over the limit. Strict budgets add a line when the transaction would be rejected.
- Percent budgets use the month income base. With no base, the card stays hidden.
- Data comes from `getBudgetPreviews`, one call per dialog open or month change. It reuses `budgetStatuses`, so the numbers match `/anggaran`. No cost on the normal `/transaksi` render.
- Menu order is now Dashboard, Transaksi, Anggaran, Tabungan, Hutang, Pemasukan, Analisis, Goals across the sidebar, mobile drawer and command palette. Recording and the budget check come first, while setup-once pages move down.
- **Non-goals**: budget preview for other entry types, editing budgets from the form, telemetry-driven or per-user menu order.

**Verified 2026-11-18**: `tsc`, 117 tests, `lint`, `build`.

**Manual QA**: `docs/test-case/budget-preview.md`.

---

### 3.52 Auto Savings Rules (2026-11-25)

**Status**: code complete, awaiting application of migration `0021` and a
release request.

- Standing percentage rules in `/anggaran`, one per savings account.
- Automatic settlement from received income via `0021_auto_savings.sql`.
- Expense budgets and savings rules share one 100% allocation. The savings
  dialog shows the remaining percentage after expense budgets and active
  savings rules, and the server enforces the same combined cap.
- Lab key `auto_savings`, off by default.
- Parked: named budget templates or loadouts. Revisit after real use. If
  built, start with expense-only templates and keep savings rules standing.
- Manual QA: `docs/test-case/auto-savings.md`.

---

### 3.53 Pemasukan Flow Fixes (2026-12-02)

**Status**: code complete 2026-12-03. Migrations `0028` and `0029` are written
and mirrored to `docs/sql/2026-12-02-pemasukan-flow-fixes.sql`. Apply them to
preview and production before release.

- **Month guard.** `materialize_monthly_incomes` skips a schedule that already
  has a transaction inside the target month. Editing `day_of_month` after a
  posting no longer creates a second row. The unique index stays as the
  concurrency backstop.
- **Clock alignment.** The page and the posting RPC now share one app date.
  `0029` adds `p_today`, clamped to one day either side of the database date,
  so the 00:00-07:00 WIB window no longer confirms a schedule that posts
  nothing.
- **One post action.** The post button moved to the page header and appears
  with income schedules, bills, or both. It posts due schedules for both kinds.
- **Manual schedules.** A due schedule with `auto_post = false` is listed in a
  confirmation before the bulk action records it. The list is grouped into
  income and bills, and each row shows its amount. The auto-post copy now says
  the schedule is posted manually.
- **Runway.** The strip measures posted schedule amount over planned schedule
  amount, caps at 100%, and shows total recorded income separately when one-off
  income exists. With no plan it shows the recorded total only.
- **Budget base.** Percentage budgets size against the scheduled income total
  for the month (active schedules that cover it), not recorded income. A one-off
  bonus cannot inflate the plan. Without an applicable schedule the base falls
  back to recorded income.
- **Status and next.** Both use the clamped due day and ignore ended, future,
  paused, and posted schedules.
- **Bills.** The delete dialog, row tooltips, and post toast use bill wording.
- **Verification.** `npx tsc --noEmit`, `npm test`, `npm run lint`, and
  `npm run build` pass. Manual QA: `docs/test-case/pemasukan.md`.
- **Non-goal.** Deleting a posted schedule and re-adding it in the same month
  posts again because the old transaction is unlinked. Correct the schedule or
  the transaction instead.

---

### 3.54 Full audit fixes (2026-12-04)

**Status**: code complete 2026-12-04. 291 tests, `tsc`, lint, and build pass.
Migrations `0030`-`0033` are applied to preview. Production is pending. Nothing
committed before this entry.

**Fixed**

- **Income.** Month-level posting guard, one app date for page and RPC, grouped
  post confirmation with amounts, confirmation lists every due schedule the RPC
  posts, posting failures are visible, render-time posts invalidate the client
  cache, and the budget base follows the scheduled plan.
- **Budgets.** Current and future months size from the plan, past months from
  recorded income, and savings settle is clamped to `min(received, plan)`.
- **Data.** Debt and goal status reconcile on edit, a funded goal cannot accept
  more deposits, analytics counts income only and matches the budget base,
  deleting a category reassigns recurring schedules, the dashboard counts only
  payables, and exports follow the ledger filters.
- **Auth.** OAuth failures show a message, consent gates email login too, the
  throttle checks before the password call and counts failures only, and the
  safe-redirect guard rejects dot-segment bypasses.
- **Savings.** Account notes persist on create, delete order cannot report a
  false failure, and retries revalidate before returning.
- **Security.** Posting is limited to the previous, current, or next month.
  Deferred with reasons: anon-callable login limiter, direct settle call
  bypassing cash flow, consent record, and category delete atomicity.

**Migrations to apply, in order**

1. `0030_savings_settle_plan_base.sql`
2. `0031_savings_account_notes.sql`
3. `0032_login_attempt_peek.sql` (required before deploying login; it fails
   closed without it)
4. `0033_posting_month_window.sql`

Apply `0030`-`0033` to production before releasing. `0028`-`0033` are already
applied to preview.

**Tomorrow**

- Apply the four migrations and test signed-in flows: login after 10 failures,
  savings settle, savings account create, recurring post, goal overfunding,
  debt edit/reopen, category delete, filtered export, dashboard safe-to-spend.
- P2 leftovers: goals contribution dialog still redirects archived accounts,
  dashboard `hasGoal` counts archived goals, `categoryId` is not UUID-validated,
  `preferencesSchema` is unused, analytics pluralization and future-dated
  transactions, public pages have no locale switch, and a few copy/a11y items.
- UI design discussion before any redesign: budget header wording, how much of
  the `/pemasukan` strip stays, one shared delete dialog, and the owner's own
  list.
- Refactor last: Phase 0 component tests, Phase 1 consolidation, Phase 2 module
  split, Phase 3 UI decomposition. Plan: `docs/superpowers/plans/2026-12-04-refactor-plan.md`.
- Audit records: `docs/superpowers/reviews/2026-12-04-full-audit.md`,
  `docs/superpowers/reviews/2026-12-04-security-reaudit.md`.

---

## Security hardening (2026-11-26)

Audit: [`docs/superpowers/specs/2026-11-26-security-audit.md`](docs/superpowers/specs/2026-11-26-security-audit.md). Plan: [`docs/superpowers/plans/2026-11-26-security-hardening.md`](docs/superpowers/plans/2026-11-26-security-hardening.md).

- [x] **SEC-01 — Login rate limit (fixed).** `0023_login_rate_limit.sql` adds `public.consume_login_attempt(text)`, an IP-hashed fixed window of 10 attempts per 15 minutes. `signInWithPasswordAction` returns the generic `rate_limited` message on the 11th. It fails open with a server log when the RPC or a trusted client IP is missing.
- [x] **SEC-02 — Direct PostgREST writes (partially fixed).** `0026_profile_column_grants.sql` revokes table-wide `UPDATE` on `public.profiles` from `authenticated` and grants only the ten columns the server actions write. Unlisted columns (`email`, `created_at`, future columns) can no longer be patched directly. `features`, `budget_mode`, and `dashboard_layout` stay owner-writable because the actions themselves write them; that residual surface is accepted (self-data only).
- [x] **SEC-03 — Goal account ownership (fixed).** `createGoal`/`updateGoal` resolve the savings account with `user_id = auth.uid()` and `is_archived = false` before writing.
- [x] **SEC-04 — Raw DB errors (fixed).** Actions log the PostgREST detail server-side and return generic, bilingual messages through `lib/actions/action-error.ts`.
- [x] **SEC-05 — Callback host poisoning (fixed).** `app/auth/callback/route.ts` builds redirects from `NEXT_PUBLIC_SITE_URL` via `lib/auth/site-url.ts`.
- [x] **SEC-06 — Rate-limit RPC parameters (fixed).** `0025_rate_limit_hardening.sql` restricts `consume_rate_limit` to the four app actions and clamps the limit to 1–1000 and the window to at least 60 seconds. Residual: a signed-in user can still add rows through the four allowed actions, but the two-day delete bounds that growth.
- [x] **SEC-07 — Debt category resolver (fixed).** `0024_debt_category_uid.sql` replaces `ensure_debt_category(p_user_id uuid)` with a no-argument version that derives `auth.uid()`, recreates `record_debt`/`pay_debt`, and drops the uuid overload.
- [x] **SEC-08 — HSTS (fixed).** `next.config.ts` sends `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
- [x] **SEC-09 — Rate-limit retention (fixed).** Both `consume_rate_limit` and `consume_login_attempt` delete stale windows on every call, so cleanup no longer depends on `pg_cron`. The scheduled job remains a backstop when the extension is enabled.
- [x] **SEC-10 — Prune challenge cookie (deferred).** The unsigned cookie only guards the caller's own data; sign it or store the challenge server-side if account deletion is re-enabled.
- [x] **SEC-11 — Dev advisories (fixed).** `npm audit` and `npm audit --omit=dev` report 0 vulnerabilities; `npm run audit:prod` runs the production-only check.
- [x] **SEC-12 — CSP trade-offs (accepted).** `style-src 'unsafe-inline'` is required by chart styles, `img-src https:` by OAuth avatars, and `/offline.html` holds no user data.
- [x] **SEC-13 — XLSX formula guard (no change).** `write-excel-file` writes string cells as shared strings; only the explicit `Formula` type emits `<f>`. Re-check on a major bump.
- [x] **SEC-14 — Unbounded self-service writes (accepted).** Per-user data growth only. The 2026-11-26 coverage pass now puts every app write and amplifying read behind a bucket.
- [x] **Rate-limit coverage (2026-11-26).** `0027_rate_limit_coverage.sql` adds `consume_rate_limit_v2` with twelve buckets: `finance-write` 120/min, `finance-read` 120/min, `profile-write` 60/min, `notification-write` 120/min, `feature-event` 60/hour, `feature-vote` 60/hour, `income-post` 10/hour, `savings-settle` 30/hour, plus the existing export, avatar, and prune limits. Palette beacons and Labs votes use separate buckets so a busy command palette cannot starve a vote. Every server-action write and amplifying read is gated; the render-time `ensureMonthlyIncomePosted` path stays outside because it is idempotent per month. The legacy export/avatar/prune limits stay on v1 and never go dark; the new buckets use v2 and fail open until `0027` is applied.

Operational rules for new code:

- A new action that calls `consumeRateLimit` must be added to `RATE_LIMIT_ACTIONS` in `lib/rate-limit-actions.ts` and to a new migration that redefines `consume_rate_limit_v2` with the action in the allow-list. Do not edit an applied migration. The sync test compares both lists.
- A new `profiles` column that a server action writes needs a new migration that grants UPDATE on that column, or the write fails with `42501` (shown to the user as a generic error).

Live checks in [`docs/api/smoke.http`](docs/api/smoke.http) (two-user RLS, STEP 7–9) plus the login, export, header, and callback smokes are still pending user verification.

---

## 4. Coding Conventions & Guardrails

When working on any task in this repo, agents MUST follow these rules:

1. **Next.js 16 App Router**:
   - Pages and layouts are Server Components by default. Add `"use client"` only for components needing client state or event handlers.
   - Page `searchParams` and `params` props are Promises in Next.js 16 (`const params = await searchParams;`).
   - Server Actions require `"use server"` at file top or action header. Always call `revalidatePath(...)` after mutations.
2. **Base UI Primitives (`@base-ui/react`)**:
   - The UI components in `components/ui/` use Base UI, **not** Radix UI.
   - Base UI Button does **not** support the `asChild` prop. When rendering links styled as buttons, use `buttonVariants(...)` with Next.js `<Link>`.
   - Modals use Base UI `Dialog` or `AlertDialog` structures. Do not call synchronous `setState` in `useEffect` when initializing forms; use key-based resetting (`<FormContent key={id} ... />`).
3. **TypeScript & Supabase Client**:
   - `createClient()` from `@/lib/supabase/server` creates an untyped server client configured with cookies. Use explicit TypeScript casting when querying custom projections (e.g. `(data as TransactionWithCategory[]) ?? []`).
   - Scope every mutation with `.eq("user_id", user.id)` in addition to RLS.
4. **UI Copy & Localization**:
   - All user-facing copy comes from `lib/i18n/dictionaries.ts`; add both `id` and `en` keys.
   - Server pages use `getServerI18n()`; client components use `useI18n()`.
   - Format currencies with `<Money>` or `useCurrency()`; never hardcode `Rp`/`rupiah()` in new UI.
   - Format dates with the locale-aware helpers (`tanggal(iso, locale)`, `tanggalPendek(iso, locale)`).
   - Show server-action errors with `toastError()`; never translate user-entered names.
5. **Data & Query Safety**:
   - Validate every server action input with the matching Zod schema.
   - Verify related IDs (categories, goals) belong to the authenticated user before writing.
   - Paginate list/export queries; Supabase returns at most 1,000 rows by default.

---

## 5. Verification Commands

Before completing any task, execute these verification commands:
```bash
# 1. TypeScript types
npx tsc --noEmit

# 2. Unit tests
npm test

# 3. Check for ESLint errors & React hooks violations
npm run lint

# 4. Check full Next.js production build
npm run build
```
Both commands must exit with code `0`.

**Last verified**: 2026-11-02 — full REST/RLS smoke test passed 29/29 against the linked Supabase project (own reads, cross-user reads/writes, anonymous access, `contribute_to_goal`). Earlier, 2026-10-31: `npm run lint` and `npm run build` both exited `0` after the Final QA fixes (export API auth, `/transaksi` filtered totals + month validation + page clamping, category usage N+1 removal, revalidation gaps, and missing error boundaries). Production deployment at `https://new-money-management-app-vercel.vercel.app` returns `200` for public routes, `307` redirects for protected routes, and JSON `401` for export APIs when signed out; the earlier `500` is resolved. **2026-11-01:** logged-in OAuth and RLS read + write isolation verified; authenticated CRUD/exports remain. **2026-11-06:** Next.js upgraded to `16.4.5` (with `sharp` `0.35.5` and `zod` `4.6.7`); `npm run lint` and `npm run build` pass, `npm audit` has no high/critical findings (13 dev-only low/moderate), the OAuth callback open redirect is fixed, and the nonce-based CSP plus static security headers landed (verified with headless Edge; no CSP violations). Auth cookies are now `HttpOnly`/`Secure`, avatar uploads validate magic bytes, remote avatars are HTTPS-only, and the CSV formula guard ignores leading whitespace. Exports are capped at 10,000 rows and rate-limited per user (20/hour; avatar uploads 10/hour) via `0010_rate_limits.sql`. Verified after applying `0010`: rate limiting 7/7 (20 exports → `429`, per-user isolation, table hidden by RLS), RPC IDOR 7/7, and a clean `npm ci` + `npm run build`. **2026-11-07:** `hariIni()`/`bulanIni()` now use `Asia/Jakarta` (configurable) instead of the server clock; authenticated route + CSV/XLSX smoke passed 13/13; responsive pass at 375/768/1280 px confirmed by the owner.

Additional checks for database work:
- Apply the migration to a fresh Supabase project and confirm no SQL errors.
- Verify RLS with two separate authenticated users.
- Confirm `monthly_summary` returns only the current user's rows.
