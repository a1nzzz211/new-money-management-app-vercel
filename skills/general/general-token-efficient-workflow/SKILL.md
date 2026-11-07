---
name: general-token-efficient-workflow
description: Keeps context and token usage low during coding sessions. Use proactively at the start of any non-trivial task, when exploring a codebase, reading files, running commands with long output, or when the session context is getting large.
license: MIT
---

# Token Efficiency

Every token read, written, or printed is paid for again on each later turn. Spend them where they change the outcome.

## 1. Find before you read

- Use `grep` and `glob` to locate the exact symbol, file, or line range first.
- Read with `offset` and `limit` once you know where to look. Do not read whole files "for context".
- Never open: lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `bun.lock`, `composer.lock`), `node_modules/`, `vendor/`, `dist/`, `build/`, `.next/`, minified or generated files, binaries, large fixtures. Search them with `grep -c` or `grep -m` if truly needed.
- Do not re-read a file already in context unless it may have changed. After an edit succeeds, do not read it back to verify.

## 2. Batch and parallelize

- Issue independent tool calls (reads, greps, globs) in one turn, not one per turn.
- Combine related shell steps into one command with `&&`.
- Decide what you need before searching. Avoid trial-and-error search loops; narrow the query instead of widening it.

## 3. Cap command output

Prefer the quiet or summarized form of a command:

| Instead of            | Use                                                       |
| --------------------- | --------------------------------------------------------- |
| `git diff`            | `git diff --stat`, then `git diff -- <path>` for one file |
| `git log`             | `git log --oneline -n 10`                                 |
| `ls -R`, `find .`     | `glob` with a specific pattern                            |
| full test run         | run the single failing test or file, add a quiet flag     |
| build or install logs | `... 2>&1 \| tail -n 30`                                  |
| large JSON or logs    | `jq '<path>'`, `grep -m 20`, `head -n 50`                 |

If output was truncated and you need more, re-run with a narrower filter, not an unbounded one.

## 4. Edit surgically

- Use targeted edits (replace a unique snippet). Do not rewrite a whole file to change a few lines.
- Do not paste large code back into your reply. Refer to `path:line` instead.
- Do not add comments, docs, or refactors that were not requested.

## 5. Keep your own output short

- No preamble, no restating the request, no narrating each step.
- Final reply: what changed, where (`path:line`), anything the user must do. Aim for under about 10 lines unless asked for more.
- Ask a clarifying question only when a wrong guess is costly. Otherwise state the assumption in one line and proceed.

## 6. Protect the main context

- For broad exploration ("how does auth work?", "where is X used?"), delegate to a subagent such as `@explore` or `@general` so only the conclusion returns to the main thread.
- Take notes of findings as short bullets, not copied code.
- Plan once, then execute. Do not re-derive the plan every turn.

## 7. Context hygiene (tell the user)

Suggest, in one sentence, when it applies:

- `/compact` when the session is long and the remaining work builds on earlier results.
- `/new` when switching to an unrelated task, since old context is dead weight.
- Moving stable, repeated instructions into `AGENTS.md` (kept short) instead of re-explaining them each session.

## Self-check before each tool call

1. Is the answer already in context?
2. Can a narrower query or line range do the job?
3. Can this be batched with another call?
4. Will the output be bounded?
