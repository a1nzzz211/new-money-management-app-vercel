---
name: general-version-control
description: Use in any repository when committing, pushing, branching, resolving conflicts, reviewing history, or preparing a release. Provides a portable Conventional Commit format, staging rules, secret checks, and safe push practices.
---

# General Version Control

Adapt branch names, remotes, and commands to the current repository. Inspect before assuming.

## Before every commit

```bash
git status --short
git diff
git log --oneline -8
```

1. Confirm every changed file is intentional.
2. Check for secrets: `.env*`, API keys, tokens, cookies, private keys, signed URLs.
3. Stage explicit paths. Avoid `git add -A` unless the user asked for everything.
4. Run the project's lint/typecheck/test/build commands for code changes.
5. Update user-facing docs or changelogs when behavior changes.

## Commit message format

Use Conventional Commits with a scope:

```text
type(scope): short description

Optional body: explain WHY the change was made,
not just what changed. Wrap lines at about 72 characters.

Optional footer: BREAKING CHANGE: ..., Closes #123
```

Rules:

- Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`,
  `build`, `ci`, `revert`.
- Scope: the affected area, module, package, or feature.
- Subject: imperative, lowercase after the colon, no trailing period,
  within ~72 characters including `type(scope):`.
- Blank line between subject and body.
- Body explains reasoning, impact, tradeoffs, or migration notes.
- Footer for `BREAKING CHANGE: ...`, `Closes #123`, `Fixes #123`, `Refs: ...`.
- One logical change per commit. Do not mix unrelated refactors or docs.
- No emojis, filler, or line-by-line diff narration.

Examples:

```text
feat(auth): add refresh-token rotation

Sessions could outlive revoked tokens. Rotation limits the window
and invalidates the previous refresh token after use.

Closes #42
```

```text
fix(api): reject cross-tenant reads in list endpoints

The query filtered by resource id but not tenant id, allowing one
workspace to read another workspace's rows.

BREAKING CHANGE: list endpoints now require a tenant context.
```

## Push workflow

- Confirm the current branch and upstream: `git branch -vv`.
- Fetch before pushing if the branch may be behind.
- `git push` to the configured upstream; do not invent a remote.
- Report the commit hash and branch after pushing.

## Safety rules

- Never force-push, skip hooks, or rewrite shared history unless explicitly requested.
- Never amend a pushed commit.
- Never commit credentials, even temporarily.
- If a push is rejected, inspect and fetch first; do not blindly rebase or force.
- If the user asked only for a local change, do not commit or push.
- Preserve the repository's existing commit language and style when it is stricter than this skill.

## Release checklist

- [ ] verification commands pass
- [ ] migrations and env changes documented
- [ ] changelog/roadmap updated
- [ ] user-facing docs updated
- [ ] staging reviewed for secrets
- [ ] operational impact noted (deploy, cache, breaking change)
