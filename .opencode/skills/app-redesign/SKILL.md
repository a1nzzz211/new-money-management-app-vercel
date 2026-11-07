---
name: app-redesign
description: Use when planning or executing a visual or UX redesign of Ainzz's Planner — design tokens, typography, color, layout, navigation, page composition, or a system-wide polish pass. Runs audit, direction choice, tokens, primitives, shell, pages, and verification, and preserves business logic, Base UI, and bilingual copy.
---

# App Redesign

A redesign changes the design system, not the product. One approved direction, applied in stages. Money stays legible, behavior stays intact, `id`/`en` stay in sync.

## Read first

- `project-context` for routes, data, and helpers.
- `ui-ux-clean-theme` for the default visual language and accessibility rules.

`ui-ux-clean-theme` remains the day-to-day standard. This skill governs a system-level change. Once a direction is approved, it may override that skill's visual choices, but never its accessibility, interaction, or copy rules.

## Use this for

- Changing tokens, type scale, color roles, spacing, radius, elevation, or motion.
- Redesigning the shell or several pages.
- A whole-app polish pass.

Not for a single component fix; use `ui-ux-clean-theme` directly.

## Non-negotiables

- No changes to business logic, Supabase queries/RLS, server actions, validation, or data shape.
- Base UI only (`@base-ui/react`); no Radix, no `asChild`; links styled with `buttonVariants()`.
- Tokens live in `app/globals.css`; no raw hex or one-off colors in components.
- `<Money>` / `useCurrency()` for amounts; locale date helpers; no hardcoded `Rp`.
- Every user-facing string goes through `lib/i18n/dictionaries.ts` with `id` + `en`; user-entered names are never translated.
- No new dependency, font, or icon library without explicit approval.
- Do not edit `graphify-out/`.

## Workflow

### 0. Audit

Read `app/globals.css`, `components/ui/*`, `components/layout/*`, the pages in scope, charts, and forms. Capture the current state at 375/768/1280 in light and dark. List:

- token and hardcoded-color drift
- type, spacing, and radius inconsistencies
- hierarchy and density problems
- accessibility defects (contrast, focus, touch targets, overflow)
- bilingual or money-format gaps

Output a short audit. Do not propose a visual direction yet.

**Capturing screens:** run `npx next dev --port 3100` and use headless Chrome or Edge with remote debugging to set the signed-in session cookie and capture the six states. Test accounts live in `docs/api/.env` (`USER_A_*`); never print the secrets. Do not add Playwright or any other dependency for this. If a browser is unavailable, ask the owner for the screenshots and mark the visual pass as open; a code-level audit is not a substitute for seeing the page.

### 1. Brief and directions

Ask what must stay (brand red? dark mode? density?) and what success looks like. Then present 2–3 concrete directions, each with palette roles, type attitude, surfaces/elevation, layout change, motion, and risk. Recommend one. Wait for the user's pick before writing code.

Sensible defaults for this product:

- **A. Refine** — keep near-black + red `#ff2c33`; improve hierarchy, contrast, money typography, and density. Lowest risk.
- **B. Calm finance** — neutral blue/green status system, softer dark surface, red only for destructive/overdue. Trust-first; larger change.
- **C. Editorial mono** — near-monochrome, strong type scale, minimal color, data-first. Bold; riskier for status scanning.

Do not open with a hero, gradient, or glass direction. This is a dashboard, not a landing page.

### 2. Tokens

Edit `app/globals.css` only. Define semantic roles for light and dark: background, card, popover, muted, border, input, ring, primary, brand, positive, warning, negative, info, and chart series. Add the matching `@theme inline` mappings. Check 4.5:1 text contrast and 3:1 UI contrast in both themes. Keep one radius scale and one spacing scale; do not introduce a second system.

### 3. Primitives

Update `components/ui/*` once so every page inherits. Keep component APIs and behavior; change classes and tokens. Check button/input/select heights, focus rings, disabled states, dialogs, tables, tabs, badges, and progress.

### 4. Shell

`components/layout/dashboard-shell.tsx`, `topbar.tsx`, `sidebar-nav.tsx`, `site-footer.tsx`, and the page containers. Keep navigation, auth, notifications, the guide, and the mobile drawer working. Check safe areas.

### 5. Pages

One page per commit, in this order: dashboard → transaksi/histori → anggaran/tabungan/goals/hutang/pemasukan/kategori → analisis/pengaturan → login/landing/fitur.

For each page: before/after screenshots at 375/768/1280 in light and dark; preserve empty/loading/error states; keep dialogs and forms working; change copy only through the dictionary.

### 6. Verify

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Then check contrast, keyboard focus, reduced motion, horizontal overflow, table scroll, money alignment, both locales, dialogs at 375 px, and no behavior diff.

## Design principles

- Finance UI is a tool. Trust, legibility, and fast scanning beat decoration.
- One primary metric per view; money is the strongest element.
- Use one accent; status colors carry meaning — income green, expense/overdue red, warning amber, savings blue.
- Prefer neutrals, hairline borders, and one elevation tier over shadows everywhere.
- Type: page title `text-2xl sm:text-3xl` semibold; card title `text-sm`/`text-base` medium; body `text-sm`; secondary `text-xs`; money `tabular-nums`. Never body text below 12 px.
- Spacing: 4/8/12/16/24/32; page `gap-6`; cards `p-4`/`p-5`.
- Radius: `rounded-lg`/`rounded-xl`; reserve `rounded-2xl` for one focal surface.
- Motion: 150–200 ms, color/opacity only; respect `prefers-reduced-motion`.

## Avoid

Glassmorphism, gradient heroes, purple/blue AI gradients, glowing blobs, emoji icons, giant rounded cards, identical card walls, marketing slogans, decorative sparkles, new fonts for novelty, and animation for its own sake.

## Stop rules

- No code before the direction is picked.
- No page changes before tokens and primitives are coherent.
- If a change needs business logic or a new dependency, stop and ask.
- If a page's data or empty state does not fit the new layout, report it; do not invent data.

## Rationalizations

| Thought | Reality |
|---|---|
| "I'll just propose the final visual plan" | Directions are the user's call; present 2–3. |
| "It's only colors, skip the audit" | Token drift and contrast defects hide in the current theme. |
| "I'll update all pages at once" | One page per commit keeps regressions findable. |
| "The new layout needs a new query" | Business logic is out of scope; adapt the design. |
| "Hardcoded hex is faster" | Tokens are the redesign; raw hex recreates the problem. |
| "The copy can wait" | Missing `id`/`en` keys break the bilingual contract. |
