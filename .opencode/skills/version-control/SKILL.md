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

Use concise Conventional Commit style:

```text
feat: add multi-currency display
fix: reject cross-user category references
docs: record production deployment
chore: add project agent skills
refactor: split currency server helpers
```

Keep the subject imperative and under ~72 characters. Put details in the body only when needed.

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
