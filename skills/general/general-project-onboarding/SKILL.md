---
name: general-project-onboarding
description: Use at the start of work in an unfamiliar repository to build a compact map of the stack, commands, structure, data model, auth, and conventions without reading the whole codebase.
---

# General Project Onboarding

Build a small, accurate map first. Do not scan every file.

## Read in this order

1. Agent instructions: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, or equivalents.
2. Top-level README and roadmap/task files.
3. Manifest(s): `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, etc.
4. Environment example: `.env.example`.
5. Framework config and lockfile (only if versions matter).
6. Entry points and route/page structure.
7. One representative feature from UI to data to persistence.

## Extract

- language, framework, version, and package manager
- install, dev, lint, typecheck, test, and build commands
- directory responsibilities
- routing and page structure
- data/query layer and schema/migrations
- auth/session and authorization model
- shared UI primitives and design tokens
- formatting, i18n, date, and currency helpers
- background jobs, external services, and integration boundaries
- deployment target and environment requirements

## Rules

- Prefer search results and line numbers over full-file reads.
- Read only the files that answer a concrete question.
- Do not infer commands; read them from the manifest or docs.
- Do not assume framework behavior; read the installed docs when it matters.
- Note uncertainty instead of filling gaps with guesses.
- Keep the map short enough to reuse in the current session.

## Output format

Use a compact summary:

```text
Stack:
Commands:
Routes/pages:
Data layer:
Auth:
Shared UI:
Formatting/i18n:
Migrations:
Risks/pending:
```

Then proceed with the smallest relevant files for the task.
