---
name: clean-architecture
description: Use when adding routes, server actions, data helpers, validation, types, migrations, providers, or refactoring. Enforces the project's layered Next.js/Supabase architecture, naming, and revalidation conventions.
---

# Clean Architecture and Clean Code

Keep the existing layering. Prefer modifying the nearest relevant module over creating parallel patterns.

## Layers

- `app/`: routes, layouts, loading/error boundaries. Server Components by default.
- `components/`: UI. Feature folders (`transactions/`, `budgets/`, `goals/`, `debts/`, `settings/`, `layout/`). Shared primitives in `components/ui/`, cross-feature leaves in `components/shared/`.
- `components/providers/`: client-wide concerns such as theme and currency.
- `lib/data.ts`: typed read helpers and query scoping.
- `lib/actions/`: server actions and mutations (`"use server"`).
- `lib/validation.ts`: Zod schemas and shared input limits.
- `lib/analytics.ts`: pure aggregation/classification helpers.
- `lib/format.ts`: date and locale formatting.
- `lib/currency.ts`: pure currency metadata/conversion/formatting.
- `lib/currency-server.ts`: server-only cached rate fetch.
- `lib/budget-guard.ts`, `lib/savings-guard.ts`: domain guards; accept `locale` and format amounts with `formatMoney`.
- `lib/i18n/`: dictionaries, server locale helpers, action-error translation.
- `lib/supabase/`: clients and storage helpers.
- `supabase/migrations/`: ordered idempotent SQL.

## Next.js 16 rules

- Pages/layouts are async Server Components unless interaction requires `"use client"`.
- `params` and `searchParams` are Promises: `const params = await searchParams`.
- Server actions need `"use server"`; call `revalidatePath`/`revalidateFinance` after mutations.
- Call `redirect()` outside `try/catch`; revalidate before redirecting.
- Use `proxy.ts` for route protection, not legacy middleware.
- Base UI does not support `asChild`. Use `buttonVariants()` with `Link`, or `render` where the primitive supports it.
- Reset dialog form state with a keyed child, not synchronous `setState` in `useEffect`.

## Reads and writes

- Reads go through `lib/data.ts`; do not query Supabase directly from pages when a helper exists.
- Writes go through `lib/actions/*`; validate with Zod, derive identity from the session, and scope by `user_id`.
- Return the shared `ActionResult` shape; user-facing errors must respect the active locale (`getServerLocale()` / `toastError()`). Zod schemas carry Indonesian messages that `lib/i18n/action-errors.ts` translates.
- Use `revalidateFinance("transactions" | "budgets" | "goals" | "categories" | "debts" | "savings" | "incomes")` instead of ad-hoc path lists.
- Fetch independent data in parallel with `Promise.all`.
- Paginate collections and exports in 1,000-row chunks.

## Types

- Shared domain types live in `lib/types.ts`.
- Use the `Database` generic and explicit casts for custom projections, e.g. `(data as TransactionWithCategory[]) ?? []`.
- Do not duplicate schema shapes in components.
- Keep pure view-model types near the helper that produces them (e.g. `BudgetStatus`, `DebtTotals`).

## Migrations

- Name files `000N_description.sql`; use the next free number.
- Make them idempotent (`if not exists`, guarded `do $$`, `drop policy if exists`).
- Enable RLS and add per-user policies for every new table.
- Add indexes that match real queries.
- Use `on delete cascade` for owned rows and `on delete set null` only when history must survive.
- Document the migration in `TASK.md` and `README.md`.

## Currency and money

- Database storage is always IDR.
- Display conversion uses `CurrencyProvider`/`<Money>`/`useCurrency()`.
- Forms enter in the selected currency and convert with `toBase()` before calling an action.
- Never rewrite stored amounts when the display currency changes.
- Exports include the selected currency, the rate, and the IDR base value.

## Copy and formatting

- All user-facing copy comes from `lib/i18n/dictionaries.ts`; add the same key to both `id` and `en`.
- Server components: `getServerI18n()`; client components: `useI18n()`.
- Pass `locale` to `tanggal`, `tanggalPendek`, `namaBulan`, `namaBulanPendek`, `byCategory`, `buildAnalyticsSnapshot`, `debtDueLabel`, and export builders.
- Show action errors with `toastError(res.error)`; guards format their own amounts with the passed locale.
- Never translate user data: category, account, goal, or debt names.

## Code style

- TypeScript strict, `@/` imports, no `any` unless unavoidable.
- Small functions with one responsibility; extract shared logic instead of copying it.
- No comments that restate the code. Comment only non-obvious decisions.
- Follow existing naming: Indonesian route names, English code identifiers, copy from dictionaries.
- Keep edits narrow; do not reformat unrelated files.

## Definition of done

- [ ] Zod validation on every action input
- [ ] every query/mutation scoped by `user_id`
- [ ] revalidation covers all affected routes
- [ ] `id` + `en` copy and locale-aware formatting
- [ ] empty/loading/error states
- [ ] responsive at 375/768/1280 px
- [ ] `TASK.md` and `README.md` updated when needed
- [ ] `npx tsc --noEmit`, `npm test`, `npm run lint`, and `npm run build` pass
