# Feature Labs + Command Palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a per-user Labs switch and the first experiment behind it, plus a test-case document for every released feature.

**Architecture:** A typed registry in `lib/features.ts` holds each feature's stage. Per-user opt-ins live in `profiles.features` (jsonb). One gate helper is used by server actions and the client provider. Usage and feedback land in `feature_events` (RLS, per user).

**Tech Stack:** Next.js 16 App Router, React 19, Supabase, Zod, Base UI, Vitest.

**Spec:** `C:\Users\Ainzz\.opencode\plan\2026-11-12-labs-lane2.md`

## Global Constraints

- Local first. No commit or push. `origin/main` auto-deploys.
- Verify with the local password login, then re-check the Google path before any release.
- Every visible string in `id` and `en`; no `;`, `—`, `–`.
- Actions start with `requireUser()` and scope by `user_id`.
- Server gate is authoritative. A client flag never authorizes a write.
- `@/` imports; Base UI has no `asChild`.

## Review Focus

- A lab toggled off must hide the UI and leave no dead keyboard listener.
- Unknown or retired keys already stored in jsonb must not enable anything.
- Palette keystrokes inside inputs, dialogs, and textareas must not open it.
- Toggling must survive reload and a second browser.
- Migration must be idempotent and safe to re-run.

---

### Task 1: Feature registry and gate

**Files:**
- Create: `lib/features.ts`
- Test: `tests/features.test.ts`

**Interfaces:**
- Produces: `FeatureStage`, `FeatureKey`, `FEATURES`, `FEATURE_KEYS`, `isFeatureKey(value): value is FeatureKey`, `resolveFeature(stage, enabled)`, `isFeatureEnabled(profile, key)`, `labsFeatures()`.

- [ ] Write failing tests for `resolveFeature` (released, retired, labs on/off, missing) and `isFeatureEnabled` (unknown key, labs true/false).
- [ ] Run `npm test -- tests/features.test.ts`, confirm failure.
- [ ] Implement `lib/features.ts`.
- [ ] Re-run, confirm pass.

### Task 2: Validation

**Files:**
- Modify: `lib/validation.ts`
- Test: `tests/validation.test.ts`

**Interfaces:**
- Produces: `featureToggleSchema` (`{key, enabled}`), `featureEventSchema` (`{key, kind, note?}`), types.

- [ ] Add failing tests: known key accepted, unknown key rejected, non-boolean rejected, note over 500 rejected.
- [ ] Run, confirm failure.
- [ ] Implement schemas using `FEATURE_KEYS`.
- [ ] Re-run, confirm pass.

### Task 3: Migration and types

**Files:**
- Create: `supabase/migrations/0018_feature_labs.sql`
- Modify: `lib/types.ts`

- [ ] Add `features` to `Profile`.
- [ ] Add `profiles.features` jsonb with object check, `feature_events` table, indexes, RLS.
- [ ] Note in the migration that it must be applied before the UI works.

### Task 4: Server actions

**Files:**
- Modify: `lib/actions/profile.ts`

**Interfaces:**
- Produces: `setFeatureFlag({key, enabled})`, `recordFeatureEvent({key, kind, note?})`, both `Promise<ActionResult>`.

- [ ] `setFeatureFlag`: require user, validate, reject non-labs keys, merge jsonb, insert `enabled`/`disabled` event, revalidate `/pengaturan` and `/`.
- [ ] `recordFeatureEvent`: require user, validate, delete opposite vote for vote kinds, insert.
- [ ] No rate limit; rows are user-scoped by RLS.

### Task 5: Client provider

**Files:**
- Create: `components/providers/feature-provider.tsx`
- Modify: `app/(dashboard)/layout.tsx`

- [ ] Provider takes `features`, exposes `useFeature(key)`.
- [ ] Missing provider returns false rather than throwing.
- [ ] Wrap the shell inside `I18nProvider`.

### Task 6: Labs card and entry points

**Files:**
- Create: `components/settings/labs-card.tsx`
- Modify: `app/(dashboard)/pengaturan/page.tsx`, `components/layout/profile-menu.tsx`, `lib/i18n/dictionaries.ts`

- [ ] Card lists `labsFeatures()` with a switch, description, and a Helpful vote once enabled.
- [ ] `#labs` in the settings section nav and the profile menu.
- [ ] Copy in both locales.

### Task 7: Command palette

**Files:**
- Create: `components/layout/command-palette.tsx`
- Modify: `components/layout/topbar.tsx`, `lib/i18n/dictionaries.ts`

- [ ] `Ctrl/Cmd+K` opens a Base UI dialog, gated by `useFeature("command_palette")`.
- [ ] Groups: pages from `NAV_ITEMS` plus Settings, and a record-transaction action.
- [ ] Arrow keys, Enter, Esc, focus, `role="combobox"`/`listbox`.
- [ ] Record one `used` event per session.
- [ ] Ignores keys when focus is in an input, textarea, select, contenteditable, or dialog.

### Task 8: Test-case docs

**Files:**
- Create: `docs/test-case/README.md`, `docs/test-case/labs.md`, `docs/test-case/command-palette.md`
- Modify: `TASK.md`

- [ ] Give each case an ID, preconditions, steps, expected result, locales, and the automated test it maps to.
- [ ] Add a `3.45` Labs section and a `3.46` palette section to `TASK.md`.

### Task 9: Skills

**Files:**
- Modify: `.opencode/skills/project-context/SKILL.md`, `AGENTS.md`

- [ ] Add the Labs-first rule and the local-first release rule, five lines total.

### Task 10: Verification

- [ ] `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`.
- [ ] Browser check: toggle on, reload, second browser, toggle off.
- [ ] Palette opens, filters, navigates, and stays closed while typing.
