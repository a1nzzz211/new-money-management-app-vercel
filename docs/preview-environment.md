# Preview Environment Runbook

How to run Ainzz's Planner preview deployments against their own Supabase
project, so a preview can never read or write production financial data.

Production keeps Google sign-in and the production Supabase project. Preview
deployments use password sign-in and the preview Supabase project.

```
production  ──  origin/main  ──  Supabase (prod)   ──  Google login
preview     ──  any branch   ──  Supabase (preview) ──  password login
```

## What you need

- Access to the Supabase organization and the Vercel project.
- The repository checked out locally.
- Node 22 and npm.

The preview Supabase project and its migrations are already done. Parts A.2 and
A.3 below are the reference for redoing them or for a fresh environment.

---

## Part A: Supabase preview project

### A.1 Create the project

1. Supabase Dashboard → **New project**.
2. Name it `money-tracker-preview`, pick the same region as production, and save
   the database password somewhere safe.
3. From **Project Settings → API**, copy:
   - **Project URL** (`https://<ref>.supabase.co`)
   - **anon public key**

Keep the `service_role` key out of this project. The app never needs it.

The Free plan allows two active projects, so production plus preview uses both
slots.

### A.2 Apply migrations

Apply every file in `supabase/migrations/` in numeric order, `0001` through
`0020`:

```
0001_init.sql
0002_hardening.sql
0003_profile_preferences.sql
0004_debts.sql
0005_product_feedback.sql
0006_hutang_tagihan.sql
0007_atomic_debt_actions.sql
0008_debt_proceeds_category.sql
0009_manual_income_posting.sql
0010_rate_limits.sql
0011_prune_financial_data.sql
0012_notifications.sql
0013_debt_direction.sql
0014_receivable_payments.sql
0015_recurring_expenses.sql
0016_month_end_payday.sql
0017_rename_debt_category.sql
0018_feature_labs.sql
0019_dashboard_layout.sql
0020_savings_funded_expense.sql
```

The SQL editor is the primary path: Dashboard → **SQL Editor** → paste one file
→ **Run** → next file. Do not skip around. The files are written to be re-run
safely, so a failed pass can be repeated from the top.

`0003_profile_preferences.sql` also creates the private `avatars` storage
bucket.

The Supabase CLI is optional. `npx supabase db push` needs a `supabase/config.toml`,
which this repo does not have, and it records applied migrations in
`supabase_migrations.schema_migrations`. If you paste SQL by hand instead, that
history stays empty and a later `db push` will try to replay everything. Pick one
path per project and stay on it.

Check the result in the SQL editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

You should see `profiles`, `categories`, `transactions`, `budgets`,
`savings_goals`, `goal_contributions`, `debts`, `debt_payments`,
`savings_accounts`, `monthly_incomes`, `rate_limits`, and `feature_events`.

### A.3 Create the test users

`supabase/seed-user-data.sql` fills data but does not create accounts.

1. Dashboard → **Authentication → Users → Add user → Create new user**.
2. Use `preview-a@example.com` and `preview-b@example.com`, set a password, and
   tick **Auto Confirm User**.
3. Repeat for the second user.

These users exist only in the preview project. Google accounts from production do
not carry over.

### A.4 Seed demo data

1. Open `supabase/seed-user-data.sql`.
2. Set `v_email_a` and `v_email_b` to the two preview addresses.
3. Run it in the **SQL Editor**.

The script deletes rows tagged `[seed]` first, so it is safe to re-run.

---

## Part B: Vercel environment variables

Vercel → Project → **Settings → Environment Variables**. Scope each value
carefully. `NEXT_PUBLIC_*` values are baked into the bundle at build time, so
every change needs a redeploy.

| Variable | Production | Preview | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | prod project URL | preview project URL | Different projects |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | prod anon key | preview anon key | Different keys |
| `NEXT_PUBLIC_SITE_URL` | `https://<prod-domain>` | **unset** | Preview is password-only, so nothing reads it |
| `NEXT_PUBLIC_AUTH_MODE` | **unset** | `password` | Hides Google, enables password login |
| `NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN` | **unset** | **unset** | Not needed in password mode |
| `NEXT_PUBLIC_APP_TIMEZONE` | `Asia/Jakarta` | `Asia/Jakarta` | Optional, same default |

Rules that matter:

- Do not put the production Supabase URL or key in the Preview scope.
- Do not put `NEXT_PUBLIC_AUTH_MODE=password` in Production. That would hide
  Google and expose a password form on the public app.
- `NEXT_PUBLIC_SITE_URL` must stay unset in Preview. If it is set, it points at
  production and any future OAuth flow would leave the preview.

After saving, Vercel → **Deployments → current deployment → Redeploy**, or push
a new commit.

### Triggering a preview

Push any branch that is not `main`. Vercel builds it with the Preview scope and
gives it a branch URL. Every branch shares the same preview database, so two
previews see the same users and rows.

---

## Part C: What the app does in password mode

`NEXT_PUBLIC_AUTH_MODE=password` changes two things, both from
`lib/auth/password-login.ts`:

- `isPasswordLoginEnabled()` returns true, so `/login/email` exists.
- `isGoogleLoginEnabled()` returns false, so `/login` shows a single
  "Sign in with email" button instead of the Google form and terms checkbox.

Production and local development are untouched: the mode is unset there, so
Google stays visible and password login keeps its existing default.

---

## Part D: Verify the preview

Open the preview URL from the Vercel deployment.

1. `/login` shows **Sign in with email** only. No Google button.
2. The button opens `/login/email`.
3. Sign in as `preview-a@example.com`.
4. `/dashboard` loads with the seeded data.
5. Add a transaction on `/transaksi`.
6. In the preview project's **Table Editor → transactions**, the new row exists.
7. In the **production** project's Table Editor, the row does not exist.
8. Sign out and sign in as `preview-b@example.com`. Only user B's data shows.
9. Open the production URL. Google sign-in is still there and `/login/email`
   returns 404.

A preview write appearing in production means a Preview env var still points at
the production project. Fix the variable and redeploy before doing anything else.

Local smoke test of the same mode, if you want it:

```powershell
$env:NEXT_PUBLIC_AUTH_MODE="password"
npm run build
npm start
```

Then open `http://localhost:3000/login`. Clear the variable and rebuild
afterwards, or just restart your normal `npm run dev`.

---

## Part E: Day-to-day workflow

### Shipping a migration

1. Write the migration in `supabase/migrations/`.
2. Apply it to the **preview** project first.
3. Test the branch against preview.
4. Apply it to the **production** project before merging the code that needs it.
5. Merge to `main`.

Production deploys from `main` immediately, so step 4 has to happen first. This
is the manual gap described in the CI/CD review.

### Resetting preview data

Re-run `supabase/seed-user-data.sql`, or use **Settings → Hapus Data Keuangan**
inside the preview app. Never prune production to "match" preview.

### Rolling back a bad deploy

Vercel → **Deployments** → pick the last good one → **Promote to Production**.
Database changes are not rolled back automatically. Revert the migration by hand
if it already reached production.

---

## Part F: Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Preview returns 500, auth or fetch errors | Free project paused after a week idle | Supabase Dashboard → **Restore project** |
| `/login/email` is 404 on preview | `NEXT_PUBLIC_AUTH_MODE` missing from Preview scope, or no redeploy | Set it, then redeploy |
| Google button still appears on preview | Same as above, or cached build | Check the Preview scope and redeploy |
| "Invalid login credentials" | User was created in the wrong project, or password mismatch | Recreate the user in the preview project |
| Dashboard is empty after login | Seed script not run for that user | Run `seed-user-data.sql` with the right emails |
| Preview data appears in production | Preview env vars point at the prod project | Replace with the preview project values and redeploy |
| Preview URL asks for a Vercel login | Deployment Protection is on | Vercel → Settings → Deployment Protection, or use a protection bypass token |

---

## Limits, cost, and security

- **Cost:** $0. Two active Free projects, 500 MB database each.
- **Pause:** Free projects pause after a week without activity. Preview calls
  then fail until you restore the project.
- **Isolation:** preview and production share no database, no auth users, and no
  storage bucket. RLS still applies inside each project.
- **Real data:** never import production rows into preview. Use the seed script
  or made-up numbers.
- **Keys:** the anon key is public in both projects by design. The preview
  project must not hold a `service_role` key anywhere in Vercel.
- **Password login:** it stays off in production because
  `NEXT_PUBLIC_AUTH_MODE` is unset there. Keep it that way.
