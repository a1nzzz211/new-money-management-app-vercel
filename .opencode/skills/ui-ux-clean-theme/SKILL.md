---
name: ui-ux-clean-theme
description: Use when building or restyling pages, cards, dialogs, tables, charts, forms, empty/loading/error states, or reviewing visual consistency. Enforces the existing clean, restrained, non-AI-looking UI and accessibility standards.
---

# UI/UX Clean Theme

The app is a calm Indonesian personal-finance dashboard, not a marketing landing page. Match the existing visual language; do not invent a new one.

## Design rules

- Use the existing Base UI primitives in `components/ui/` before creating one-off components.
- Use theme tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border`, `primary`, `secondary`, `destructive`, `muted`.
- Cards use `shadow-xs`, `rounded-xl`/`rounded-lg`, and normal borders. Avoid heavy shadows.
- Use status colors consistently:
  - positive/income: emerald
  - warning/due soon: amber
  - negative/expense/overdue: red
  - savings/neutral info: blue or primary
- Category colors come from the database; do not replace them with a palette.
- Money uses `tabular-nums`. Use `<Money>` or `useCurrency()`; never hardcode `Rp` or call `rupiah()` in new UI.
- Dates use `tanggal()`, `tanggalPendek()`, or `namaBulan()`.

## Avoid AI-looking UI

Do not introduce:

- purple/blue gradient heroes, glowing blobs, glassmorphism, or generic SaaS gradients
- emojis in UI copy or icons made from text
- oversized rounded blobs, floating orbs, or decorative sparkles
- excessive animation, hover movement, or fade-ins beyond the existing page transition
- walls of identical cards with no hierarchy
- marketing slogans where a clear label belongs
- mixed icon libraries or random icon sizes

Prefer:

- one clear title, one short description, then the work surface
- restrained color, normal borders, whitespace, and alignment
- small icon controls with `title` and `sr-only` labels
- real empty states with one useful action

## Layout and responsiveness

- Page container: `flex flex-col gap-6`.
- Stat cards: `grid grid-cols-2 gap-3 sm:grid-cols-4`.
- Content grids: `grid gap-4 sm:grid-cols-2 xl:grid-cols-3`.
- Two-column dashboard rows: `grid gap-6 lg:grid-cols-7` with `lg:col-span-*`.
- Verify 375 px, 768 px, and 1280 px.
- Tables must scroll or collapse safely on mobile; dialogs must fit small screens.

## Interaction and accessibility

- Label every input with `<Label htmlFor>`.
- Icon-only buttons need `aria-label`/`title` and a `sr-only` label.
- Keep focus rings visible; do not remove `focus-visible:*`.
- Use `disabled` states during pending transitions.
- Destructive actions use a confirmation dialog and destructive styling.
- Empty/loading/error states exist for every route.
- Loading skeletons use `animate-pulse` and preserve the page shape.
- Error states use a short explanation and a “Coba Lagi” button.

## Copy

- UI copy is Bahasa Indonesia unless a task explicitly asks otherwise.
- Use sentence case, concise labels, and specific empty-state guidance.
- No emojis. No exclamation-heavy copy. No generic “Unlock your potential” style text.
- Dialogs explain the consequence, not just “Are you sure?”.

## Charts

- Reuse the existing Recharts conventions: 12 px axis labels, muted axis color, white tooltip card, existing radius/max bar sizes.
- Use `formatShort` for axes and `format` for tooltips.
- Disable animation when switching ranges or when the chart re-renders frequently.

## Review checklist

- [ ] Reuses existing primitives and classes
- [ ] No hardcoded currency or dates
- [ ] Status colors match the existing semantics
- [ ] Empty, loading, and error states present
- [ ] Keyboard and screen-reader labels present
- [ ] Responsive at 375/768/1280 px
- [ ] Copy is Indonesian and not AI-flavored
