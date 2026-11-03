---
name: general-token-efficient-workflow
description: Use for every coding task in any repository to reduce token usage while keeping work consistent. Covers targeted discovery, batching, reuse, verification, documentation, and concise reporting.
---

# General Token-Efficient Workflow

## Start small

1. Read the project's agent instructions, README, and relevant task/roadmap file.
2. Identify the smallest set of files needed for the change.
3. Use search tools to find exact files and line numbers before reading.
4. Read a generous window instead of many tiny slices.
5. Batch independent searches and reads in one message.

## Build a mental map

Find these once per task or session:

- entry points and route/page structure
- UI primitives and shared components
- data/query layer and service layer
- validation schemas and types
- formatting, currency, i18n, and date helpers
- auth/session and authorization helpers
- test, lint, typecheck, and build commands
- migrations, environment examples, and deployment docs

## Reuse before creating

- Search for an existing helper, component, or pattern first.
- Reuse the project's primitives, tokens, and conventions.
- Do not add a dependency for something the project already solves.
- Do not create a second pattern for the same problem.
- When two call sites need the same logic, extract a small shared helper.

## Plan and execute

- Use a todo list for 3+ steps.
- Keep one task in progress at a time.
- Make narrow edits; avoid unrelated reformatting.
- For framework-specific behavior, read the installed framework docs instead of guessing.
- For configuration or skills, load the relevant configuration skill.

## Verify once, late

Run the project's verification commands after the code is complete:

```bash
# examples; use what the project actually provides
npm run lint
npm run typecheck
npm test
npm run build
```

For database changes, also verify migrations and multi-user isolation.

## Documentation

- Update the roadmap/task file when behavior or scope changes.
- Update the README for user-facing routes, environment, or deployment changes.
- Keep docs factual and short; do not paste large code blocks.

## Reporting

Final response should cover only:

- what changed
- verification result
- blockers or manual steps
- next action, if any

Do not restate the diff, repeat the request, or explain obvious code. Use `file:line` references so the user can navigate directly.
