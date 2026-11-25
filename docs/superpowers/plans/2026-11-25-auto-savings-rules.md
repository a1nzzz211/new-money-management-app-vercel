# Auto Savings Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add standing percentage savings rules to `/anggaran` and settle them automatically from received income.

**Architecture:** A `savings_rules` table stores one percentage per savings account. A `savings_rule_settlements` table records the target and amount settled per rule per month. A security-invoker RPC locks the rule and settlement row, recomputes the target from received income, and inserts one savings deposit for the gap. Pure allocation math lives in `lib/analytics.ts`; the server reconciliation lives in `lib/auto-savings.ts`; the plan UI lives in `/anggaran`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Supabase Postgres + RLS, Zod, Tailwind, Base UI, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-25-auto-savings-rules-design.md`

## Global Constraints

- Use `@/` imports. Server Components by default. `"use server"` for mutations. Zod input.
- Scope every query and mutation by `user_id` in addition to RLS.
- Money is IDR in `numeric(14,2)`. Render with `<Money>` or `useCurrency()`. Never hardcode a currency symbol.
- New user-visible feature starts in Labs (`auto_savings`). Gate every UI and data path with `isFeatureEnabled(profile, "auto_savings")`.
- Every user-facing string needs `id` and `en` dictionary keys. No semicolons and no em/en dashes in dictionary values.
- Account names are user data and are never translated.
- Deposits must pass `checkSavingsDeposit()` before any insert.
- The migration must be idempotent and applied after `0020`, to the dev/preview project only. Production waits for a release request.
- **Do not commit or push.** The repository requires an explicit release request. Each task ends with a checkpoint, not a git commit.
- Verify with `npx tsc --noEmit`, `npm test`, `npm run lint`, and `npm run build` at the end of the plan.

## Review Focus

1. **Only part of the income has arrived.** The row must show the full plan target and a separate actionable gap from received income. A click must never deposit less than its label. Tested in Task 1 and Task 10 step 5.
2. **A second income, a manual deposit, or a goal contribution already funded the account.** The next settlement must top up only the missing amount and never double-fund. Tested in Task 1 (`savingsFundedByCategory`, `savingsGap`) and Task 10 step 7.
3. **Income is edited down or deleted.** The rule must never withdraw or shrink a deposit. `savingsGap` returns 0 when funded is above target. Tested in Task 1 and Task 10 step 8.
4. **Paused rule, archived account, or lab off.** No target, no write, no button where it does not belong. Tested in Task 1 (allocation filter), Task 4 (gate), and Task 10 steps 10 and 14.
5. **Expense budgets plus savings rules exceed 100%.** The budget guard must block an increase and the page must show the over-allocation. Tested in Task 1 and Task 8.

---

### Task 1: Pure allocation math

**Files:**
- Modify: `lib/analytics.ts` (near `budgetAllocation`, around line 321)
- Modify: `tests/fixtures.ts`
- Create: `tests/auto-savings.test.ts`

**Interfaces:**
- Consumes: existing `BudgetWithCategory` and `TransactionWithCategory` types.
- Produces:
  - `savingsTarget(percent: number, income: number): number`
  - `savingsGap(target: number, funded: number): number`
  - `savingsFundedByCategory(txs): Record<string, number>`
  - `savingsAllocationForMonth(input: SavingsAllocationMonthInput): number`
  - `budgetAllocation(budgets, incomeBase, excludeBudgetId?, savingsAmount = 0)`

- [ ] **Step 1: Add the budget fixture**

In `tests/fixtures.ts`, add:

```ts
import type { BudgetWithCategory } from "@/lib/data";

export function makeBudget(
  overrides: Partial<BudgetWithCategory> = {},
): BudgetWithCategory {
  return {
    id: "budget-1",
    user_id: "user-1",
    category_id: "category-1",
    month: "2026-11-01",
    limit_mode: "fixed",
    limit_amount: 700_000,
    limit_percent: null,
    enforcement: null,
    created_at: "2026-11-01T00:00:00Z",
    category: null,
    ...overrides,
  };
}
```

- [ ] **Step 2: Write the failing tests**

Create `tests/auto-savings.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  budgetAllocation,
  savingsAllocationForMonth,
  savingsFundedByCategory,
  savingsGap,
  savingsTarget,
} from "@/lib/analytics";
import { makeBudget, makeTransaction } from "./fixtures";

describe("savingsTarget", () => {
  it("returns a whole-rupiah percentage of income", () => {
    expect(savingsTarget(20, 10_000_000)).toBe(2_000_000);
    expect(savingsTarget(10, 10_000_000)).toBe(1_000_000);
    expect(savingsTarget(33.33, 1_000_000)).toBe(333_300);
  });

  it("handles zero income, 100%, and a fraction", () => {
    expect(savingsTarget(20, 0)).toBe(0);
    expect(savingsTarget(100, 1_000_001)).toBe(1_000_001);
    expect(savingsTarget(2.5, 1_000_000)).toBe(25_000);
  });

  it("keeps the plan target above the actionable target when income is partial", () => {
    expect(savingsTarget(20, 10_000_000)).toBe(2_000_000);
    expect(savingsTarget(20, 6_000_000)).toBe(1_200_000);
  });
});

describe("savingsGap", () => {
  it("returns the missing amount", () => {
    expect(savingsGap(2_000_000, 1_200_000)).toBe(800_000);
  });

  it("never returns a negative gap", () => {
    expect(savingsGap(2_000_000, 2_500_000)).toBe(0);
  });
});

describe("savingsFundedByCategory", () => {
  it("counts deposits from every source and ignores withdrawals", () => {
    const funded = savingsFundedByCategory([
      makeTransaction({
        type: "savings",
        category_id: "cat-1",
        amount: 400_000,
        savings_flow: "deposit",
      }),
      makeTransaction({
        id: "transaction-2",
        type: "savings",
        category_id: "cat-1",
        amount: 600_000,
        savings_flow: null,
      }),
      makeTransaction({
        id: "transaction-3",
        type: "savings",
        category_id: "cat-1",
        amount: 200_000,
        savings_flow: "withdrawal",
      }),
      makeTransaction({
        id: "transaction-4",
        type: "savings",
        category_id: "cat-2",
        amount: 900_000,
        savings_flow: "deposit",
      }),
    ]);

    expect(funded).toEqual({ "cat-1": 1_000_000, "cat-2": 900_000 });
  });
});

describe("savingsAllocationForMonth", () => {
  const rules = [
    { percent: 20, is_active: true, account_archived: false },
    { percent: 10, is_active: true, account_archived: false },
    { percent: 5, is_active: false, account_archived: false },
    { percent: 7, is_active: true, account_archived: true },
  ];

  it("uses active, non-archived rules for the current month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-11",
        currentMonth: "2026-11",
        incomeBase: 10_000_000,
        rules,
        settlements: [],
      }),
    ).toBe(3_000_000);
  });

  it("uses active, non-archived rules for a future month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-12",
        currentMonth: "2026-11",
        incomeBase: 8_000_000,
        rules,
        settlements: [],
      }),
    ).toBe(2_400_000);
  });

  it("uses recorded settlement targets for a past month", () => {
    expect(
      savingsAllocationForMonth({
        month: "2026-10",
        currentMonth: "2026-11",
        incomeBase: 10_000_000,
        rules: [{ percent: 50, is_active: true, account_archived: false }],
        settlements: [
          { month: "2026-10", target_amount: 1_500_000 },
          { month: "2026-10", target_amount: 500_000 },
          { month: "2026-09", target_amount: 9_999_999 },
        ],
      }),
    ).toBe(2_000_000);
  });
});

describe("budgetAllocation with savings", () => {
  it("adds the savings amount to the allocation", () => {
    const allocation = budgetAllocation(
      [makeBudget({ limit_amount: 7_000_000 })],
      10_000_000,
      undefined,
      3_000_000,
    );

    expect(allocation.allocated).toBe(10_000_000);
    expect(allocation.remaining).toBe(0);
    expect(allocation.usedPct).toBe(1);
  });

  it("keeps the old behavior when no savings amount is passed", () => {
    const allocation = budgetAllocation(
      [makeBudget({ limit_amount: 7_000_000 })],
      10_000_000,
    );

    expect(allocation.allocated).toBe(7_000_000);
    expect(allocation.remaining).toBe(3_000_000);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run tests/auto-savings.test.ts`
Expected: FAIL because the new exports do not exist.

- [ ] **Step 4: Implement the helpers**

In `lib/analytics.ts`, add next to `budgetAllocation`:

```ts
export function savingsTarget(percent: number, income: number): number {
  return Math.round((Number(percent) / 100) * Math.max(Number(income), 0));
}

export function savingsGap(target: number, funded: number): number {
  return Math.max(Math.round(Number(target) - Number(funded)), 0);
}

export function savingsFundedByCategory(
  txs: Array<
    Pick<
      TransactionWithCategory,
      "type" | "savings_flow" | "category_id" | "amount"
    >
  >,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const tx of txs) {
    if (tx.type !== "savings" || !tx.category_id) continue;
    if (tx.savings_flow === "withdrawal") continue;
    totals[tx.category_id] =
      (totals[tx.category_id] ?? 0) + Number(tx.amount);
  }
  return totals;
}

export interface SavingsRuleAllocationInput {
  percent: number;
  is_active: boolean;
  account_archived: boolean;
}

export interface SavingsSettlementAllocationInput {
  month: string; // YYYY-MM
  target_amount: number;
}

export interface SavingsAllocationMonthInput {
  month: string; // YYYY-MM
  currentMonth: string; // YYYY-MM
  incomeBase: number;
  rules: SavingsRuleAllocationInput[];
  settlements: SavingsSettlementAllocationInput[];
}

export function savingsAllocationForMonth(
  input: SavingsAllocationMonthInput,
): number {
  if (input.month < input.currentMonth) {
    return input.settlements
      .filter((item) => item.month.slice(0, 7) === input.month)
      .reduce((sum, item) => sum + Number(item.target_amount), 0);
  }

  return input.rules
    .filter((rule) => rule.is_active && !rule.account_archived)
    .reduce(
      (sum, rule) => sum + savingsTarget(rule.percent, input.incomeBase),
      0,
    );
}
```

Change `budgetAllocation` to accept the optional savings amount:

```ts
export function budgetAllocation(
  budgets: BudgetWithCategory[],
  incomeBase: number,
  excludeBudgetId?: string,
  savingsAmount = 0,
): BudgetAllocation {
  const allocated =
    budgets.reduce(
      (sum, budget) =>
        budget.id === excludeBudgetId
          ? sum
          : sum + effectiveBudgetLimit(budget, incomeBase),
      0,
    ) + Math.max(Number(savingsAmount), 0);

  return {
    incomeBase,
    allocated,
    remaining: incomeBase - allocated,
    usedPct: incomeBase > 0 ? allocated / incomeBase : 0,
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run tests/auto-savings.test.ts`
Expected: PASS, 11 tests.

- [ ] **Step 6: Typecheck the touched files**

Run: `npx tsc --noEmit`
Expected: exit code 0.

- [ ] **Step 7: Checkpoint**

Stop for review. Do not commit.

---

### Task 2: Migration and database types

**Files:**
- Create: `supabase/migrations/0021_auto_savings.sql`
- Modify: `lib/types.ts`

**Interfaces:**
- Consumes: none.
- Produces: `savings_rules`, `savings_rule_settlements`, `settle_auto_savings(...)`, and the matching `Database` types.

- [ ] **Step 1: Create the migration**

Create `supabase/migrations/0021_auto_savings.sql` with:

```sql
-- ============================================================================
-- Ainzz's Planner - standing savings rules (2026-11-25)
--
-- One percentage rule per savings account, settled from received income.
-- The settlement table records the target and amount per rule per month so
-- retries and concurrent renders cannot double-post.
--
-- Idempotent: safe to run more than once. Apply after 0020.
-- ============================================================================
```

Add the two tables exactly as written in the spec section
`docs/superpowers/specs/2026-11-25-auto-savings-rules-design.md` under
`## Data model`. Then add:

```sql
alter table public.savings_rules enable row level security;
alter table public.savings_rule_settlements enable row level security;

create policy "savings_rules_select_own" on public.savings_rules
  for select using (auth.uid() = user_id);
create policy "savings_rules_insert_own" on public.savings_rules
  for insert with check (auth.uid() = user_id);
create policy "savings_rules_update_own" on public.savings_rules
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "savings_rules_delete_own" on public.savings_rules
  for delete using (auth.uid() = user_id);

create policy "savings_rule_settlements_select_own"
  on public.savings_rule_settlements
  for select using (auth.uid() = user_id);
create policy "savings_rule_settlements_insert_own"
  on public.savings_rule_settlements
  for insert with check (auth.uid() = user_id);
create policy "savings_rule_settlements_update_own"
  on public.savings_rule_settlements
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "savings_rule_settlements_delete_own"
  on public.savings_rule_settlements
  for delete using (auth.uid() = user_id);

drop trigger if exists savings_rules_set_updated_at
  on public.savings_rules;
create trigger savings_rules_set_updated_at
  before update on public.savings_rules
  for each row execute function public.set_updated_at();

drop trigger if exists savings_rule_settlements_set_updated_at
  on public.savings_rule_settlements;
create trigger savings_rule_settlements_set_updated_at
  before update on public.savings_rule_settlements
  for each row execute function public.set_updated_at();
```

Append the `settle_auto_savings` RPC, its grants, and the exact body from the
spec section `### RPC public.settle_auto_savings`. Keep the income cutoff
`and occurred_on <= p_occurred_on` and the whole-rupiah `round(...)`.

- [ ] **Step 2: Apply the migration to the dev/preview database**

Open the dev or preview Supabase project SQL editor. Run the whole file.
Do not run it on the production project.

Expected: no SQL errors. Re-run it once to confirm it is idempotent.

- [ ] **Step 3: Add the TypeScript types**

In `lib/types.ts`, add near the savings types:

```ts
export type SavingsRule = {
  id: string;
  user_id: string;
  account_id: string;
  percent: number;
  is_active: boolean;
  auto_deposit: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsRuleSettlement = {
  id: string;
  user_id: string;
  rule_id: string;
  month: string; // YYYY-MM-01
  target_amount: number;
  settled_amount: number;
  last_transaction_id: string | null;
  created_at: string;
  updated_at: string;
};
```

In the `Database` `Tables` map, add:

```ts
savings_rules: {
  Row: SavingsRule;
  Insert: Partial<SavingsRule>;
  Update: Partial<SavingsRule>;
  Relationships: [];
};
savings_rule_settlements: {
  Row: SavingsRuleSettlement;
  Insert: Partial<SavingsRuleSettlement>;
  Update: Partial<SavingsRuleSettlement>;
  Relationships: [];
};
```

In the `Database` `Functions` map, add:

```ts
settle_auto_savings: {
  Args: {
    p_rule_id: string;
    p_month: string;
    p_occurred_on: string;
    p_max_amount: number;
    p_description: string;
    p_manual?: boolean;
  };
  Returns: number;
};
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit code 0.

- [ ] **Step 5: Verify the database objects**

Run in the SQL editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('savings_rules', 'savings_rule_settlements');

select proname
from pg_proc
where proname = 'settle_auto_savings';
```

Expected: both table names and the function name.

- [ ] **Step 6: Checkpoint**

Stop for review. Do not commit.

---

### Task 3: Data helpers

**Files:**
- Modify: `lib/data.ts`
- Modify: `lib/types.ts` only if a helper needs an exported type (none expected)

**Interfaces:**
- Consumes: `savingsTarget` and `savingsAllocationForMonth` from Task 1; the tables and RPC from Task 2.
- Produces:
  - `SavingsRuleWithAccount`
  - `listSavingsRules(client): Promise<SavingsRuleWithAccount[]>`
  - `listSavingsRuleSettlements(client, month): Promise<SavingsRuleSettlement[]>`
  - `listAllSavingsRuleSettlements(client, userId): Promise<SavingsRuleSettlement[]>`
  - `getSavingsAccountDeposits(client, categoryId, month): Promise<number>`
  - `getReceivedIncome(client, month, asOf): Promise<number>`
  - `getSavingsAllocationForMonth(client, month, incomeBase, profile): Promise<number>` where `profile` is `FeatureSnapshot`

- [ ] **Step 1: Implement the helpers**

In `lib/data.ts`, import `isFeatureEnabled` and `type FeatureSnapshot` from
`@/lib/features`, `savingsAllocationForMonth` from `@/lib/analytics`, and the
new types. Add:

```ts
export type SavingsRuleWithAccount = SavingsRule & {
  account: Pick<
    SavingsAccount,
    "id" | "name" | "category_id" | "account_type" | "color" | "is_archived"
  >;
};

export async function listSavingsRules(
  client: Client,
): Promise<SavingsRuleWithAccount[]> {
  const { data } = await client
    .from("savings_rules")
    .select(
      "*, account:savings_accounts(id, name, category_id, account_type, color, is_archived)",
    )
    .order("created_at", { ascending: true });
  return (data as unknown as SavingsRuleWithAccount[]) ?? [];
}

export async function listSavingsRuleSettlements(
  client: Client,
  month: string,
): Promise<SavingsRuleSettlement[]> {
  const { data } = await client
    .from("savings_rule_settlements")
    .select("*")
    .eq("month", `${month}-01`);
  return (data as SavingsRuleSettlement[]) ?? [];
}

export async function listAllSavingsRuleSettlements(
  client: Client,
  userId: string,
): Promise<SavingsRuleSettlement[]> {
  return selectAllRows<SavingsRuleSettlement>(
    client,
    userId,
    "savings_rule_settlements",
    "month",
  );
}

export async function getSavingsAccountDeposits(
  client: Client,
  categoryId: string,
  month: string,
): Promise<number> {
  const { data } = await client
    .from("transactions")
    .select("amount")
    .eq("category_id", categoryId)
    .eq("type", "savings")
    .gte("occurred_on", awalBulan(month))
    .lte("occurred_on", akhirBulan(month))
    .or("savings_flow.is.null,savings_flow.neq.withdrawal");

  return ((data as Array<{ amount: number }> | null) ?? []).reduce(
    (sum, row) => sum + Number(row.amount),
    0,
  );
}

export async function getReceivedIncome(
  client: Client,
  month: string,
  asOf: string,
): Promise<number> {
  const totals = await getTransactionTotals(client, {
    from: awalBulan(month),
    to: asOf,
    type: "income",
  });
  return totals.income;
}

export async function getSavingsAllocationForMonth(
  client: Client,
  month: string,
  incomeBase: number,
  profile: FeatureSnapshot,
): Promise<number> {
  if (!isFeatureEnabled(profile, "auto_savings")) return 0;

  const [rules, settlements] = await Promise.all([
    listSavingsRules(client),
    month < bulanIni()
      ? listSavingsRuleSettlements(client, month)
      : Promise.resolve([] as SavingsRuleSettlement[]),
  ]);

  return savingsAllocationForMonth({
    month,
    currentMonth: bulanIni(),
    incomeBase,
    rules: rules.map((rule) => ({
      percent: rule.percent,
      is_active: rule.is_active,
      account_archived: rule.account.is_archived,
    })),
    settlements,
  });
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit code 0.

- [ ] **Step 3: Verify the joins against the dev database**

With an authenticated session, call the helper from a scratch server action or
inspect the SQL directly:

```sql
select r.id, r.percent, a.name, a.is_archived
from public.savings_rules r
join public.savings_accounts a on a.id = r.account_id
where r.user_id = auth.uid();
```

Expected: zero or more rows, and the join shape matches
`SavingsRuleWithAccount`.

- [ ] **Step 4: Checkpoint**

Stop for review. Do not commit.

---

### Task 4: Feature registry and Labs copy

**Files:**
- Modify: `lib/features.ts`
- Modify: `components/settings/labs-card.tsx`
- Modify: `lib/i18n/dictionaries.ts`
- Modify: `tests/features.test.ts`

**Interfaces:**
- Consumes: none.
- Produces: `auto_savings` as a Labs key and the `LAB_COPY` entry.

- [ ] **Step 1: Write the failing test**

In `tests/features.test.ts`, import `FEATURES` and add:

```ts
it("registers auto savings as a lab", () => {
  expect(FEATURES.auto_savings.stage).toBe("labs");
  expect(
    isFeatureEnabled({ features: { auto_savings: true } }, "auto_savings"),
  ).toBe(true);
  expect(isFeatureEnabled({ features: {} }, "auto_savings")).toBe(false);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/features.test.ts`
Expected: FAIL because `auto_savings` is not in the registry.

- [ ] **Step 3: Register the feature and add copy**

In `lib/features.ts`, add:

```ts
auto_savings: { stage: "labs" },
```

In `components/settings/labs-card.tsx`, add to `LAB_COPY`:

```ts
auto_savings: {
  title: "labsAutoSavingsTitle",
  description: "labsAutoSavingsDesc",
},
```

In `lib/i18n/dictionaries.ts`, add to both the `id` and `en` objects:

```ts
labsAutoSavingsTitle: "Alokasi tabungan otomatis",
labsAutoSavingsDesc:
  "Sisihkan persentase pemasukan ke rekening tabungan setiap bulan. Bisa dijeda kapan saja.",
```

```ts
labsAutoSavingsTitle: "Automatic savings allocation",
labsAutoSavingsDesc:
  "Set aside a percentage of income into savings accounts each month. Pause it anytime.",
```

- [ ] **Step 4: Run the test and typecheck**

Run: `npx vitest run tests/features.test.ts`
Expected: PASS.

Run: `npx tsc --noEmit`
Expected: exit code 0. The exhaustive `LAB_COPY` map is the guard.

- [ ] **Step 5: Checkpoint**

Stop for review. Do not commit.

---

### Task 5: Settlement helper

**Files:**
- Create: `lib/auto-savings.ts`
- Modify: `lib/i18n/dictionaries.ts` (one new label)

**Interfaces:**
- Consumes: `listSavingsRules`, `getReceivedIncome`, `getSavingsAccountDeposits` (Task 3); `savingsTarget`, `savingsGap`, `bulanIni`, `hariIni` (Task 1); `checkSavingsDeposit`; `isFeatureEnabled`.
- Produces:
  - `settleAutoSavings(supabase, month, profile: FeatureSnapshot): Promise<number>`
  - `settleSavingsRule(supabase, ruleId, profile: FeatureSnapshot): Promise<SettleSavingsRuleResult>`
  - `SettleSavingsRuleResult = { ok: true; amount: number } | { ok: false; error: string }`

- [ ] **Step 1: Add the deposit label**

In both dictionary objects, add:

```ts
savingsAutoDepositLabel: "Setoran otomatis",
```

```ts
savingsAutoDepositLabel: "Automatic deposit",
```

- [ ] **Step 2: Create the helper**

Create `lib/auto-savings.ts`:

```ts
import {
  getReceivedIncome,
  getSavingsAccountDeposits,
  listSavingsRules,
} from "@/lib/data";
import { savingsGap, savingsTarget } from "@/lib/analytics";
import { isFeatureEnabled, type FeatureSnapshot } from "@/lib/features";
import { bulanIni, hariIni } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getServerLocale } from "@/lib/i18n/server";
import { checkSavingsDeposit } from "@/lib/savings-guard";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type SettleSavingsRuleResult =
  | { ok: true; amount: number }
  | { ok: false; error: string };

export async function settleAutoSavings(
  supabase: Supabase,
  month: string,
  profile: FeatureSnapshot,
): Promise<number> {
  if (!isFeatureEnabled(profile, "auto_savings")) return 0;
  if (month !== bulanIni()) return 0;

  const rules = (await listSavingsRules(supabase)).filter(
    (rule) =>
      rule.is_active && rule.auto_deposit && !rule.account.is_archived,
  );
  if (rules.length === 0) return 0;

  const asOf = hariIni();
  const income = await getReceivedIncome(supabase, month, asOf);
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  let deposited = 0;

  for (const rule of rules) {
    const target = savingsTarget(rule.percent, income);
    const funded = await getSavingsAccountDeposits(
      supabase,
      rule.account.category_id,
      month,
    );
    const gap = savingsGap(target, funded);
    if (gap < 1) continue;

    const guard = await checkSavingsDeposit(
      supabase,
      asOf,
      gap,
      undefined,
      locale,
    );
    if (!guard.ok) break;

    const { data, error } = await supabase.rpc("settle_auto_savings", {
      p_rule_id: rule.id,
      p_month: `${month}-01`,
      p_occurred_on: asOf,
      p_max_amount: gap,
      p_description: `${t.savingsAutoDepositLabel}: ${rule.account.name}`,
      p_manual: false,
    });
    if (error) break;
    deposited += Number(data ?? 0);
  }

  return deposited;
}

export async function settleSavingsRule(
  supabase: Supabase,
  ruleId: string,
  profile: FeatureSnapshot,
): Promise<SettleSavingsRuleResult> {
  if (!isFeatureEnabled(profile, "auto_savings")) {
    return { ok: false, error: "Fitur belum aktif" };
  }

  const month = bulanIni();
  const rule = (await listSavingsRules(supabase)).find(
    (item) => item.id === ruleId,
  );
  if (!rule) {
    return { ok: false, error: "Aturan tabungan tidak ditemukan" };
  }
  if (!rule.is_active) {
    return { ok: false, error: "Aturan tabungan sedang dijeda" };
  }
  if (rule.account.is_archived) {
    return { ok: false, error: "Rekening tabungan diarsipkan" };
  }

  const asOf = hariIni();
  const income = await getReceivedIncome(supabase, month, asOf);
  const target = savingsTarget(rule.percent, income);
  const funded = await getSavingsAccountDeposits(
    supabase,
    rule.account.category_id,
    month,
  );
  const gap = savingsGap(target, funded);
  if (gap < 1) return { ok: true, amount: 0 };

  const locale = await getServerLocale();
  const guard = await checkSavingsDeposit(
    supabase,
    asOf,
    gap,
    undefined,
    locale,
  );
  if (!guard.ok) return { ok: false, error: guard.error };

  const t = getDictionary(locale);
  const { data, error } = await supabase.rpc("settle_auto_savings", {
    p_rule_id: rule.id,
    p_month: `${month}-01`,
    p_occurred_on: asOf,
    p_max_amount: gap,
    p_description: `${t.savingsAutoDepositLabel}: ${rule.account.name}`,
    p_manual: true,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true, amount: Number(data ?? 0) };
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit code 0.

- [ ] **Step 4: Verify the RPC from SQL**

As an authenticated user with one rule, call:

```sql
select public.settle_auto_savings(
  '<rule-id>',
  date_trunc('month', current_date)::date,
  current_date,
  1000000,
  'Setoran otomatis',
  true
);
```

Expected: a number between 0 and 1000000, one savings transaction for the
returned amount, and one settlement row with the same target. Call it twice
and confirm the second call returns 0.

- [ ] **Step 5: Checkpoint**

Stop for review. Do not commit.

---

### Task 6: Validation and rule actions

**Files:**
- Modify: `lib/validation.ts`
- Modify: `lib/actions/helpers.ts`
- Modify: `lib/i18n/action-errors.ts`
- Create: `lib/actions/savings-rules.ts`
- Modify: `tests/validation.test.ts`

**Interfaces:**
- Consumes: `settleSavingsRule` from Task 5; the data helpers from Task 3.
- Produces:
  - `savingsRuleSchema`, `SavingsRuleFormValues`
  - `createSavingsRule(values): Promise<ActionResult>`
  - `updateSavingsRule(id, values): Promise<ActionResult>`
  - `deleteSavingsRule(id): Promise<ActionResult>`
  - `setSavingsRuleActive(id, active): Promise<ActionResult>`
  - `SettleSavingsRuleActionResult = { ok: true; amount: number } | { ok: false; error: string }`
  - `settleSavingsRuleAction(id): Promise<SettleSavingsRuleActionResult>`

- [ ] **Step 1: Write the failing schema tests**

In `tests/validation.test.ts`, import `savingsRuleSchema` and add:

```ts
describe("savingsRuleSchema", () => {
  it("accepts a percentage and defaults automatic deposits on", () => {
    const result = savingsRuleSchema.safeParse({
      accountId: uuid,
      percent: "20",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.percent).toBe(20);
      expect(result.data.autoDeposit).toBe(true);
    }
  });

  it("rejects zero, above 100, and a malformed account", () => {
    expect(
      savingsRuleSchema.safeParse({ accountId: uuid, percent: 0 }).success,
    ).toBe(false);
    expect(
      savingsRuleSchema.safeParse({ accountId: uuid, percent: 100.01 }).success,
    ).toBe(false);
    expect(
      savingsRuleSchema.safeParse({
        accountId: "not-a-uuid",
        percent: 20,
      }).success,
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/validation.test.ts`
Expected: FAIL because `savingsRuleSchema` does not exist.

- [ ] **Step 3: Add the schema**

In `lib/validation.ts`, add:

```ts
export const savingsRuleSchema = z.object({
  accountId: z.string().uuid({ message: "Pilih rekening tabungan" }),
  percent: z.coerce
    .number({ message: "Persentase harus angka" })
    .gt(0, "Persentase harus lebih dari 0")
    .max(100, "Persentase maksimal 100"),
  autoDeposit: z.boolean().default(true),
});
export type SavingsRuleFormValues = z.infer<typeof savingsRuleSchema>;
```

- [ ] **Step 4: Run the schema test**

Run: `npx vitest run tests/validation.test.ts`
Expected: PASS.

- [ ] **Step 5: Add the revalidation scope**

In `lib/actions/helpers.ts`, add `"/anggaran"` to the `savings` path list.
The list becomes:

```ts
savings: [
  "/tabungan",
  "/transaksi",
  "/dashboard",
  "/anggaran",
  "/analisis",
  "/pengaturan",
  "/goals",
],
```

- [ ] **Step 6: Add the English error mappings**

In `lib/i18n/action-errors.ts`, add:

```ts
"Aturan tabungan tidak ditemukan": "Savings rule not found",
"Aturan tabungan sedang dijeda": "The savings rule is paused",
"Rekening sudah memiliki aturan tabungan":
  "This account already has a savings rule",
"Total alokasi tabungan tidak boleh lebih dari 100%":
  "Savings allocation cannot exceed 100%",
"Rekening tabungan diarsipkan": "The savings account is archived",
"Gagal memuat aturan tabungan": "Failed to load savings rules",
"Gagal menyimpan aturan tabungan": "Failed to save the savings rule",
"Persentase harus angka": "Percentage must be a number",
"Persentase harus lebih dari 0": "Percentage must be greater than 0",
"Persentase maksimal 100": "Percentage must be at most 100",
"Pilih rekening tabungan": "Choose a savings account",
```

- [ ] **Step 7: Create the actions**

Create `lib/actions/savings-rules.ts` with `"use server"` at the top.
All actions start with `requireUser()` and a profile gate:

```ts
const { data: profile } = await supabase
  .from("profiles")
  .select("*")
  .eq("id", user.id)
  .maybeSingle();

if (!isFeatureEnabled(profile, "auto_savings")) {
  return { ok: false, error: "Fitur belum aktif" };
}
```

`createSavingsRule(values)`:

1. Parse with `savingsRuleSchema`.
2. Gate and verify the account is owned, not archived:
   `.from("savings_accounts").select("id, name, category_id, is_archived").eq("id", values.accountId).eq("user_id", user.id).maybeSingle()`.
3. Fetch `listSavingsRules(supabase)` and reject when
   `sum(active percents) + values.percent > 100 + 0.01` with
   `"Total alokasi tabungan tidak boleh lebih dari 100%"`.
4. Insert into `savings_rules` with `user_id`, `account_id`, `percent`,
   `auto_deposit`, `.select("id").maybeSingle()`.
5. On `23505`, return `"Rekening sudah memiliki aturan tabungan"`. On a
   missing row, return `"Gagal menyimpan aturan tabungan"`.
6. If `autoDeposit` and the inserted id exists, call
   `settleRule(supabase, data.id, profile)`.
7. `revalidateFinance("savings", "budgets")` and return `{ ok: true }`.

`updateSavingsRule(id, values)`:

1. Parse.
2. Gate.
3. Fetch the rule scoped by `user_id`; return
   `"Aturan tabungan tidak ditemukan"` when missing.
4. Fetch all rules, sum the active percentages excluding this id, and apply
   the same cap. Ignore `accountId`; the account stays locked.
5. Update `percent` and `auto_deposit`.
6. If `autoDeposit`, settle this rule.
7. Revalidate and return.

`deleteSavingsRule(id)`: delete scoped by `user_id`, return not found when no
row, revalidate.

`setSavingsRuleActive(id, active)`: update scoped, settle when activating an
automatic rule, revalidate.

`settleSavingsRuleAction(id)`: fetch the profile, call the helper, revalidate
`savings` and `transactions`, and return `{ ok: true, amount }` or the error.
Export the action under the name `settleSavingsRuleAction` to avoid a name
clash with the helper import; import the helper as `settleRule`.

- [ ] **Step 8: Typecheck and run the validation suite**

Run: `npx tsc --noEmit`
Expected: exit code 0.

Run: `npx vitest run tests/validation.test.ts`
Expected: PASS.

- [ ] **Step 9: Checkpoint**

Stop for review. Do not commit.

---

### Task 7: `/anggaran` savings section

**Files:**
- Create: `components/budgets/savings-allocation.tsx`
- Create: `components/budgets/savings-rule-dialog.tsx`
- Modify: `app/(dashboard)/anggaran/page.tsx`
- Modify: `lib/i18n/dictionaries.ts`

**Interfaces:**
- Consumes: the data helpers from Task 3, the actions from Task 6, the math from Task 1.
- Produces: the visible `/anggaran` section and dialog.

- [ ] **Step 1: Add the copy**

Add these keys to both dictionaries. Keep the exact strings, no semicolons or
dashes:

```ts
savingsAllocationTitle: "Alokasi tabungan",
savingsAllocationDesc:
  "Persentase pemasukan yang disisihkan otomatis ke rekening tabungan.",
savingsAllocationTotal: "Total tabungan",
savingsAllocationOf: "dari pemasukan",
savingsAllocationOver:
  "Anggaran dan tabungan melebihi pemasukan bulan ini.",
savingsAllocationLink: "Atur alokasi tabungan di Anggaran",
savingsRuleAdd: "Tambah aturan",
savingsRuleAddTitle: "Tambah aturan tabungan",
savingsRuleAddDesc:
  "Pilih rekening dan persentase pemasukan yang disisihkan.",
savingsRuleEditTitle: "Ubah aturan tabungan",
savingsRuleEditDesc: "Atur persentase pemasukan untuk rekening ini.",
savingsRuleAccount: "Rekening",
savingsRulePercent: "Persentase pemasukan",
savingsRulePercentHint: "Antara 0,01% dan 100%.",
savingsRuleAuto: "Setor otomatis",
savingsRuleAutoHint: "Setoran dibuat saat pemasukan diterima.",
savingsRuleTarget: "Target",
savingsRuleFunded: "Tersimpan",
savingsRuleGap: "Sisa target",
savingsRuleActionGap: "Bisa disetor",
savingsRuleWaitingIncome:
  "Sebagian target menunggu pemasukan terjadwal.",
savingsRuleAutoBadge: "Otomatis",
savingsRulePausedBadge: "Dijeda",
savingsRuleArchivedAccount: "Rekening diarsipkan",
savingsRuleSettle: "Setor selisih",
savingsRuleSettleSuccess: "Setoran berhasil",
savingsRuleSettleNothing: "Tidak ada selisih untuk disetor",
savingsRulePause: "Jeda",
savingsRuleResume: "Aktifkan",
savingsRuleDeleteTitle: "Hapus aturan tabungan?",
savingsRuleDeleteDesc:
  "Setoran otomatis berhenti. Transaksi yang sudah tercatat tetap tersimpan.",
savingsRuleEmpty: "Belum ada aturan tabungan.",
savingsRuleEmptyDesc:
  "Tambahkan persentase untuk mulai menyisihkan pemasukan.",
savingsRuleNoAccounts: "Buat rekening tabungan terlebih dahulu.",
savingsRuleDuplicate: "Rekening ini sudah memiliki aturan.",
savingsRulePercentRange: "Persentase harus antara 0,01 dan 100.",
savingsRuleRemainingPercent: "Sisa persentase",
savingsRuleIncomePreview: "Persentase dari pemasukan bulan ini",
```

```ts
savingsAllocationTitle: "Savings allocation",
savingsAllocationDesc:
  "The percentage of income set aside automatically into savings accounts.",
savingsAllocationTotal: "Total savings",
savingsAllocationOf: "of income",
savingsAllocationOver:
  "Budgets and savings exceed this month's income.",
savingsAllocationLink: "Manage savings allocation in Budgets",
savingsRuleAdd: "Add rule",
savingsRuleAddTitle: "Add savings rule",
savingsRuleAddDesc:
  "Choose an account and the income percentage to set aside.",
savingsRuleEditTitle: "Edit savings rule",
savingsRuleEditDesc: "Set the income percentage for this account.",
savingsRuleAccount: "Account",
savingsRulePercent: "Income percentage",
savingsRulePercentHint: "Between 0.01% and 100%.",
savingsRuleAuto: "Automatic deposit",
savingsRuleAutoHint: "The deposit is created when income is received.",
savingsRuleTarget: "Target",
savingsRuleFunded: "Saved",
savingsRuleGap: "Remaining target",
savingsRuleActionGap: "Available to deposit",
savingsRuleWaitingIncome:
  "Part of the target is waiting for scheduled income.",
savingsRuleAutoBadge: "Automatic",
savingsRulePausedBadge: "Paused",
savingsRuleArchivedAccount: "Account archived",
savingsRuleSettle: "Deposit gap",
savingsRuleSettleSuccess: "Deposit recorded",
savingsRuleSettleNothing: "Nothing to deposit",
savingsRulePause: "Pause",
savingsRuleResume: "Resume",
savingsRuleDeleteTitle: "Delete savings rule?",
savingsRuleDeleteDesc:
  "Automatic deposits stop. Existing transactions stay.",
savingsRuleEmpty: "No savings rules yet.",
savingsRuleEmptyDesc:
  "Add a percentage to start setting aside income.",
savingsRuleNoAccounts: "Create a savings account first.",
savingsRuleDuplicate: "This account already has a rule.",
savingsRulePercentRange: "Percentage must be between 0.01 and 100.",
savingsRuleRemainingPercent: "Remaining percentage",
savingsRuleIncomePreview: "Percentage of this month's income",
```

- [ ] **Step 2: Define the row and section types**

In `components/budgets/savings-allocation.tsx`:

```ts
import type { SavingsRuleWithAccount } from "@/lib/data";
import type { SavingsAccount } from "@/lib/types";

export interface SavingsRuleRow {
  rule: SavingsRuleWithAccount;
  planTarget: number;
  funded: number;
  planGap: number;
  actionGap: number;
  canSettle: boolean;
  past: boolean;
}

interface SavingsAllocationProps {
  rows: SavingsRuleRow[];
  accounts: Array<Pick<SavingsAccount, "id" | "name" | "account_type" | "color">>;
  rules: SavingsRuleWithAccount[];
  incomeBase: number;
  savingsTotal: number;
  month: string;
  currentMonth: string;
}
```

- [ ] **Step 3: Build the section**

The component is a client component. Follow `BudgetList` and `SavingsList`
for patterns.

- Header: title, description, `savingsRuleAdd` button. Hide or disable the
  button when every active account already has a rule.
- Empty state when `rows.length === 0`: `savingsRuleEmpty` and
  `savingsRuleEmptyDesc`, plus `savingsRuleNoAccounts` with a link to
  `/tabungan` when `accounts.length === 0`.
- Each row:
  - account color dot, name, account type badge.
  - percent with `%`.
  - `savingsRuleTarget` with `<Money value={row.planTarget} />`.
  - `savingsRuleFunded` with `<Money value={row.funded} />`.
  - `savingsRuleGap` with `<Money value={row.planGap} />` when positive.
  - `savingsRuleActionGap` with `<Money value={row.actionGap} />` when
    `row.actionGap < row.planGap` and not past.
  - `savingsRuleWaitingIncome` when `row.actionGap < row.planGap` and not past.
  - `savingsRuleAutoBadge` or `savingsRulePausedBadge`.
  - `savingsRuleArchivedAccount` when `row.rule.account.is_archived`.
  - When the rule is paused or the account is archived, show a dash instead
    of the target and gap. The percent and the account stay visible.
  - Buttons: edit, pause or resume, delete, and `savingsRuleSettle` when
    `row.canSettle`.
- Footer: `savingsAllocationTotal` and
  `${Math.round((savingsTotal / incomeBase) * 100)}% ${t.savingsAllocationOf}`
  when `incomeBase > 0`.
- `savingsAllocationOver` in `text-warning` when
  `savingsTotal > incomeBase`.

Use `useTransition` for pause, delete, and settle. Use `toast` and
`toastError`. Call `settleSavingsRuleAction(row.rule.id)`. When
`amount > 0`, show `toast.success(t.savingsRuleSettleSuccess)` with
`useCurrency().format(amount)`. When `amount === 0`, show
`t.savingsRuleSettleNothing`.

- [ ] **Step 4: Build the dialog**

Create `components/budgets/savings-rule-dialog.tsx`:

```ts
interface SavingsRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Array<Pick<SavingsAccount, "id" | "name" | "account_type" | "color">>;
  rules: SavingsRuleWithAccount[];
  incomeBase: number;
  initialData?: SavingsRuleWithAccount | null;
}
```

Fields:

- Account select. On edit, show the account name and lock it. On create,
  show accounts that do not already have a rule.
- Percent `Input` `type="number"` `min={0.01}` `max={100}` `step="0.01"`.
- `Switch` for `autoDeposit`, default `true`.
- Preview: `t.savingsRuleIncomePreview` and
  `format(savingsTarget(parsedPercent, incomeBase))`.
- Remaining percentage: `100 - sum(active rules.percent)` excluding the
  edited rule.
- Show `savingsRulePercentRange` when out of range.
- `useSubmitGuard`; submit `createSavingsRule` or `updateSavingsRule`; toast
  success; close. The unique `(user_id, account_id)` constraint handles a
  double submit, so no request id is needed.
- Use `GuardedDialog` and the existing `Dialog` primitives.

- [ ] **Step 5: Wire the page**

In `app/(dashboard)/anggaran/page.tsx`, import the new fetches and helpers.
Move `getProfile` out of the existing `Promise.all` so the gate is known
before the savings reads. When the lab is on, fetch `listSavingsRules`,
`listSavingsAccounts`, and `listSavingsRuleSettlements(supabase, month)`.
When it is off, use empty arrays and skip the reads. Compute:

```ts
const currentMonth = bulanIni();
const past = month < currentMonth;
const fundedByCategory = savingsFundedByCategory(monthTxs);
const settlementByRule = new Map(
  settlements.map((item) => [item.rule_id, item]),
);
const rows: SavingsRuleRow[] = savingsRules.map((rule) => {
  const settlement = settlementByRule.get(rule.id);
  const planTarget = past
    ? Number(settlement?.target_amount ?? 0)
    : savingsTarget(rule.percent, income.base);
  const actionTarget = past
    ? planTarget
    : savingsTarget(rule.percent, income.actual);
  const funded = fundedByCategory[rule.account.category_id] ?? 0;
  const actionGap = past ? 0 : savingsGap(actionTarget, funded);

  return {
    rule,
    planTarget,
    funded,
    planGap: savingsGap(planTarget, funded),
    actionGap,
    canSettle:
      month === currentMonth &&
      rule.is_active &&
      !rule.account.is_archived &&
      actionGap >= 1,
    past,
  };
});

const savingsTotal = savingsAllocationForMonth({
  month,
  currentMonth,
  incomeBase: income.base,
  rules: savingsRules.map((rule) => ({
    percent: rule.percent,
    is_active: rule.is_active,
    account_archived: rule.account.is_archived,
  })),
  settlements,
});
```

Render `<SavingsAllocation ... />` between `BudgetOverview` and
`BudgetList` only when `isFeatureEnabled(profile, "auto_savings")`. Pass
active accounts without a rule as the dialog's eligible accounts.

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit code 0.

- [ ] **Step 7: Manual smoke without settlement**

Start `npx next dev -p 3100`, enable the lab in `/pengaturan#labs`, open
`/anggaran`, and:

1. Add a 20% rule for an account. Confirm the row shows the target from the
   income base and no error.
2. Edit it to 30%. Confirm the target updates.
3. Pause it. Confirm the target leaves the section total.
4. Delete it. Confirm the row disappears.
5. Open a past month. Confirm the row has no settle button.

- [ ] **Step 8: Checkpoint**

Stop for review. Do not commit.

---

### Task 8: Budget guard and allocation display

**Files:**
- Modify: `lib/budget-guard.ts`
- Modify: `components/budgets/budget-overview.tsx`
- Modify: `components/budgets/budget-list.tsx`
- Modify: `components/budgets/budget-dialog.tsx`
- Modify: `lib/i18n/dictionaries.ts`

**Interfaces:**
- Consumes: `getSavingsAllocationForMonth` (Task 3), `budgetAllocation` with `savingsAmount` (Task 1), the `savingsTotal` from Task 7.
- Produces: a combined allocation in the overview, dialog, and guard.

- [ ] **Step 1: Add the guard**

In `lib/budget-guard.ts`, inside `checkBudgetAllocation`, after fetching
`income` and `budgets`:

```ts
const { data: profile } = await supabase
  .from("profiles")
  .select("features")
  .eq("id", userId)
  .maybeSingle();

const savingsAmount = await getSavingsAllocationForMonth(
  supabase,
  month,
  income.base,
  profile,
);
const allocation = budgetAllocation(
  budgets,
  income.base,
  excludeBudgetId,
  savingsAmount,
);
```

Import `getSavingsAllocationForMonth` from `@/lib/data`.

Update the over-allocation message in both locale branches:

```ts
locale === "en"
  ? `Budgets and savings allocation exceed this month's income (${formatIdr(income.base, locale)}). Remaining allocation ${formatIdr(Math.max(allocation.remaining, 0), locale)}.`
  : `Anggaran dan alokasi tabungan melebihi pemasukan bulan ini (${formatIdr(income.base, locale)}). Sisa alokasi ${formatIdr(Math.max(allocation.remaining, 0), locale)}.`
```

- [ ] **Step 2: Thread the amount through the UI**

`BudgetOverviewProps` and `BudgetListProps` gain `savingsAmount: number`.
Pass it from the page.

In `BudgetOverview`, the allocation stat becomes:

```ts
const allocationPct =
  incomeBase > 0
    ? Math.round(((totalLimit + savingsAmount) / incomeBase) * 100)
    : null;
```

Add a footer line when `savingsAmount > 0`:

```tsx
<p className="text-[11px] text-muted-foreground">
  {t.savingsAllocatedNote}{" "}
  <span className="font-medium text-foreground">
    <Money value={savingsAmount} />
  </span>
</p>
```

In `BudgetList`, pass `savingsAmount` to `BudgetDialog`.

In `BudgetDialog`, add `savingsAmount` to the props and the allocation call:

```ts
const allocation = budgetAllocation(
  existingBudgets,
  incomeBase,
  initialData?.id,
  savingsAmount,
);
```

Add a muted line in the allocation box when `savingsAmount > 0`:

```tsx
<div className="flex items-center justify-between gap-2">
  <span className="text-muted-foreground">{t.savingsAllocatedBudgetLine}</span>
  <span className="font-medium tabular-nums text-foreground">
    {format(savingsAmount)}
  </span>
</div>
```

- [ ] **Step 3: Update the budget copy**

In both dictionaries, change `totalBudgetExceeds`:

```ts
totalBudgetExceeds: "Total anggaran dan tabungan melebihi pemasukan. Sisa alokasi",
```

```ts
totalBudgetExceeds:
  "Budgets and savings exceed income. Remaining allocation",
```

Add:

```ts
savingsAllocatedNote: "Termasuk alokasi tabungan",
savingsAllocatedBudgetLine: "Alokasi tabungan",
```

```ts
savingsAllocatedNote: "Includes savings allocation",
savingsAllocatedBudgetLine: "Savings allocation",
```

- [ ] **Step 4: Typecheck and test**

Run: `npx tsc --noEmit`
Expected: exit code 0.

Run: `npx vitest run tests/auto-savings.test.ts`
Expected: PASS.

- [ ] **Step 5: Manual check**

With a 70% expense budget and a 30% savings rule, adding a new 10% budget must
show the blocked message and disable save. Lowering the budget to 0% of the
new amount must allow saving. Confirm the overview shows 100% allocated.

- [ ] **Step 6: Checkpoint**

Stop for review. Do not commit.

---

### Task 9: Settlement triggers and `/tabungan` link

**Files:**
- Modify: `app/(dashboard)/anggaran/page.tsx`
- Modify: `app/(dashboard)/tabungan/page.tsx`
- Modify: `app/(dashboard)/dashboard/page.tsx`
- Modify: `lib/actions/transactions.ts`
- Modify: `lib/actions/incomes.ts`

**Interfaces:**
- Consumes: `settleAutoSavings` (Task 5), `isFeatureEnabled`, `getProfile`.
- Produces: the automatic deposits on the relevant render paths and after income writes.

- [ ] **Step 1: Settle on `/anggaran`**

Reuse the profile already fetched in Task 7. When `month === bulanIni()`,
run `ensureMonthlyIncomePosted`, then run `settleAutoSavings` when the lab is
on, then run the page's reads. Do not settle a past or future month.

- [ ] **Step 2: Settle on `/tabungan`**

Add `getProfile` to the page. After the existing
`ensureMonthlyIncomePosted(supabase, bulanIni())` and before the reads, call
`settleAutoSavings(supabase, bulanIni(), profile)` when the lab is on.

Add the link line under the existing deposit-limit paragraph:

```tsx
{labOn ? (
  <p className="text-xs text-muted-foreground">
    <Link href="/anggaran" className="font-medium text-foreground underline-offset-4 hover:underline">
      {t.savingsAllocationLink}
    </Link>
  </p>
) : null}
```

- [ ] **Step 3: Settle on `/dashboard`**

Move `getProfile` out of the `Promise.all`. After
`ensureMonthlyIncomePosted`, call `settleAutoSavings` when the lab is on, then
run the parallel reads without `getProfile` in the array. Reuse the profile
variable for the locale and budget mode.

- [ ] **Step 4: Settle after an income write**

In `lib/actions/transactions.ts`:

- In `createTransaction`, after an income insert succeeds, fetch the profile
  with `select("*")` and call `settleAutoSavings(supabase, occurredOn.slice(0, 7), profile)`.
- In `updateTransaction`, when the final type is `income`, do the same for
  `parsed.data.occurredOn.slice(0, 7)`.
- Add `"savings"` to the `revalidateFinance` call on those paths.

In `lib/actions/incomes.ts`, in `postMonthlyIncome`, after the RPC, fetch the
profile and call `settleAutoSavings(supabase, target, profile)`. Add
`"savings"` to the revalidation.

Do not settle in `deleteTransaction`; deleting income must never withdraw.

- [ ] **Step 5: Typecheck and test**

Run: `npx tsc --noEmit`
Expected: exit code 0.

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 6: Manual check**

1. Schedule and post 10,000,000 income. Open `/anggaran` and confirm the
   deposits appear without pressing anything.
2. Post a second 2,000,000 income. Confirm only the gap is added.
3. Edit the income down. Confirm no withdrawal.
4. Open `/tabungan` and confirm the automatic deposits are normal savings
   transactions and the link to `/anggaran` is present.

- [ ] **Step 7: Checkpoint**

Stop for review. Do not commit.

---

### Task 10: Export, docs, and final verification

**Files:**
- Modify: `app/api/export/data/route.ts`
- Create: `docs/test-case/auto-savings.md`
- Modify: `TASK.md`

**Interfaces:**
- Consumes: `listSavingsRules`, `listAllSavingsRuleSettlements` (Task 3).
- Produces: export coverage, the test-case script, and the roadmap entry.

- [ ] **Step 1: Include the new data in the JSON export**

In `app/api/export/data/route.ts`, add to the `Promise.all`:

```ts
listSavingsRules(supabase),
listAllSavingsRuleSettlements(supabase, user.id),
```

Add to the payload:

```ts
savings_rules: savingsRules,
savings_rule_settlements: savingsRuleSettlements,
```

- [ ] **Step 2: Verify prune coverage**

Run in the SQL editor as an authenticated user with a rule and a settlement:

```sql
select count(*) from public.savings_rules where user_id = auth.uid();
select count(*) from public.savings_rule_settlements where user_id = auth.uid();
select public.prune_financial_data();
select count(*) from public.savings_rules where user_id = auth.uid();
select count(*) from public.savings_rule_settlements where user_id = auth.uid();
```

Expected: the last two counts are 0 through the cascade. If they are not,
recreate `prune_financial_data()` in migration `0021` with explicit deletes.

- [ ] **Step 3: Write the test-case script**

Create `docs/test-case/auto-savings.md` with the manual steps from the spec
section `## Testing and verification`, in `id` and `en`, plus the RLS check.
Use the same table layout as the other files in `docs/test-case/`.

- [ ] **Step 4: Add the TASK.md entry**

Add a new section before `## 4. Coding Conventions & Guardrails`:

```markdown
### 3.46 Auto Savings Rules (2026-11-25)

**Status**: code complete, awaiting release request.

- Standing percentage rules in `/anggaran`, one per savings account.
- Automatic settlement from received income via `0021_auto_savings.sql`.
- Expense budgets and savings rules share one 100% allocation.
- Lab key `auto_savings`, off by default.
- Parked: named budget templates or loadouts. Revisit after real use. If
  built, start with expense-only templates and keep savings rules standing.
- Manual QA: `docs/test-case/auto-savings.md`.
```

- [ ] **Step 5: Run the full verification**

Run each command and confirm exit code 0:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

- [ ] **Step 6: English smoke test**

Start `npx next dev -p 3100`, sign in user A with the password grant from
`docs/api/.env`, set `profiles.locale = 'en'`, and fetch `/anggaran` with the
auth and `locale=en` cookies. Confirm there are no Indonesian UI markers in
the new section. Revert the profile locale afterwards.

- [ ] **Step 7: Checkpoint**

Stop for review. Do not commit or push. Report the verification output and
wait for a release request.

---

## Plan self-check

- Spec coverage: tables and RPC (Task 2), math (Task 1), data (Task 3), gate
  and Labs copy (Task 4), settlement (Task 5), actions and validation
  (Task 6), `/anggaran` UI (Task 7), allocation guard and overview (Task 8),
  triggers and `/tabungan` link (Task 9), export, prune, test case, and
  TASK.md (Task 10).
- Type names used across tasks: `SavingsRule`, `SavingsRuleSettlement`,
  `SavingsRuleWithAccount`, `SavingsRuleRow`, `SavingsRuleFormValues`,
  `SettleSavingsRuleResult`. They are defined once and reused.
- Review Focus inputs each have a unit test or a step in Task 10.
