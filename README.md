# Ainzz's Planner

A modern personal finance, budgeting, and reporting web application built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

## Features

- 🔐 **Supabase Authentication**: Seamless Google OAuth login and server-side session management.
- 🎯 **Budget Management**: Set monthly spending limits per expense category, keep total allocations within monthly income (including planned income that has not posted yet), track usage with progress bars, and get clear "Aman", "Mendekati Batas", or "Melebihi Batas" statuses. Debt payments count toward the Hutang/Piutang budget. New budgets require an income base; existing budgets can still be reduced while income is unknown.
- 💸 **Hutang/Piutang Tracking**: Record who you owe or who owes you, how much, and when it is due; payments are tagged to the default "Hutang/Piutang" category, and the closest unpaid obligation stays visible on the dashboard.
- 🐷 **Savings & Targets**: Track bank/deposito/investment balances separately from financial targets, record contributions that also appear as savings transactions, and keep every deposit—from `/tabungan`, `/transaksi`, or a Target—within the month's net cash flow.
- 🧾 **Transaction History, Reports & Export**: Browse the full ledger with inclusive date-range filters, review 1/3/6/12-month reports with debt payments shown as a separate cash-flow line, sort by date or amount, and export the filtered data to CSV or a styled XLSX workbook with summary sheets and native charts. Recurring income is auto-posted before transaction-reading pages load; schedule changes live in `/pemasukan`, while current-month amount corrections can be made in `/transaksi`.
- 🏷️ **Category Management**: Grouped expense, income, and savings categories with custom colors, transaction usage counts, protected defaults, and safe deletion that reassigns transactions to a fallback category.
- 📊 **Financial Dashboard**:
  - Net balance, income, expense, and savings metrics.
  - Month-over-month (MoM) spending comparison.
  - Interactive 6-month cashflow trend chart powered by Recharts.
  - Monthly expense breakdown by category with visual progress bars.
  - Recent transactions list.
  - Quick widgets for budget limits, savings goal targets, and the closest unpaid debt.
  - Report entry point for the analytics/reporting view.
- 👤 **Profile & Settings**: Header profile menu with a logout confirmation, language switcher, display-name editing, private avatar upload, theme/locale preferences, JSON data download, and in-app debt reminder settings on `/pengaturan`. Account deletion is temporarily on hold.
- 🔔 **In-App Reminders**: A notification bell shows a daily debt/bill digest when an unpaid debt enters its reminder window (default 3 days before, including overdue), with unread badges, mark-as-read, and a configurable lead time. Reminders are generated when you open the app; no background push is sent.
- 🧹 **Data Prune**: From `/pengaturan`, permanently delete all financial data (transactions, budgets, savings accounts, targets, income schedules, debts, payments, and custom categories) with a two-step confirmation and a typed code. Profile, avatar, and preferences are kept.
- 🛡️ **Robust Security**: Full Row-Level Security (RLS) policies on Supabase tables to ensure users only access their own data.
- 📱 **Responsive Design**: Modern dashboard layout with desktop sidebar and mobile drawer navigation.
- 🌍 **Multi-Currency Display**: Choose IDR, MYR, USD, EUR, JPY, or CNY in Settings; amounts are converted for display and input using server-resolved exchange rates while the database keeps IDR as the base currency.
- 🌐 **Bilingual**: Indonesian and English UI copy with localized dates and number formats.

## Routes

| Route | Description |
| --- | --- |
| `/` | Public landing page (redirects signed-in users to `/dashboard`) |
| `/fitur` | Public feature overview |
| `/login` | Google OAuth sign-in with terms acknowledgement |
| `/login/email` | Email + password sign-in for local testing |
| `/auth/callback` | Supabase OAuth callback |
| `/dashboard` | Overview metrics, trend chart, income/savings/goal widgets |
| `/transaksi` | Ledger in month or date-range mode: filters, type and category, sort, pagination, and CSV/XLSX export |
| `/pemasukan` | Monthly income schedules with idempotent auto-posting |
| `/anggaran` | Monthly budgets (nominal or % of income) with flexible/strict modes |
| `/hutang` | Hutang and piutang with progressive payments and due-date tracking |
| `/tabungan` | Savings accounts (bank, deposito, investment, cash) with deposits/withdrawals |
| `/goals` | Financial goals; funding creates a savings deposit |
| `/analisis` | Reports: 1/3/6/12-month analytics, category distribution, budget adherence |
| `/pengaturan` | Profile, avatar, language, theme, currency, notifications, categories, data export, and prune |
| `/api/export`, `/api/export/xlsx` | Authenticated CSV/XLSX downloads (`401` when signed out) |
| `/api/export/data` | Authenticated JSON download of all user data (`401` when signed out) |

All dashboard routes are protected by `proxy.ts` and redirect to `/login` when signed out.

## API & RLS Testing

The app has no custom JSON API; it uses Supabase PostgREST directly. For manual API calls and the two-user RLS smoke test:

- Reference: [`docs/api/README.md`](docs/api/README.md)
- Runnable requests (VS Code REST Client): [`docs/api/smoke.http`](docs/api/smoke.http)
- Credentials template: `docs/api/.env.example` — copy it to `docs/api/.env` (gitignored)

Never use the `service_role` key for these tests; it bypasses RLS.

## Tech Stack

- **Framework**: Next.js 16 (App Router & Turbopack)
- **Language**: TypeScript
- **Database & Auth**: Supabase (PostgreSQL, Row Level Security, Auth)
- **UI & Styling**: Tailwind CSS, Base UI, Lucide Icons, Sonner
- **Charts**: Recharts
- **Date Handling**: date-fns

## Getting Started

### 1. Prerequisites

- Node.js 18+ installed
- A [Supabase](https://supabase.com) project

### 2. Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/a1nzzz211/new-money-management-app-vercel.git
cd new-money-management-app-vercel
npm install
```

### 3. Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Supabase project credentials in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# Optional, defaults to Asia/Jakarta:
# NEXT_PUBLIC_APP_TIMEZONE=Asia/Jakarta
```

### 4. Database Setup

Apply the SQL migration file to your Supabase project:

1. Go to the Supabase Dashboard $\rightarrow$ **SQL Editor**.
2. Open `supabase/migrations/0001_init.sql` and execute the script.
3. If your project already had the initial schema applied, run `supabase/migrations/0002_hardening.sql` as well (safe to re-run).
4. Run `supabase/migrations/0003_profile_preferences.sql` to add profile preferences and the private `avatars` storage bucket (safe to re-run).
5. Run `supabase/migrations/0004_debts.sql` to add debt tracking and its RLS policies (safe to re-run).
6. Run migrations `0005_product_feedback.sql` through `0017_rename_debt_category.sql` in order (all safe to re-run).
7. Configure Google OAuth under **Authentication** $\rightarrow$ **Providers**.

### 5. Running Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Local email/password sign-in:** `/login/email` signs in with an email and password instead of Google, which is handy when OAuth redirects are not configured locally. It is enabled in development and disabled in production unless `NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN=true`. The account must already exist in Supabase Auth with a password set. The form returns the same error for a wrong password and an unknown email on purpose.

If you access the dev server through a VS Code/Codespaces tunnel, set `NEXT_PUBLIC_SITE_URL` to the tunnel HTTPS URL and add `<tunnel-url>/auth/callback` to the Supabase redirect allowlist. Do not use the tunnel URL for production.

## Deployment (Vercel)

Production deployment: **https://new-money-management-app-vercel.vercel.app**  
Active Git repository: `a1nzzz211/new-money-management-app-vercel` (connected to the Vercel project, so pushes to `main` auto-deploy). The original `a1nzzz211/new-money-management-app` repository is superseded.

Preview deployments use a separate Supabase project and password sign-in, so they can never touch production data. The full setup and verification checklist lives in [docs/preview-environment.md](docs/preview-environment.md).

Before deploying, complete this checklist:

1. **Environment variables** (Vercel → Project Settings → Environment Variables, for **Production** and **Preview**):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
   ```
   - `NEXT_PUBLIC_SITE_URL` must be the deployed origin with no trailing slash.
   - `NEXT_PUBLIC_APP_TIMEZONE` is optional and defaults to `Asia/Jakarta` for month/day boundaries.
   - Redeploy after changing any `NEXT_PUBLIC_*` value; they are inlined at build time.
2. **Supabase Auth** (Authentication → URL Configuration):
   - Set **Site URL** to `https://your-app.vercel.app`.
   - Add `https://your-app.vercel.app/auth/callback` to **Redirect URLs**.
   - For preview deployments, also add a preview pattern such as `https://*-<team-slug>.vercel.app/**`, or set `NEXT_PUBLIC_SITE_URL` per preview environment.
   - **Session lifetime (Free tier):** Supabase session time-box, inactivity timeout, and single-session enforcement are Pro-only. On Free, sessions last until sign-out; access tokens still expire in 1 hour and refresh tokens rotate through `proxy.ts`. For a hard 7-day cap, upgrade to Pro or add an app-level session cap.
3. **Google OAuth**: keep the Supabase callback `https://<project-ref>.supabase.co/auth/v1/callback` in Google Cloud Console → Credentials → Authorized redirect URIs. The Vercel domain is configured only in Supabase, not in Google Cloud.
4. **Database migrations**: apply every file in `supabase/migrations/` in numeric order (`0001` through `0020`). They are idempotent. The notes below cover the migrations that need extra context.
   - Fresh project: run `supabase/migrations/0001_init.sql`.
   - Existing project: run `supabase/migrations/0002_hardening.sql` (safe to re-run). Applied to the production project on 2026-10-31.
   - Profile settings: run `supabase/migrations/0003_profile_preferences.sql` (safe to re-run) before using `/pengaturan`; it adds `profiles.locale`/`theme`, the currency check, and the `avatars` bucket with per-user storage RLS.
   - Debt tracking: run `supabase/migrations/0004_debts.sql` (safe to re-run) before using `/hutang`; it adds the `debts` table, indexes, update trigger, and per-user RLS.
   - Product feedback batch: run `supabase/migrations/0005_product_feedback.sql` (safe to re-run) before using `/tabungan`, `/goals`, `/pemasukan`, percentage budgets, or debt payments. It adds savings accounts, monthly incomes, debt payments, the `debt` transaction flow, budget percent/mode columns, onboarding columns, idempotency keys, RLS, and backfills existing savings categories into accounts.
   - Hutang/Tagihan follow-up: run `supabase/migrations/0006_hutang_tagihan.sql` (safe to re-run) after `0005` to seed the default "Hutang/Tagihan" category, consolidate the legacy "Pembayaran Hutang"/"Tagihan" categories, and tag debt-payment transactions automatically.
   - Atomic debt actions: run `supabase/migrations/0007_atomic_debt_actions.sql` (safe to re-run) after `0006` so reopening or deleting a debt is a single transaction and cannot leave payments or linked transactions partially updated.
   - Debt proceeds category: run `supabase/migrations/0008_debt_proceeds_category.sql` (safe to re-run) after `0007` to tag loan proceeds as Hutang/Tagihan. The category was later renamed to "Hutang/Piutang" by `0017`.
   - Manual income posting: run `supabase/migrations/0009_manual_income_posting.sql` (safe to re-run) after `0008` so the manual posting action can include schedules with `auto_post = false`.
   - Rate limits: run `supabase/migrations/0010_rate_limits.sql` (safe to re-run) after `0009`; it adds the per-user fixed-window counter used by exports and avatar uploads.
   - Data prune: run `supabase/migrations/0011_prune_financial_data.sql` (safe to re-run) after `0010`; it adds the `prune_financial_data()` RPC used by Settings → Hapus Data Keuangan.
   - Notifications and later feature work: `0012_notifications.sql` through `0016_month_end_payday.sql` add notification preferences, debt direction, receivable payments, recurring bill schedules, and month-end paydays. `0018_feature_labs.sql` and `0019_dashboard_layout.sql` add the Labs registry and dashboard layout columns. Apply them in order with the rest.
   - Category rename: run `supabase/migrations/0017_rename_debt_category.sql` (safe to re-run) after `0016`; it renames the default "Hutang/Tagihan" category to "Hutang/Piutang" and points `pay_debt()`/`record_debt()` at a shared resolver that accepts both names.
   - Savings-funded expense: run `supabase/migrations/0020_savings_funded_expense.sql` (safe to re-run) after `0019` before enabling the `savings_funded_expense` lab; it adds `transactions.linked_transaction_id` and the `record_savings_funded_expense()` RPC.
   - Auto savings: run `supabase/migrations/0021_auto_savings.sql` (safe to re-run) after `0020` before enabling the `auto_savings` lab; it adds `savings_rules`, `savings_rule_settlements`, and the `settle_auto_savings()` RPC.
   - Bills and utilities category: run `supabase/migrations/0022_bills_utilities_category.sql` (safe to re-run) after `0021`; it seeds the default "Tagihan & Utilitas" category for existing profiles and new signups.
5. **Export size limit**: Vercel caps Function response bodies at **4.5 MB**. Exports are capped at **10,000 rows** (`EXPORT_ROW_LIMIT`); larger ranges return a `400` asking the user to narrow the dates instead of failing mid-download.
6. **Rate limiting (free tier)**:
   - Add one **Vercel WAF rate-limit rule** (Hobby allows one): Project → Firewall → Configure → New Rule. Match **Path contains** `/api/export`, action **Rate Limit**, fixed window **10 requests / 60 seconds** keyed by **IP**, respond with `429`. This blocks abusive traffic before it reaches the function.
   - Authenticated actions are also limited per user in Postgres by `consume_rate_limit` (`20 exports/hour`, `10 avatar uploads/hour`). Extend other expensive actions with `consumeRateLimit()` from `lib/rate-limit.ts`.
   - WAF counters are per region and IP-based; shared NATs can hit the edge limit. If that becomes a problem, upgrade the plan or move the per-user check to Upstash Redis.
7. **Verify after deploy**:
   - Google sign-in, callback to `/auth/callback`, and logout.
   - Protected routes redirect to `/login` when signed out.
   - RLS with two separate users.
   - CSV and XLSX export for small and large ranges.
   - `npx tsc --noEmit`, `npm test`, `npm run lint`, and `npm run build` pass locally before pushing.
   - PWA: `/manifest.webmanifest` loads, the service worker activates, and the offline fallback appears when the network is unavailable.

Notes:
- `.env.local` is gitignored; never commit it or copy its tunnel URL into Vercel.
- Node 22.x is recommended (Vercel default). Optionally pin it with `"engines": { "node": "22.x" }` in `package.json`.

## PWA / install

- `app/manifest.ts` serves `/manifest.webmanifest`: `start_url` is `/dashboard`, `display` is `standalone`, and icons live in `public/icons/` (192, 512, and a maskable 512). `app/apple-icon.png` is the 180×180 Apple touch icon; keep it opaque, because iOS masks the corners itself and shows black behind transparency.
- The root layout also emits `apple-mobile-web-app-capable`, `-title`, and `-status-bar-style`, because iOS before 16.4 ignores the manifest's `display` mode.
- `public/sw.js` caches only static assets (`/_next/static/`, icons, fonts, images). It never caches `/api/*`, `/auth/*`, navigation responses, or financial data.
- Navigations are network-first with `public/offline.html` as the fallback. The offline page deliberately shows no cached balances or transactions so stale numbers can never look current. It picks `id` or `en` from the `locale` cookie (falling back to the browser language) with a small inline script, which is why `offline.html` is excluded from the proxy matcher: `strict-dynamic` would block it. Bump `VERSION` in `public/sw.js` whenever the offline page changes, or installed clients keep the cached copy.
- Registration is production-only (`components/pwa/service-worker-register.tsx`), so `npm run dev` and Turbopack updates are unaffected.
- `viewportFit: "cover"` is set in the root layout, and the topbar/mobile drawer use `env(safe-area-inset-*)`.
- No custom install button: Android/desktop use the browser's native prompt; iOS uses Share → **Add to Home Screen**.

## Scripts

- `npm run dev`: Start local development server.
- `npm run build`: Build production bundle with typecheck.
- `npm run lint`: Run ESLint checks.
- `npm test`: Run the Vitest unit suite once.
- `npm run test:watch`: Run Vitest in watch mode.
- `npm run start`: Start production server.

## License
