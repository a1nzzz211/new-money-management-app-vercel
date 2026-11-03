---
name: version-control
description: Use when committing, pushing, branching, reviewing Git history, staging files, resolving conflicts, or preparing a release in this repository. Covers large multi-file changes, commit planning, migrations, secret checks, safe push rules, and post-push reporting.
---

# Version Control

## Repository facts

- Default branch: `main`.
- Active push remote: `origin` = `a1nzzz211/new-money-management-app-vercel`.
- `origin/main` auto-deploys to Vercel.
- `legacy` remote points to the old repo; do not push there unless explicitly asked.
- Do not create branches or PRs unless the user asks. This project works directly on `main`.
- Do not commit or push unless the user asks for it. A local code change is not an implicit release request.

---

## 1. Decide what kind of change this is

Before touching Git, classify the work:

| Change size | Typical signals | Commit strategy |
| --- | --- | --- |
| Tiny fix | 1–3 files, one concern, no schema change | One `fix`/`chore` commit |
| Feature | Several files but one module | One `feat(scope)` commit |
| Large feature batch | Many modules, new routes, migration, docs | Prefer 2–6 logical commits, or one clearly documented feature commit if the pieces only work together |
| Refactor only | No behavior change | One `refactor(scope)` commit |
| Docs only | README/TASK/skills | One `docs(scope)` commit |
| Release prep | Version, changelog, migration order | One `chore(release)` commit plus feature commits |

A large batch is not automatically one commit. If the changes can be split without leaving a broken intermediate state, split them. If they must ship together (schema + actions + UI + docs), one commit is acceptable, but the body must explain the scope and any required migration.

---

## 2. Pre-flight audit (always)

Run and inspect:

```bash
git status --short
git diff --stat
git diff
git log --oneline -8
```

Then answer these questions before staging anything:

1. Which changes are mine, and which were already in the worktree?
2. Is there an unrelated file with a user modification?
3. Is there an untracked file that should not be committed (`.env*`, local logs, generated output, editor files)?
4. Does the change include a migration or environment change?
5. Did I run the verification commands after the last code edit?
6. Does `README.md`/`TASK.md` need updating?
7. Is this one logical change or several?

### Pre-existing dirty files

- Preserve user work. Never revert, overwrite, or `git checkout --` a file you did not change.
- If the dirty file is unrelated to the build, leave it unstaged and mention it in the final report.
- If the dirty file is a typo or broken line that blocks the build, fix it only when it is clearly in scope; otherwise ask.
- Example: a pre-existing `docs/api/smoke.http` edit should not be bundled into an unrelated feature commit.

### Untracked files

- New source files must be staged explicitly.
- Never commit `.env.local`, `.env.*` (except `.env.example`), service-role keys, tokens, cookies, signed URLs, local databases, or build output.

---

## 3. Verification gate

Run this before every commit that changes code:

```bash
npm run lint
npm run build
```

Both must exit `0`.

For database or route changes, also verify:

- [ ] Migration file exists and is idempotent.
- [ ] Migration order is correct (`0001` → latest).
- [ ] Required migration is stated in `README.md`/`TASK.md`.
- [ ] New columns/tables/RPCs are reflected in `lib/types.ts` and `lib/data.ts`.
- [ ] Server actions revalidate every affected route.
- [ ] RLS policies exist for every new user-owned table.
- [ ] `.env` changes are documented, never committed.

For documentation-only changes:

- [ ] `git diff --check` is clean.
- [ ] No broken commands or paths.
- [ ] No secret values pasted into examples.

---

## 4. Staging workflow

Stage explicit paths. Do not use `git add -A` unless the user explicitly asked to commit everything.

```bash
# Stage the areas that belong to this change
git add README.md TASK.md app components lib supabase/migrations/0005_product_feedback.sql

# Exclude an unrelated pre-existing modification
# (leave it unstaged; do not commit it)
```

Then inspect what is actually staged:

```bash
git diff --cached --stat
git diff --cached --check
git diff --cached
```

- `--stat` confirms the file list and size.
- `--check` catches trailing whitespace and blank-line-at-EOF noise.
- `--cached` is the final review before commit.

Optional secret check:

```bash
git diff --cached --name-only | Select-String -Pattern "\.env|secret|token|service_role"
```

PowerShell is used on this Windows workspace; equivalent `grep` commands are fine elsewhere.

If a file has "new blank line at EOF" warnings, trim trailing newlines to exactly one before committing.

---

## 5. Commit planning for large updates

### When to split

Split when each commit can stand alone and still pass lint/build:

```text
feat(db): add product feedback migration
feat(tabungan): split savings accounts from goals
feat(pemasukan): add monthly income schedules
feat(anggaran): add percentage and strict budgets
feat(hutang): add progressive debt payments
feat(ux): add money input, idempotency, and onboarding
docs(task): record product feedback batch
```

### When one commit is better

Use one commit when the pieces are tightly coupled and splitting would create broken states:

- schema + types + actions + UI for the same feature
- a migration that the UI immediately depends on
- a rename that touches many files at once

Use a single `feat(scope)` commit with a body that lists the major areas and the migration requirement.

### Commit message format

```text
type(scope): short description

Why the change was made, the user-facing impact, and any tradeoff.
Mention required migrations or environment changes here.

- Area one: what changed and why it matters.
- Area two: what changed and why it matters.
- Area three: what changed and why it matters.

Migration: supabase/migrations/0005_product_feedback.sql
Verified: npm run lint; npm run build
Refs: ...
```

Rules:

- `type` is one of: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`, `build`, `ci`, `revert`.
- Scope examples: `dashboard`, `transaksi`, `anggaran`, `hutang`, `tabungan`, `goals`, `pemasukan`, `analisis`, `histori`, `kategori`, `pengaturan`, `auth`, `currency`, `db`, `deps`, `skills`, `finance`.
- Subject is imperative, lowercase after the colon, no trailing period, ~72 characters including `type(scope):`.
- Separate subject and body with one blank line.
- Body wraps at ~72 characters.
- One logical change per commit; do not mix unrelated refactors or docs.
- No emojis, no AI filler, no line-by-line diff narration.

### Message depth gate

For any change that touches more than a handful of files, a single module boundary, or a migration, the subject alone is not enough. The body must answer:

1. **What changed?** Name the affected modules/features.
2. **Why?** The user problem or feedback being addressed.
3. **What is the user impact?** New routes, changed behavior, removed behavior.
4. **What is required to deploy it?** Migration name, env var, manual Supabase step.
5. **How was it verified?** Lint/build, manual checks, RLS smoke status.
6. **What is still pending?** Unapplied migration, follow-up UI, known limitation.

If the body is only one sentence for a multi-module change, it is too thin. Use bullets for each logical area. Do not restate every file; summarize the areas a reviewer needs to understand.

### Large-change body template

```text
feat(finance): add savings accounts, income, and budget modes

Splits savings accounts from goals so savings tracks real balances
and goals stay a planning tool. Adds monthly income, percentage
budgets, progressive debt payments, and the cross-cutting UX work
needed to use them safely.

- Savings: new savings_accounts table and /tabungan page for bank,
  deposito, investment, and cash accounts; deposit/withdraw flows.
- Target: moved to /goals; funding creates a savings deposit, not an
  expense.
- Transactions: 4th Hutang tab; debt flows use a dedicated debt type
  so they do not inflate income/expense/budget metrics.
- Debts: debt_payments, paid_amount, progress bar, overpayment
  clamping, and payment undo.
- Income: /pemasukan schedules with idempotent monthly posting.
- Budgets: fixed or percent-of-income limits; flexible/strict modes
  with per-budget override and server-side enforcement.
- UX: MoneyInput, request_id idempotency, guarded dialogs, Base UI
  selects, and first-login onboarding.
- Docs: README routes and TASK.md product feedback batch.

Migration: supabase/migrations/0005_product_feedback.sql
Verified: npm run lint; npm run build
Pending: apply the migration to the linked Supabase project before
using the new routes.
```

---

## 6. Push workflow

Only when the user asked to push:

```bash
git push origin main
```

After the push:

- Confirm the remote and branch from the output.
- Report the commit hash.
- State that Vercel auto-deploys from `origin/main`.
- If a migration is required, say it is **pending** unless you actually applied and verified it.
- Mention any unrelated files left unstaged.

### If the push is rejected

1. Do not force-push.
2. Run `git fetch origin`.
3. Inspect `git log --oneline --graph --decorate --all -12`.
4. Determine whether the remote has commits you do not have.
5. Rebase only if it is safe and the user's work is preserved; otherwise ask.
6. Never rewrite shared history or amend a pushed commit.

---

## 7. Post-push report

Use a short, factual report:

```text
Pushed to GitHub.

- Commit: <hash> — <subject>
- Remote: origin/main → <repo>
- Vercel: auto-deploy triggered
- Verification: npm run lint, npm run build
- Required manual step: apply <migration> in Supabase SQL Editor
- Left uncommitted: <unrelated file(s)>, if any
```

Do not claim the feature is fully live until the deployment and migration are verified.

---

## 8. Release checklist

- [ ] `git status --short` reviewed
- [ ] Unrelated dirty files identified and excluded
- [ ] No secrets in the staged diff
- [ ] `npm run lint` exits `0`
- [ ] `npm run build` exits `0`
- [ ] Migration file included and documented
- [ ] `TASK.md` updated for roadmap state
- [ ] `README.md` updated for routes/env/deployment behavior
- [ ] `git diff --cached --check` clean
- [ ] Explicit paths staged
- [ ] Commit message follows Conventional Commits
- [ ] `git push origin main`
- [ ] Commit hash and remote reported
- [ ] Required manual steps stated

---

## 9. Safety rules

- Never force-push.
- Never skip hooks.
- Never amend a commit that has already been pushed.
- Never commit `.env.local` or any credential, even temporarily.
- Never rewrite shared history.
- Never revert or overwrite unrelated user changes.
- Never claim a migration was applied unless it was actually run and verified.
- Never push to `legacy` unless explicitly asked.
- If the user only asked for a local change, do not commit or push.
- If verification fails, fix the failure before committing; do not commit a known broken build.

---

## 10. Quick command reference

```bash
# inspect
git status --short
git diff --stat
git diff
git log --oneline -8

# verify
npm run lint
npm run build

# stage explicit paths
git add README.md TASK.md app components lib supabase/migrations/0005_product_feedback.sql

# review staged work
git diff --cached --stat
git diff --cached --check
git diff --cached

# commit
git commit -m "feat(scope): short description" -m "Why and impact." -m "Requires <migration>."

# push
git push origin main
```
