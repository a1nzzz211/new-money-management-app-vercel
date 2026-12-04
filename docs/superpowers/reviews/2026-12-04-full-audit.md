# Full build audit (2026-12-04)

**Method:** 15 read-only subagents. One per page (13 pages), one security audit,
one size and structure analysis. No files were changed by the agents. The
highest-impact findings were re-read by the lead agent and are marked
`[verified]`. Everything else is `[reported]`.

Scope: the working tree as it stood on 2026-12-04, including the uncommitted
`/pemasukan`, `/anggaran`, and category-label work.

## P0: money and data correctness

| # | Finding | Where | Status |
|---|---------|-------|--------|
| 1 | Editing a settled debt never recomputes `status` or `paid_at`. Raising a paid debt leaves it in the paid tab with a remaining balance; lowering an unpaid debt to exactly `paid_amount` leaves it unpaid with 0 remaining and no pay button. | `lib/actions/debts.ts:134` | verified |
| 2 | Editing a goal target never recomputes `status`. Raising an achieved goal's target leaves it achieved, hiding "Tambah Setoran" and locking deposits. Lowering the target below saved leaves an active goal showing 100%. | `lib/actions/goals.ts:96` | verified |
| 3 | The analytics income base counts recurring **bills** as income and uses the old `actual + outstanding` rule, so budget adherence differs from `/anggaran`. | `lib/analytics.ts:707`, `:721` | verified |
| 4 | Percent-budget savings settle can overshoot the plan. The row target uses the scheduled base, while the settle gap and RPC use recorded income. With plan 10M and actual 12M the row shows 1M but settle writes 1.2M, and the 100% guard checks only the planned total. | `app/(dashboard)/anggaran/page.tsx:110`, `lib/auto-savings.ts:59,116`, `supabase/migrations/0021_auto_savings.sql:229` | verified |
| 5 | Deleting a category reassigns only transactions. Recurring income and bill schedules keep a dangling `category_id` (FK `on delete set null`), so later postings are uncategorized. The dialog never mentions schedules. | `lib/actions/categories.ts:248` | verified |
| 6 | Recurring bills counted as upcoming debt on the dashboard: `listDebts({ status: "unpaid" })` has no `direction` filter, so receivables lower safe-to-spend and can appear as the next bill with a pay action. | `app/(dashboard)/dashboard/page.tsx:57`, `lib/data.ts:886` | verified |

## P1: broken flows and silent failures

| # | Finding | Where | Status |
|---|---------|-------|--------|
| 7 | CSV/XLSX export honors only the date range. Exporting while filtered to expenses exports incomes too, contradicting the documented behavior. | `app/(dashboard)/transaksi/page.tsx:91`, `app/api/export/route.ts:18` | verified |
| 8 | The manual post confirmation lists only `auto_post = false` schedules, but the action calls the RPC with `p_include_manual: true`, which posts every due schedule. The dialog can under-report what is recorded. | `components/incomes/post-due-button.tsx`, `lib/actions/incomes.ts:215` | verified |
| 9 | `ensureMonthlyIncomePosted` returns 0 on any RPC error, so a missing migration or transient failure silently disables auto-posting with no UI signal. | `lib/data.ts:606` | verified |
| 10 | Reopen debt is one unconfirmed icon click and deletes every payment row, its linked transactions, and the paid history. | `components/debts/debt-ledger.tsx:168`, `0007:36` | reported |
| 11 | OAuth failures and cancellations return to `/login` with `?error=`, but no page reads it. The user sees the form again with no message. | `app/(auth)/login/page.tsx:19`, `lib/auth/actions.ts:80`, `app/auth/callback/route.ts:34` | reported |
| 12 | The login throttle is consumed before the password check, so successful sign-ins count toward the 10-per-15-minute lockout. | `lib/auth/login-limit.ts:38`, `lib/auth/actions.ts:38` | reported |
| 13 | Backdated entry caps use the current month: goals, savings, and transaction dialogs compare against `bulanIni()` while the server validates the month of the chosen date. Valid backdated entries are blocked; invalid ones pass locally. | `goals/contribution-dialog.tsx:93`, `savings/savings-entry-dialog.tsx:56`, `transactions/transaction-dialog.tsx:299` | reported |
| 14 | Editing a withdrawal compares the cap against the current balance, which already includes the row being edited, so a valid increase is blocked. | `components/transactions/transaction-dialog.tsx:289` | reported |
| 15 | A goal whose savings account is archived silently falls back to `savingsAccounts[0]`, posting the deposit to an unrelated account. | `components/transactions/transaction-dialog.tsx:778`, `components/goals/goal-dialog.tsx:70` | reported |
| 16 | Savings account create accepts `notes` but the action and RPC drop it, so the field silently does nothing. | `lib/actions/savings.ts:42`, `0005:498` | reported |
| 17 | Theme is saved to `profiles.theme` but startup reads only the `theme` cookie and localStorage, so the saved theme does not follow the account to another browser. | `components/settings/preferences-form.tsx:125`, `app/layout.tsx:73` | reported |
| 18 | Percent budgets with no computable limit show "Aman" with an empty green bar on the dashboard instead of the existing "unavailable" state. Dashboard spend also counts unavailable budgets and clamps to 100%. | `components/dashboard/dashboard-overview.tsx:1118,283` | reported |
| 19 | The budgeting base is "today's plan" for every viewed month, so opening a closed month after editing a schedule retroactively rewrites its percent limits and status. | `app/(dashboard)/anggaran/page.tsx:94` | reported |

## P2: experience, accessibility, and copy

- `/transaksi`: zero-match filter state offers "Catat Transaksi Pertama" and a
  create CTA instead of resetting filters; `categoryId` is not UUID-validated,
  so a crafted query throws the error boundary.
- `/analisis`: future-dated transactions counted in ranges 3/6/12 but not the
  1-month series; "1 months" pluralization; headline category not translated;
  "no budgets" when only percent budgets exist; debt-only periods read empty.
- `/dashboard`: savings withdrawals and receivable repayments render as
  negative; goals card includes achieved and archived goals; onboarding counts
  inactive schedules and bills as income; empty budget card shows Rp0.
- `/pemasukan`: the tour targets a button that is not rendered for new users;
  the end-month field cannot be cleared; the category label is not associated
  with its combobox; render-time posting does not invalidate the client cache.
- `/tabungan`: "Total Saldo" excludes archived accounts while monthly flows
  include them; deduplicated retries skip revalidation; delete order can leave
  an orphan savings category.
- `/pengaturan`: fallback category name is not translated; prune does not
  delete notifications.
- `/fitur`: secondary CTA links to the page itself; sample strip contradicts
  the panel; title duplicates the brand; feature images repeat the heading.
- `/`: duplicate auth round trip; footer year uses host timezone; CTA promises
  Google in password mode; public pages have no locale switch.
- Login and dashboard: several `alt` texts duplicate adjacent visible labels.
- Dialog toggles (entry type, direction, savings flow) convey selection only
  visually, with no `aria-pressed` or radio semantics.

## Security

No Critical or High findings. One Medium and three Low, all latent or
defense-in-depth:

1. **Medium** `lib/auth/safe-redirect.ts:18` — the open-redirect guard is
   bypassed by dot-segment normalization: `next=/..//evil.com` passes the
   prefix checks and resolves off-site. The app does not currently emit `next`,
   so it is latent. Fix by comparing the resolved origin to the site origin.
2. **Low** `lib/auth/login-limit.ts:11` — the throttle key trusts the first
   `x-forwarded-for` entry and fails open when absent. Vercel overwrites the
   header, so production on Vercel is not affected.
3. **Low** `0023_login_rate_limit.sql:18` — `consume_login_attempt(p_ip)` is
   `security definer`, granted to `anon`, and takes a caller-chosen IP, so a
   client can pad a victim's bucket or bypass the app limiter by calling GoTrue
   directly. Password login is off in production by default.
4. **Low** `0029:17` — `materialize_monthly_incomes` stays executable directly
   by `authenticated` with an unbounded `p_month`, bypassing the action's rate
   limit. Self-data only.

Verified safe: the auth gate, per-action `requireUser()` and `user_id` scoping,
RLS on every table, Zod at every boundary, no `dangerouslySetInnerHTML`, CSV
formula guarding, magic-byte avatar validation with a private bucket, no
tracked secrets, `npm audit --omit=dev` clean, and Next's default Origin check.

## Open questions for the design pass

1. Budget header semantics after the plan-based change: show plan only, or plan
   plus a "Tercatat" line?
2. How much of the `/pemasukan` stats strip should survive? It currently carries
   plan fraction, progress, next schedule, total recorded, and a bar.
3. Whether the destructive-dialog consolidation should also change copy and
   consequence summaries (especially debt reopen and category delete).
4. Which screens you already had in mind for the redesign, beyond the ones the
   findings point at.
