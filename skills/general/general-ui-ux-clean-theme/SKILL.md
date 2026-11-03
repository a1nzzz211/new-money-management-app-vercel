---
name: general-ui-ux-clean-theme
description: Use in any web project when building or restyling pages, forms, cards, dialogs, tables, charts, empty/loading/error states, or reviewing visual consistency. Enforces a restrained, professional, non-AI-looking interface.
---

# General UI/UX Clean Theme

Aim for a calm, deliberate product interface. Match the project's existing design system before introducing anything new.

## Principles

- Clarity over decoration: one primary action per surface, clear hierarchy.
- Consistency over novelty: reuse existing primitives, tokens, spacing, and icons.
- Restraint over effects: borders, whitespace, and alignment do most of the work.
- Accessibility is part of the design, not a later pass.

## Avoid AI-looking UI

Do not introduce:

- purple/blue gradient heroes, glowing blobs, glassmorphism, or generic SaaS gradients
- emojis in UI copy or text-made icons
- floating orbs, sparkles, decorative mesh backgrounds
- oversized rounded blobs or cards with no hierarchy
- excessive animation, hover movement, or fade-ins
- marketing slogans where a clear label belongs
- mixed icon libraries or inconsistent icon sizes
- excessive drop shadows, neon accents, or low-contrast pastel text

Prefer:

- one clear title, one short description, then the work surface
- neutral surfaces with one accent color
- normal borders, modest radii, and consistent shadows
- small icon controls with accessible labels
- real empty states with one useful action

## Design tokens

- Use the project's tokens for background, surface, text, muted text, border, primary, danger, warning, and success.
- Do not hardcode hex colors unless the project has no token for that role.
- Keep status colors semantic and consistent across the product.
- Use one type scale and one spacing scale.
- Use tabular numbers for money, metrics, and table totals.

## Layout and responsiveness

- Page container: vertical stack with consistent gap.
- Summary metrics: 2 columns on mobile, 3-4 on desktop.
- Content: 1 column on mobile, 2-3 on desktop.
- Verify roughly 375 px, 768 px, and 1280 px.
- Tables must scroll or collapse safely; dialogs must fit small screens.
- Keep touch targets at least 40-44 px.

## Interaction and accessibility

- Label every input and associate it with its control.
- Icon-only buttons need an accessible name and tooltip/title.
- Preserve visible focus rings.
- Show pending/disabled states during async work.
- Confirm destructive actions and explain the consequence.
- Provide empty, loading, and error states for every data surface.
- Loading skeletons should preserve the final layout.
- Error states need a short explanation and a recovery action.

## Motion

- Use motion to explain state changes, not to decorate.
- Keep durations short and respect reduced-motion preferences.
- Disable chart animation when data switches rapidly.

## Copy

- Use the product's language and tone consistently.
- Prefer concrete labels and specific guidance.
- No emojis, hype, or exclamation-heavy copy.
- Dialogs explain consequences, not just “Are you sure?”.
- Empty states say what is missing and what to do next.

## Charts and data

- Reuse the project's chart library and tooltip conventions.
- Use compact formatting for axes and full formatting for tooltips.
- Label units and currencies explicitly.
- Keep legends close to the chart and avoid color-only encoding.

## Review checklist

- [ ] Reuses existing primitives and tokens
- [ ] No hardcoded currency, dates, or brand colors
- [ ] Status colors and labels are consistent
- [ ] Empty, loading, and error states exist
- [ ] Keyboard and screen-reader labels present
- [ ] Responsive at 375/768/1280 px
- [ ] Copy is concise and product-specific
- [ ] No AI-style decoration or gradients
