---
name: token-efficient-workflow
description: Use for every coding task in this repo to keep work consistent and minimize token usage. Covers targeted discovery, batching, reuse, verification, and concise reporting.
---

# Token-Efficient Workflow

## Discovery order

1. Load `project-context` once — it maps routes, schema, helpers, and domain rules.
2. `grep` for the exact symbol, route, or dictionary key; do not list or scan whole folders.
3. Read only the matching files, in generous windows (60–150 lines) instead of many tiny reads.
4. Batch independent reads/greps in one message.
5. Skip `graphify-out/`, `.next/`, and `node_modules/` unless the task is about them.

## Avoid expensive reads

- `lib/i18n/dictionaries.ts` is large: grep key names, then edit next to a known anchor. Never read it end to end.
- `TASK.md` is long: grep the section number (`3.12.5.x`, feature name) and read ±30 lines.
- Framework behavior: read the relevant file in `node_modules/next/dist/docs/`; do not guess.
- Prefer `read` with offset/limit over repeated `grep` for the same file.

## Reuse before creating

- Check `components/ui/` and the nearest feature folder first.
- Reuse `lib/data.ts`, `lib/actions/helpers.ts`, `lib/format.ts`, `lib/currency.ts`, `lib/analytics.ts`, `lib/i18n/*`, and the guards.
- Do not add a dependency or a second pattern for currency, dates, revalidation, dialogs, or empty states.

## Execute

- One `in_progress` task at a time; narrow edits; no drive-by refactors or reformatting.
- Keep user-facing copy in dictionaries; run a quick grep for leftover Indonesian literals after i18n work.
- Update `TASK.md` when behavior ships; `README.md` only for routes/env/deploy.

## Verify once, late

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

- Only start `npx next dev -p 3100` for runtime/copy checks; stop it afterwards.
- English smoke test only when copy changes (recipe in `project-context`).
- DB changes: apply migrations in order and run the two-user RLS check.

## Reporting

Final response: what changed, verification result, blockers/manual steps, next action. Use `file:line` references. Do not restate the diff, explain obvious code, or repeat the request.
