---
name: security-review
description: Use when touching authentication, Supabase queries/RLS, server actions, file uploads, exports, environment variables, redirects, or any user input. Reviews breaches, account hijack, IDOR, injection, CSRF, XSS, CSV injection, secrets, and data isolation.
---

# Security Review

Treat every server action and route handler as a public endpoint. UI-only guards are not security boundaries.

## Authentication and sessions

- Use the per-request server client from `lib/supabase/server.ts`; never cache it.
- Resolve identity in server actions with `requireUser()` from `lib/actions/helpers.ts`.
- `proxy.ts` protects dashboard routes. Export APIs bypass the proxy by design and must return JSON `401` themselves.
- Never trust a client-provided `user_id`. Derive it from `auth.getUser()`.
- Account deletion is currently on hold. Do not re-enable the admin/service-role path without an explicit decision.

## Authorization and IDOR

- Scope every mutation with `.eq("user_id", user.id)` even when RLS also protects the row.
- Verify related objects belong to the caller before writing:
  - categories: `verifyCategoryKind()` for transaction/budget kind checks
  - goals: ownership and `status = 'active'` before contributions
  - debts: scope by `user_id` on settle/reopen/delete
- RLS must exist on every public table with per-user select/insert/update/delete policies.
- `monthly_summary` must remain `security_invoker = true`.
- Test cross-user reads and writes with two authenticated users after any RLS or schema change.

## Input validation

- Every server action parses with the matching Zod schema in `lib/validation.ts`.
- Normalize dates to `YYYY-MM-DD` and reject invalid/reversed ranges.
- Reject zero/negative amounts and enforce upper bounds.
- Trim text and enforce length limits server-side as well as in the UI.
- Validate enum values instead of casting arbitrary strings.

## Injection and output safety

- Never interpolate user input into raw SQL. Use Supabase/PostgREST query builders.
- Do not render user content with `dangerouslySetInnerHTML`.
- CSV: keep the formula-injection guard for cells starting with `=`, `+`, `-`, `@`.
- XLSX: write through the workbook library; do not build XML manually.
- Redirects: only redirect to trusted relative paths or the configured site URL after OAuth.

## CSRF and method safety

- Mutations belong in server actions or non-GET handlers; export routes are read-only GETs.
- Do not perform destructive work from a GET request.
- Keep Next.js server-action origin checks enabled; configure `allowedOrigins` only for a trusted proxy/CDN.

## Secrets and privileged clients

- Secrets live in `.env.local` and the hosting provider, never in git, logs, or `NEXT_PUBLIC_*`.
- `SUPABASE_SERVICE_ROLE_KEY` is required only for admin auth operations. It must stay in a `server-only` module such as `lib/supabase/admin.ts` and must never be imported by a client component.
- The service role bypasses RLS; use it only for the narrow admin operation and always scope the target user from the session.
- Before committing, grep the staged diff for keys, tokens, cookies, and signed URLs.

## Storage

- Keep the `avatars` bucket private.
- Enforce per-user folder RLS (`{auth.uid()}/*`).
- Validate MIME type and size on both client and server.
- Store object paths, not long-lived signed URLs.

## Availability and data volume

- Paginate reads and exports in 1,000-row chunks; do not rely on Supabase defaults.
- Keep external fetches (exchange rates) time-bounded with a fallback.
- Respect the Vercel 4.5 MB response cap for CSV/XLSX exports; cap ranges or stream if needed.

## Dependency checks

- Run `npm audit` after adding or upgrading dependencies.
- Prefer small, maintained packages. Do not add a package for something already available.
- Do not add a client dependency that pulls server-only APIs into the browser bundle.

## Review output

Report findings as `severity — file:line — issue — fix`. If a finding is critical, stop and report before changing unrelated code.
