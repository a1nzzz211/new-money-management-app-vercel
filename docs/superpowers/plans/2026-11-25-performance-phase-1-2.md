# Performance Phase 1 + 2

**Goal:** Remove the duplicate auth/profile and notification round trips, reuse month rows, fix the bill-date bug, and cut the client payload from the dictionary, recharts, and formatter construction.

**Spec:** `docs/performance-audit-2026-11-25.md`

**Constraints:** No commits or pushes. Keep `auth.getUser()` for authorization. React `cache()` is per request only. No `unstable_cache` on user data, no service role in client code, keep RLS and `user_id` scoping, keep the CSP and server-action origin checks.

## Tasks

1. Add request-scoped `getCurrentUser` / `getCurrentProfile`; use them in the dashboard layout, `getDashboardI18n`, and the pages that call `getProfile` again.
2. Add a fast dedupe check and bounded debt query to the notification sync.
3. Add a pure `incomeBaseFrom` helper with tests; use it on `/dashboard` and `/anggaran` instead of re-reading the month.
4. Fix `debtDueLabel(debt, locale)` to `debtDueLabel(debt, undefined, locale)`.
5. Cache `Intl.NumberFormat` in `lib/currency.ts` and `Intl.DateTimeFormat` in `lib/format.ts`.
6. Stop shipping both dictionaries: pass the server dictionary into `I18nProvider`, remove `getDictionary` from client components.
7. Replace the recharts trend chart with the existing SVG pattern; remove recharts and the dead pie chart.
8. Verify: `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`, and a warm route measurement.
