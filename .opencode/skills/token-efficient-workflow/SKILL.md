---
name: token-efficient-workflow
description: Use for every coding task in this repo to keep work consistent and minimize token usage. Covers targeted discovery, batching, reuse, verification, and concise reporting.
---

# Token-Efficient Workflow

## Start small

1. Read `AGENTS.md` and the relevant section of `TASK.md`.
2. Load the `project-context` skill instead of scanning the whole repo.
3. Use `Grep`/`Glob` to find exact files and line numbers.
4. Read only the files needed for the change, with a generous window rather than many tiny reads.
5. Batch independent reads/searches in one message.

## Reuse before creating

- Check `components/ui/` and the nearest feature folder first.
- Reuse existing helpers in `lib/data.ts`, `lib/actions/helpers.ts`, `lib/format.ts`, `lib/currency.ts`, and `lib/analytics.ts`.
- Do not add a dependency for something the repo already solves.
- Do not create a second pattern for the same problem (currency, formatting, revalidation, dialogs, empty states).

## Plan and execute

- Use a todo list for 3+ steps.
- Keep one task `in_progress` at a time.
- Make narrow edits; avoid broad reformatting or unrelated refactors.
- For framework behavior, read the shipped docs under `node_modules/next/dist/docs/` instead of guessing.
- For opencode config/skills, load the `customize-opencode` skill.

## Verify once, late

Run:

```bash
npm run lint
npm run build
```

Do this after the code is complete, not after every edit. For DB changes, also verify migrations and two-user RLS.

## Documentation

- Update `TASK.md` checkboxes and decisions when behavior changes.
- Update `README.md` only for user-facing routes, env, or deployment changes.
- Keep docs factual; do not paste large code blocks into docs.

## Reporting

Keep the final response short:

- what changed
- verification result
- blockers or manual steps
- next action, if any

Do not:
- restate the whole diff
- explain code that is obvious from the filename
- repeat the user request
- add a long preamble or postamble

Use `file:line` references so the user can navigate without another search.
