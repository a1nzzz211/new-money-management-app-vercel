---
name: general-clean-architecture
description: Use in any codebase when adding features, routes, services, data helpers, validation, migrations, or refactoring. Enforces clear boundaries, small modules, explicit validation, reusable patterns, and maintainable naming.
---

# General Clean Architecture

Prefer modifying the nearest relevant module over creating a parallel pattern. Keep the existing architecture unless the task explicitly requires a refactor.

## Boundaries

- Separate transport, application logic, domain rules, and persistence.
- Controllers/handlers validate input and call services; they do not contain business rules.
- Services orchestrate; pure domain helpers calculate.
- Repositories/data modules own queries and scoping.
- UI components render and handle interaction; they do not query directly.
- Shared cross-cutting concerns (auth, logging, config, formatting) live in dedicated modules.

## Naming and structure

- Use one name per concept across the codebase.
- Group by feature when the project already does; do not mix feature and layer folders arbitrarily.
- Keep file names descriptive and boring.
- Avoid catch-all `utils` modules for domain logic.
- Keep public exports narrow; do not expose internal helpers unnecessarily.

## Functions and modules

- One responsibility per function.
- Prefer pure functions for calculations, formatting, validation, and mapping.
- Keep functions short enough to read without scrolling.
- Return explicit result shapes for operations that can fail.
- Avoid hidden global state and request-scoped singletons.
- Do not duplicate logic; extract a helper after the second real use.

## Validation and errors

- Validate at system boundaries: HTTP, CLI, jobs, messages, forms.
- Use a schema or equivalent; normalize enums, dates, ids, and ranges.
- Reject invalid input early with a clear message.
- Do not leak internal errors, stack traces, or database details to clients.
- Use typed error/result shapes; avoid throwing for expected validation failures.

## Data access

- Scope every read/write by the authenticated user or tenant.
- Keep query builders in the data layer, not in UI components.
- Paginate unbounded collections.
- Fetch independent data in parallel where safe.
- Make transactions atomic for multi-step writes.
- Add indexes that match real query patterns.

## Configuration and dependencies

- Read configuration from one place; fail fast on missing required values.
- Keep secrets server-side and out of client bundles.
- Add a dependency only when the project does not already solve the problem.
- Prefer small, maintained packages; check transitive cost.
- Wrap external services behind a small adapter with timeouts and fallbacks.

## Tests and verification

- Test pure helpers and critical flows.
- Add regression tests for bug fixes when a test harness exists.
- Run the project's lint, typecheck, test, and build commands.
- For database changes, test migrations on a fresh database and verify isolation with two users/tenants.

## Refactoring rules

- Keep refactors focused and separate from behavior changes when practical.
- Preserve public behavior unless the task explicitly changes it.
- Remove dead code and unused exports touched by the change.
- Do not reformat unrelated files.

## Definition of done

- [ ] input validated at the boundary
- [ ] authorization and tenant scoping enforced
- [ ] new logic placed in the correct layer
- [ ] no duplicated pattern or helper
- [ ] errors are safe and useful
- [ ] tests/verification commands pass
- [ ] docs updated only where behavior changed
