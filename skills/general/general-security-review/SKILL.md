---
name: general-security-review
description: Use in any stack when reviewing or changing authentication, authorization, queries, APIs, file uploads, redirects, secrets, exports, or user input. Covers breaches, account hijack, IDOR, injection, XSS, CSRF, SSRF, secrets, and tenant isolation.
---

# General Security Review

Treat every endpoint, server action, job, and message handler as reachable by an attacker. UI checks are not security boundaries.

## Authentication and sessions

- Derive identity from a verified session, never from a client-supplied user id.
- Use short-lived access tokens and rotating refresh tokens where supported.
- Protect cookies with `HttpOnly`, `Secure`, `SameSite`, and a sensible path.
- Invalidate sessions on logout, password change, role change, and account deletion.
- Do not log tokens, session cookies, or full authorization headers.
- Verify the OAuth callback state and restrict redirect URIs.

## Authorization and IDOR

- Check authorization on every read and write, not just in the UI.
- Scope queries by the authenticated tenant/user, even when the database enforces policies.
- Verify referenced objects belong to the caller before linking or mutating them.
- Do not trust hidden fields, client route params, or object ids for ownership.
- Test with two users and two tenants after any policy or schema change.

## Input and output

- Validate input at the boundary with a schema or equivalent.
- Normalize dates, enums, ids, and numeric ranges; reject invalid values.
- Enforce length and size limits server-side.
- Parameterize database queries; never concatenate user input into SQL, NoSQL, shell, or template strings.
- Escape output for its context; avoid raw HTML injection and `dangerouslySetInnerHTML` equivalents.
- Validate redirect targets and external URLs; allow only trusted schemes and hosts.

## Common injection classes

- SQL/NoSQL: use parameterized queries or ORM bindings.
- Command: avoid shells; pass argument arrays and validate input.
- Template: do not render user content as templates.
- Header/log: strip CR/LF and control characters.
- CSV: guard cells beginning with `=`, `+`, `-`, or `@` against formula injection.
- XLSX: write through a library; never assemble XML by hand.
- Path traversal: normalize and confine paths to an allowed root.

## CSRF, SSRF, and request safety

- Mutations must not be performed by GET requests.
- Keep framework CSRF defenses enabled; verify origin for state-changing requests.
- Fetch external URLs only from an allowlist; block private/link-local/metadata addresses.
- Set timeouts on outbound requests and fail closed where security depends on them.

## Secrets and privileged access

- Secrets live in environment variables or a secret manager, never in git or client bundles.
- Never expose privileged keys through public-prefixed variables.
- Use least privilege; keep admin/service credentials server-only.
- Rotate any secret that is committed, logged, or shipped to a client.
- Grep the staged diff before committing.

## File uploads and storage

- Validate MIME type, extension, and size on the server.
- Store files outside the web root or in a private bucket.
- Scope object access to the owner/tenant.
- Use short-lived signed URLs; store paths, not permanent URLs.
- Never trust client-provided filenames for paths.

## Availability and data exposure

- Paginate large reads and exports; avoid unbounded queries.
- Rate-limit login, signup, search, and expensive endpoints.
- Return generic errors to clients; keep detailed errors in server logs.
- Avoid leaking whether an account, email, or resource exists.
- Minimize PII in logs, analytics, and error reports.

## Dependencies and configuration

- Run the ecosystem audit command after adding or upgrading dependencies.
- Avoid abandoned packages and unnecessary transitive weight.
- Disable debug mode and verbose errors in production.
- Set security headers: CSP, frame restrictions, content-type sniffing protection, referrer policy.

## Review output

Report as `severity — file:line — issue — fix`. If the issue is critical, stop and report before changing unrelated code.
