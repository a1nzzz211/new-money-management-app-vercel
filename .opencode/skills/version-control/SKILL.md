---
name: version-control
description: Use when committing, pushing, branching, reviewing Git history, staging files, resolving conflicts, or preparing a release in this repository. Covers remotes, commit style, secret checks, and safe push rules.
---

# Version Control

## Repository facts

- Default branch: `main`.
- Active push remote: `origin` = `a1nzzz211/new-money-management-app-vercel`.
- `origin/main` auto-deploys to Vercel.
- `legacy` remote points to the old repo; do not push there unless explicitly asked.
- Do not create branches or PRs unless the user asks. This project works directly on `main`.

## Before every commit

Run and inspect:

```bash
git status --short
git diff
git log --oneline -8
```

Then:

1. Confirm every changed file is intentional.
2. Confirm no secrets are staged: `.env.local`, service-role keys, tokens, cookies, signed URLs. `.env*` is gitignored except `.env.example`.
3. Stage explicit paths, not `git add -A`, unless the user asked for everything.
4. Run `npm run lint` and `npm run build` for code changes.
5. Update `README.md` when user-facing behavior changes and `TASK.md` for roadmap state.

## Commit messages

Use Conventional Commits with an explicit scope:

```text
type(scope): short description

Optional body: explain WHY the change was made,
not just what changed. Wrap lines at about 72 characters.

Optional footer: BREAKING CHANGE: ..., Closes #123
```

### Rules

- `type` is one of: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`,
  `perf`, `build`, `ci`, `revert`.
- `scope` names the affected area. Use repo scopes such as `dashboard`,
  `transaksi`, `anggaran`, `hutang`, `tabungan`, `analisis`, `histori`,
  `kategori`, `pengaturan`, `auth`, `currency`, `db`, `deps`, or `skills`.
- Subject is imperative, lowercase after the colon, has no trailing period,
  and stays within ~72 characters including `type(scope):`.
- Separate subject and body with one blank line.
- The body is optional but should explain the reason, tradeoff, or impact
  when the change is not obvious. Wrap body lines at ~72 characters.
- The footer is optional. Use it for `BREAKING CHANGE: ...`,
  `Closes #123`, `Fixes #123`, or `Refs: ...`.
- One logical change per commit. Do not mix unrelated refactors or docs.
- No emojis, no AI-style filler, and no restating the diff line by line.

### Examples

```text
feat(hutang): add debt tracking and dashboard reminder

Debts had no dedicated place, so due dates were easy to miss.
The dashboard now shows the closest unpaid debt.

Closes #42
```

```text
fix(currency): keep stored amounts in IDR when switching currency

Display conversion was leaking into form values and could double-convert.
Forms now convert once on submit and persist the IDR base amount.
```

```text
refactor(skills): split version-control rules from project context

Keeps each skill focused so agents load only the guidance they need.
```

## Push workflow

```bash
git push origin main
```

After pushing, report the commit hash and confirm the remote. Vercel deploys automatically.

## Safety rules

- Never force-push.
- Never skip hooks.
- Never amend a commit that has already been pushed.
- Never commit `.env.local` or any credential, even temporarily.
- Never rewrite shared history.
- If a push is rejected, fetch and inspect before deciding; do not blindly rebase or force.
- If the user only asked for a local change, do not commit or push.

## Release checklist

- [ ] `npm run lint` exits `0`
- [ ] `npm run build` exits `0`
- [ ] migrations and env changes documented
- [ ] `TASK.md` checkboxes updated
- [ ] `README.md` routes/env/deployment updated when needed
- [ ] commit staged explicitly
- [ ] `git push origin main`
