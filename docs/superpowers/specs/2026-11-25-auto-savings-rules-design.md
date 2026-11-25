# Auto savings rules in /anggaran

Date: 2026-11-25
Status: approved 2026-11-25
Lab key: `auto_savings`

## Intent

The budgeting page currently plans only expenses. A user who thinks in
70/20/10 has no way to say that 20% belongs to an emergency fund and 10% to
a buffer, so the plan stops at the expense side and the savings side depends
on remembering a manual deposit.

This feature makes the monthly plan describe the whole income:

- Expense budgets take 70%.
- A standing rule sends 20% of received income to the emergency account.
- A second standing rule sends 10% to the buffer account.
- The three amounts share one 100% allocation, so a new expense budget
  cannot quietly push the plan past the income.

The rules live in `/anggaran`, because that page is the plan. `/tabungan`
stays the execution view: balances, deposits, withdrawals.

## Decisions already made

1. **Placement:** configuration and progress live in `/anggaran`. No new
   route, no new nav item.
2. **Shape:** standing rules, not monthly rows. Set a percentage once and it
   applies every month. A month without income produces a zero target, so a
   no-income month is naturally safe.
3. **Basis:** the plan target is `percent x income base`, the same base the
   expense budgets use (actual income plus scheduled income not posted yet).
   The automatic deposit uses **actual received income only**.
4. **Execution:** automatic by default, with a manual "deposit the gap"
   action for an active rule whose automatic deposits are off, or when a
   settlement was blocked by cash flow. A paused rule cannot write, and only
   the current month can be settled.
5. **Allocation:** expense budget limits and active savings rule targets
   count against the same 100% of the income base.
6. **Loadout presets are parked.** See the last section.

## Approaches considered

**A. Split each income transaction on arrival.** Every income write creates
its share of savings immediately. Closest to "deducted from income", but it
touches every income path, and editing or deleting an income needs matching
deposit adjustments.

**B. Monthly plan with one click.** Savings rows are month-scoped like
budgets, and the user confirms the plan. Predictable, but it re-introduces
the monthly setup the user wants to avoid, and auto deposit silently stops
when a month is not configured.

**C. Rules on the savings account.** Configuration on `/tabungan`, deposits
automatic. Keeps the feature on the execution page, which the user explicitly
did not want.

**D. Standing rules in `/anggaran`, settled from received income. Chosen.**
It puts the plan where the user thinks, avoids monthly setup, and separates
the plan from the ledger. The settlement is a reconciliation, so multiple
income sources and late income top up correctly.

**E. Budget loadouts (named presets you switch between).** Parked. It pulls
against standing rules: switching a loadout either changes the savings split
for every month or covers only the expense half. It also needs
replace-or-merge decisions on existing months. Revisit after real use; a
cheaper "copy last month" action covers most of the pain.

## Goals

- A user can allocate 70/20/10 in `/anggaran` and see one coherent total.
- Received income automatically funds the savings rules that are set to
  automatic.
- A manual deposit, a goal contribution, or an earlier automatic deposit
  counts toward the same monthly target, so an account is not funded twice.
- Pausing a rule, archiving an account, or turning the lab off stops future
  deposits without rewriting history.
- Everything is bilingual and scoped to the signed-in user.

## Non-goals

- No real bank transfer. An automatic deposit is a savings transaction in
  the ledger.
- No fixed-amount savings rules in this slice. Percent only.
- No savings goal as a rule target. Goals are funded through their account.
- No per-month override of a rule. Changing a rule changes the current and
  future months; past settlement targets stay stored.
- No catch-up deposits for months before the rule existed, and no manual
  settlement of a past month. Past months are read-only.
- No automatic withdrawal when income is edited down or deleted.
- No cron or service-role job. Settlement runs on render and after income
  writes, matching how recurring income already posts.
- No notifications for pending settlements in this slice.
- No guide tour. Lab copy and the page itself explain it.

## Anti-goals

- Never create a deposit that exceeds the month's net cash flow.
- Never withdraw money or delete a deposit because an income was edited.
- Never double-post the same rule for the same month.
- Never let the allocation guard hide an over-100% plan.
- Never let a rule write anything when the lab is off.

## Constraints

- Next.js 16 App Router, server components by default, `"use server"`
  actions, Zod input, `@/` imports.
- Every read and write scoped by `user_id`; RLS on both new tables.
- Money stored in IDR as `numeric(14,2)`; display through `<Money>` or
  `useCurrency()`. Percentages stored as `numeric(5,2)`.
- New user-visible feature starts in Labs (`lib/features.ts`,
  `components/settings/labs-card.tsx`).
- Copy in `id` and `en`, no semicolons or em/en dashes in dictionary values
  (Vitest enforces this).
- Deposits must satisfy `checkSavingsDeposit()` in `lib/savings-guard.ts`,
  the same guard used by manual deposits and goal contributions.
- No commit or push without an explicit release request.

## Data model

### `public.savings_rules`

One row per savings account. Percent of the month's income.

```sql
create table if not exists public.savings_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null
    references public.savings_accounts (id) on delete cascade,
  percent numeric(5,2) not null check (percent > 0 and percent <= 100),
  is_active boolean not null default true,
  auto_deposit boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, account_id)
);

create index if not exists savings_rules_user_active_idx
  on public.savings_rules (user_id, is_active);
```

- `is_active = false` pauses the rule completely: no target in the
  allocation and no settlement.
- `auto_deposit = false` keeps the target in the allocation but only the
  manual action can deposit.
- Archiving the account is handled at read time. The rule stays, the
  settlement skips archived accounts, and the UI marks the row as paused.
- RLS: select, insert, update, delete for `auth.uid() = user_id`, with the
  same `with check` clause. The server action also verifies that the account
  belongs to the user and is not archived.
- `updated_at` trigger uses the existing `public.set_updated_at()`.

### `public.savings_rule_settlements`

One row per rule per month. Stores the settled target and the amount created
through this rule, so retries and concurrent renders cannot double-post. The
table records automatic and manual settlements. The row is created only when
a settlement run happens, so a month the user never opened has no row.

```sql
create table if not exists public.savings_rule_settlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  rule_id uuid not null
    references public.savings_rules (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  target_amount numeric(14,2) not null default 0,
  settled_amount numeric(14,2) not null default 0,
  last_transaction_id uuid
    references public.transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, rule_id, month)
);

create index if not exists savings_rule_settlements_user_month_idx
  on public.savings_rule_settlements (user_id, month);
```

- `target_amount` is the last settled target for that month. Past months
  read this value instead of recomputing from the current percentage.
- `settled_amount` is the amount created through this rule, automatic or
  manual. It is audit data. The next deposit is decided from `target_amount`
  minus every deposit into the account that month, not from this column.
- Deleting a rule cascades its settlement rows. The savings transactions
  stay, but the stored past target disappears. This is deliberate: a rule
  the user removed should not keep shaping past allocation.
- RLS and updated_at trigger as above.

### RPC `public.settle_auto_savings`

Security invoker, one transaction. No `request_id` is needed because the
ledger row and the funded total make the operation idempotent. `p_manual`
allows an active rule with automatic deposits off to be settled from the
button. It never bypasses `is_active`, so a paused rule cannot write.

The current-month rule is enforced in the server action, not in SQL, because
the database does not know the app timezone (`Asia/Jakarta` by default). A
direct RPC call is still limited by RLS to the caller's own rows.

```sql
create or replace function public.settle_auto_savings(
  p_rule_id uuid,
  p_month date,
  p_occurred_on date,
  p_max_amount numeric,
  p_description text,
  p_manual boolean default false
)
returns numeric
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_rule public.savings_rules%rowtype;
  v_account public.savings_accounts%rowtype;
  v_month date := date_trunc('month', p_month)::date;
  v_income numeric;
  v_funded numeric;
  v_target numeric;
  v_entry public.savings_rule_settlements%rowtype;
  v_amount numeric;
  v_transaction uuid;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_occurred_on < v_month
     or p_occurred_on >= (v_month + interval '1 month') then
    raise exception 'Tanggal setoran di luar bulan yang dipilih';
  end if;

  select * into v_rule
  from public.savings_rules
  where id = p_rule_id and user_id = v_uid
  for update;

  if not found
     or not v_rule.is_active
     or (not v_rule.auto_deposit and not p_manual) then
    return 0;
  end if;

  select * into v_account
  from public.savings_accounts
  where id = v_rule.account_id
    and user_id = v_uid
    and not is_archived;

  if not found then
    return 0;
  end if;

  insert into public.savings_rule_settlements (user_id, rule_id, month)
  values (v_uid, p_rule_id, v_month)
  on conflict (user_id, rule_id, month) do nothing;

  select * into v_entry
  from public.savings_rule_settlements
  where user_id = v_uid and rule_id = p_rule_id and month = v_month
  for update;

  select coalesce(sum(amount), 0) into v_income
  from public.transactions
  where user_id = v_uid
    and type = 'income'
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month')
    and occurred_on <= p_occurred_on;

  select coalesce(sum(amount), 0) into v_funded
  from public.transactions
  where user_id = v_uid
    and type = 'savings'
    and category_id = v_account.category_id
    and (savings_flow is null or savings_flow <> 'withdrawal')
    and occurred_on >= v_month
    and occurred_on < (v_month + interval '1 month');

  -- Stored money is IDR, so round to whole rupiah and never create
  -- sub-rupiah gaps that the UI cannot show.
  v_target := round(v_income * v_rule.percent / 100);

  v_amount := least(
    greatest(v_target - v_funded, 0),
    greatest(coalesce(p_max_amount, 0), 0)
  );

  if v_amount <= 0 then
    update public.savings_rule_settlements
    set target_amount = v_target
    where id = v_entry.id;
    return 0;
  end if;

  insert into public.transactions (
    user_id, category_id, type, amount, description, occurred_on, savings_flow
  )
  values (
    v_uid,
    v_account.category_id,
    'savings',
    v_amount,
    coalesce(nullif(trim(p_description), ''), 'Setoran otomatis'),
    p_occurred_on,
    'deposit'
  )
  returning id into v_transaction;

  update public.savings_rule_settlements
  set target_amount = v_target,
      settled_amount = settled_amount + v_amount,
      last_transaction_id = v_transaction
  where id = v_entry.id;

  return v_amount;
end;
$$;

revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) from public;
revoke all on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) from anon;
grant execute on function public.settle_auto_savings(
  uuid, date, date, numeric, text, boolean
) to authenticated;
```

Why the pieces:

- The rule row is locked first, then the ledger row, so two concurrent
  renders serialize. The second one sees the first deposit in `v_funded`.
- Income is summed from `type = 'income'` only. Debt proceeds are not
  income and must not trigger savings. The sum stops at `p_occurred_on`, so a
  future-dated income does not create a deposit before its date.
- Funded counts every deposit into the account for the month, from any
  source: manual deposit, goal contribution, or an earlier automatic one. A
  deposit dated later in the month is already recorded, so it counts too and
  cannot be funded twice. Withdrawals are ignored on purpose. A withdrawal
  should not cause the rule to quietly refill the account.
- `p_max_amount` is the cash-flow-safe amount computed by the server action.
  The RPC clamps again under the lock, so a concurrent manual deposit can
  only reduce the automatic amount, never exceed the target.
- `p_description` is localized by the caller, for example
  "Setoran otomatis: Dana Darurat" or "Automatic deposit: Emergency fund".
  The fallback keeps the function usable from SQL.

## Allocation math

Pure helpers in `lib/analytics.ts`:

```ts
savingsTarget(percent, incomeBase) =
  Math.round((percent / 100) * incomeBase)

savingsAllocation(rules, incomeBase) =
  sum(savingsTarget(rule.percent, incomeBase) for active rules)

budgetAllocation(budgets, incomeBase, excludeBudgetId, savingsAmount = 0) =
  { allocated: budgetLimits + savingsAmount, remaining, usedPct }
```

The target is rounded to whole rupiah, because the database money is IDR. This
prevents sub-rupiah gaps that the UI cannot display. The `savingsAmount`
argument defaults to `0`, so existing callers keep their behavior.

Rules:

- The sum of active rule percentages cannot exceed 100. The rule action
  rejects anything above it, and the dialog preview shows the remaining
  percentage.
- Creating or updating an expense budget is blocked when
  `expense limits + savings allocation` would exceed the income base, with
  the same "reduce the limit" message style as today. The message must name
  both sides, for example "Anggaran dan alokasi tabungan melebihi pemasukan
  bulan ini".
- Creating or editing a savings rule is **not** blocked by the current
  month's expense budgets. Standing rules must survive a heavy month. If the
  current month goes over 100%, the page shows an over-allocation warning.
  Blocking a standing rule because of one month's budgets would make the
  plan impossible to fix from the other direction.
- When the lab is off, active rules are ignored by the budget guard and the
  overview, so turning the lab off restores the previous behavior without a
  data migration.

### Which savings amount a month uses

One helper, `savingsAllocationForMonth(supabase, month, incomeBase, profile)`,
feeds both the overview and `checkBudgetAllocation`, so the preview and the
server guard cannot disagree. The overview already has the profile. The
budget guard reads `profiles.features` once on a budget write for the gate.

- Current month and future months: active rules whose account is not
  archived, multiplied by that month's income base.
- Past months: the sum of `target_amount` in `savings_rule_settlements` for
  that month. The current percentages are not applied retroactively. A rule
  created after that month has no settlement row, so it cannot block an old
  budget.
- Lab off: zero.
- Deleting a rule removes its settlement rows, so its past target no longer
  counts. The savings transactions stay in the ledger.

This means editing a rule's percentage changes the plan for the current and
future months only, while a past month keeps the target that was settled at
the time. Editing a past budget can still be blocked by that recorded
target, which is the plan that was in force.

## Settlement

### Server helper

`lib/auto-savings.ts` exports:

- `settleAutoSavings(supabase, month, profile)` for the current month, every
  active rule with automatic deposits on.
- `settleSavingsRule(supabase, ruleId, profile)` for the manual button. It
  takes no month. It settles the current month only, requires `is_active`,
  and passes `p_manual = true` so an active rule with `auto_deposit` off can
  run.

Algorithm for the automatic helper, sequential per rule in `created_at`
order:

1. Return immediately when the profile does not have `auto_savings`, when
   the month is not the current app month, or when there are no active
   automatic rules.
2. Read the month's received income once, meaning income dated on or before
   `hariIni()` (`getTransactionTotals` with `from`, `to`, and `type`).
3. For each active rule with `auto_deposit` on whose account is not
   archived:
   - `target = savingsTarget(percent, actualIncome)`.
   - `funded = sum of deposits into that account this month`.
   - `gap = target - funded`. Skip when `gap < 1`.
   - Run `checkSavingsDeposit(supabase, hariIni(), gap, undefined, locale)`.
     On failure, stop processing further rules and leave the gap pending.
   - Call `settle_auto_savings` with the guarded gap, the localized
     description, and `p_manual = false`. The RPC re-checks and inserts.
4. Return the total written.

The manual helper runs the same gap and guard steps for one rule, passes
`p_manual = true`, and returns a result the row can show:

- `{ ok: true, amount }` when it deposited.
- `{ ok: true, amount: 0 }` when there was nothing to deposit.
- `{ ok: false, error }` when the guard blocked it or the rule is paused.

A paused rule is rejected before any RPC call. A past or future month is
rejected by the action. The row hides the button in both cases.

Sequential is deliberate. The guard reads the month's totals, so rule two
must run after rule one's deposit is written.

During a page render the helper must not call `revalidatePath`. It runs before
the page's reads, so the current render already sees the new deposits, the
same way `/transaksi` re-reads after recurring income posts. Server actions
call `revalidateFinance("savings", "transactions")` after the helper returns.

The guard stays in TypeScript so the behavior and copy match manual deposits.
The RPC's rule and settlement locks cover the double-post risk that remains.

### Triggers

- Page render, before the page's data reads:
  - `/anggaran`: only when the selected month is the current month. Call
    `ensureMonthlyIncomePosted(currentMonth)` first, then settle. Viewing a
    past or future month changes nothing.
  - `/tabungan` and `/dashboard`: after their existing
    `ensureMonthlyIncomePosted` call, before the reads.
- After an income write in `lib/actions/transactions.ts`: create or update
  an `income` transaction.
- After manual and scheduled income posting in `lib/actions/incomes.ts`.
- After creating or editing a rule with `auto_deposit` on, for the current
  month, so a newly configured percentage settles on the next render.

`/transaksi` does not need a page-level call for manual income creation
because its action settles. Recurring income posted during its render is
settled on the next `/dashboard`, `/anggaran`, or `/tabungan` visit. The other
pages keep navigation fast by not running the helper, matching the existing
decision to keep recurring-income posting where it matters.

### Plan target, actionable target, and the gap

Three numbers, kept distinct so a button never silently underdeposits:

- `planTarget = savingsTarget(percent, incomeBase)`. This is what the
  allocation counts and what the row labels "Target".
- `actionTarget = savingsTarget(percent, actualIncome)`. `actualIncome` means
  income dated on or before today. This is what can be funded from money that
  has arrived.
- `funded` = every deposit into the account this month.

The account balance is irrelevant to the target. A 50,000,000 balance built
over previous months does not change a 20% rule. Only this month's income and
this month's deposits matter.

`planGap = max(planTarget - funded, 0)` shows how far the month still is from
the plan. `actionGap = max(actionTarget - funded, 0)` is the amount the
button offers and the amount the automatic settlement uses.

When the two targets differ, the row shows a muted "waiting for scheduled
income" note next to the plan gap, and the button label uses `actionGap`.
Clicking it can therefore never deposit less than the label says.

The automatic settlement always uses `actionTarget`. A later income raises it
and the next settlement tops up to the plan. A bonus or a one-off income
counts, because the rule is a percentage of everything received.

## UI

### `/anggaran`

A new section under the overview, before or after the expense list (builder's
layout call, but keep it adjacent to the allocation summary):

```
Alokasi tabungan                          [Tambah aturan]
30% dari pemasukan disisihkan otomatis

Dana Darurat   bank   20%   Target 2.000.000   Tersimpan 2.000.000   [⋯]
Buffer         bank   10%   Target 1.000.000   Tersimpan   400.000
                            Bisa disetor 200.000                     [Setor 200.000]

Anggaran 70% · Tabungan 30% · Total 100% dari 10.000.000
```

The example has a 10.000.000 income base but only 6.000.000 received, so the
Buffer plan target is 1.000.000 and the actionable gap is 200.000.

Row contents:

- Account color, name, account type badge.
- Percent, or a dash for an archived account.
- Target (`planTarget`), funded this month, and the plan gap when positive.
- When `actionGap` is smaller than the plan gap, a muted "Bisa disetor" line
  and a "waiting for scheduled income" note.
- Automatic badge or "Paused" badge.
- Actions: edit, pause or resume, delete. Use the existing dialog and
  `AlertDialog` patterns.
- For the current month only, an active rule with `actionGap > 0` shows
  "Setor selisih". The label uses `actionGap`, never the plan gap. It calls
  the one-click action and reports the localized guard error through
  `toastError`. A paused rule, an archived account, a past month, and a
  future month hide the button.

Dialog:

- Account select limited to non-archived accounts without an existing rule.
- Percent input, `0.01` to `100`, step `0.01`.
- Automatic switch, default on.
- Live preview using the income base:
  "20% x 10.000.000 = 2.000.000".
- Remaining percentage after this rule, and a warning when the current
  month would exceed 100% with the expense budgets.

Overview changes:

- The allocation stat becomes the combined total (expenses plus savings),
  with a breakdown note. Existing labels that say "Alokasi anggaran" must not
  lie after the change. Add new keys instead of repurposing an existing one
  when the meaning changes.
- Over 100% shows the existing negative tone and a short warning.

Empty and edge states:

- No savings accounts: explanation and a link to `/tabungan`.
- Accounts but no rules: explanation and "Tambah aturan".
- Archived account with a rule: row stays, marked paused, settlement skips
  it, edit only allows deleting or unarchiving through `/tabungan`.
- Past months: show the stored `target_amount` from
  `savings_rule_settlements` when a row exists. Do not recompute from the
  current percentage. When no row exists, show deposits only. The overview
  and budget guard use the same stored totals, and the row has no button.
- Future months: show the planned target from that month's income base, no
  settlement and no manual button.

### `/tabungan`

No new section. Add a short link in the existing deposit-limit line:
"Atur alokasi tabungan di Anggaran" when the lab is on. Automatic deposits
appear as normal deposits with the localized "Setoran otomatis" description.

## Feature gate and rollout

- Add `auto_savings: { stage: "labs" }` to `lib/features.ts`.
- Add `labsAutoSavingsTitle` and `labsAutoSavingsDesc` to both dictionaries
  and the exhaustive `LAB_COPY` map in `components/settings/labs-card.tsx`.
- Gate the `/anggaran` section, every savings-rule action, the settlement
  helper, and the budget allocation addition with
  `isFeatureEnabled(profile, "auto_savings")`.
- Default is off. The user enables it in `/pengaturan#labs`.
- Migration `0021_auto_savings.sql` is written to be idempotent and applied
  locally and to the preview project only. Production waits for a release
  request.
- Add an entry to `TASK.md` when the slice is built, with usage and feedback
  to be filled after real use.

## Data helpers and actions

`lib/data.ts`:

- `listSavingsRules(client)` returns rules joined with their account
  (`id, name, account_type, color, is_archived`), ordered by `created_at`.
- `listSavingsRuleSettlements(client, month)` returns settlement rows for
  the month.
- `getSavingsAccountDeposits(client, categoryId, month)` returns the deposit
  total used as `funded`.
- `savingsAllocationForMonth(client, month, incomeBase, profile)` implements
  the current/future versus past rule above and is shared by the overview
  and the budget guard.

`lib/actions/savings-rules.ts` or `lib/actions/savings.ts`:

- `createSavingsRule(values)`
- `updateSavingsRule(id, values)`
- `deleteSavingsRule(id)`
- `setSavingsRuleActive(id, active)`
- `settleSavingsRule(id)` for the current month only, active rules only,
  with `p_manual = true`

Each action starts with `requireUser()`, checks the lab flag via the
profile, verifies account ownership, parses Zod input, and revalidates
`savings` and `budgets` (add `/anggaran` to the `savings` scope).

`lib/validation.ts`:

```ts
savingsRuleSchema = z.object({
  accountId: z.string().uuid(),
  percent: z.coerce.number().gt(0).max(100),
  autoDeposit: z.boolean().default(true),
});
```

## i18n

New dictionary keys, both locales, following the avoid-ai-writing skill:

- `savingsAllocationTitle`, `savingsAllocationDesc`
- `savingsRuleAdd`, `savingsRuleEditTitle`, `savingsRuleEditDesc`
- `savingsRuleAccount`, `savingsRulePercent`, `savingsRulePercentHint`
- `savingsRuleAuto`, `savingsRuleAutoHint`
- `savingsRuleTarget`, `savingsRuleFunded`, `savingsRuleGap`
- `savingsRuleActionGap`, `savingsRuleWaitingIncome`
- `savingsRuleAutoBadge`, `savingsRulePausedBadge`
- `savingsRulePause`, `savingsRuleResume`, `savingsRuleDeleteTitle`,
  `savingsRuleDeleteDesc`
- `savingsRuleEmpty`, `savingsRuleNoAccounts`, `savingsRuleArchivedAccount`
- `savingsRuleSettle`, `savingsRuleSettleSuccess`, `savingsRuleSettlePending`
- `savingsRuleDuplicate`
- `savingsAllocationTotal`, `savingsAllocationOver`, `savingsAllocationOf`
- `savingsAllocationLink`
- `labsAutoSavingsTitle`, `labsAutoSavingsDesc`

Amounts use `<Money>` or `useCurrency()`. Account names are user data and are
never translated. Percent formatting is locale-aware (`20%` in both locales,
decimal separator follows the locale where a fractional percent is shown).

## Export and prune

- `/api/export/data` includes `savings_rules` and
  `savings_rule_settlements`, so the user's plan and settlement history travel
  with the rest of the data. Transactions already export.
- `prune_financial_data()` needs no new delete statements: deleting
  `savings_accounts` cascades rules, and rules cascade the settlement ledger.
  Verify the cascade order, then add the two counts if the dialog summary
  needs them. If added, recreate the function in migration `0021` and update
  the result type.

## Edge cases

| Case | Behavior |
| --- | --- |
| No income this month | Target 0, no deposit, no error |
| Income arrives in two parts | Action target grows, each settlement tops up the gap |
| Future-dated income | Not counted until its date arrives |
| Only part of the income has arrived | Plan target uses the base, the button uses received income |
| Income edited up | Next settlement tops up |
| Income edited down or deleted | No withdrawal, target drops, row shows overfunded |
| Manual deposit already made | Counts as funded, automatic deposit is reduced |
| Goal contribution into the account | Counts as funded |
| Withdrawal after deposit | Does not trigger a refill |
| Two rules, cash flow short | First rule settles, second stays pending |
| Account archived | Settlement skips it, UI marks paused |
| Rule paused | No target in allocation, no settlement, no button |
| Auto off | Target stays in allocation, manual settle only |
| Manual settle on a paused rule | Rejected by the action and the RPC |
| Lab off | Rules are inert, allocation returns to expenses only |
| Past month | Stored target only, no settlement, no button |
| Manual settle on a past month | Rejected by the action |
| Future month | Planned target, no settlement, no button |
| Duplicate account rule | Unique constraint, action returns a clear error |
| Delete rule | Future settlement stops, transactions stay, stored targets go |
| Concurrent renders | Rule and settlement locks serialize, no double post |
| Cross-user rule id | Scoped query returns not found |

## Testing and verification

Unit tests (`tests/auto-savings.test.ts`):

- `savingsTarget` rounds to whole rupiah and handles zero income, 100%, and
  fractional percentages.
- Plan target and action target differ when the income base includes
  scheduled income, and the action gap never exceeds the plan gap.
- `savingsAllocation` ignores inactive rules and archived accounts at the
  read layer.
- `savingsAllocationForMonth` uses active rules for the current and future
  months and stored settlement targets for past months.
- `budgetAllocation` with a savings amount blocks over-100% increases and
  keeps the existing behavior when the amount is 0.
- Gap math never returns a negative deposit.
- Funded total counts deposits from all sources and ignores withdrawals.

Static checks after the slice is complete:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Manual verification with the local password login:

1. Enable `auto_savings` in Labs.
2. Create two savings accounts, add 20% and 10% rules, and confirm the
   allocation shows 30% and the overview shows expenses plus savings.
3. Schedule 10,000,000 of income. In the current month, confirm the plan
   targets are 2,000,000 and 1,000,000 and no deposit is created.
4. Post 6,000,000 of that income. Confirm the automatic deposits are
   1,200,000 and 600,000. The Buffer row shows a plan target of 1,000,000,
   a funded amount of 600,000, and no actionable gap.
5. Post the remaining 4,000,000. Confirm the deposits top up to 2,000,000
   and 1,000,000, not 4,000,000 and 2,000,000.
6. Post a second, separate 2,000,000 income and confirm only the missing
   gap is added.
7. Manually deposit into one account, then confirm the automatic amount for
   that account is reduced.
8. Edit income down and confirm no withdrawal and an overfunded row.
9. Turn automatic deposits off for one rule. Confirm its target stays in the
   allocation and "Setor selisih" deposits the actionable gap.
10. Pause a rule. Confirm the target leaves the allocation, the row loses the
    button, and the action rejects a direct call.
11. Select a past month. Confirm the stored target and deposits show, with
    no button and no settlement.
12. Set up a short cash flow, click "Setor selisih", and confirm the
    localized guard message.
13. Archive an account and confirm its rule is skipped.
14. Turn the lab off and confirm the section disappears and budgets return
    to expense-only allocation.
15. Run the same flow with `locale = en` and confirm no Indonesian copy.
16. Check 375, 768, and 1280 widths.

Database checks:

- Apply `0021` in order after `0020`.
- Two-user RLS: user B cannot read or write user A's rules or ledger.
- A cross-user `settle_auto_savings` call returns 0 or raises not found,
  and never writes.

Add `docs/test-case/auto-savings.md` with the same steps in both locales
when the lab is promoted, or with the first slice if the user wants the
script now.

## Calls made after the builder check

- Pausing a rule stops everything. Automatic off keeps the target and
  allows the manual button. The RPC takes `p_manual` and still refuses a
  paused rule.
- Manual settlement is current-month only. There is no catch-up for a past
  month. The row hides the button outside the current month.
- Past months use the recorded settlement targets for both the overview and
  the budget guard, not today's percentages. A rule created after a month
  cannot block an old budget.
- The row separates the plan target (income base) from the actionable gap
  (received income). The button and the automatic settlement use the
  actionable gap, so a click never deposits less than its label.
- The settlement table is `savings_rule_settlements` and records automatic
  and manual runs. The column is `settled_amount`, not an automatic-only
  amount.
- The budget dialog preview receives the savings amount as a prop from the
  page, which already computes it with `savingsAllocationForMonth`.

## What is left to the builder

- Exact component split and file names for the new section and dialog.
- Whether the allocation summary lives in `BudgetOverview` or in its own
  card.
- Whether to add a "settle all" action. Per-row settle is the requirement.
- Exact SQL formatting, policy names, and whether the prune counts are
  added.
- The precise placement of the page-level settlement call so it does not
  add a visible delay to navigation. `/anggaran` and `/dashboard` already
  fetch the profile. `/tabungan` needs a profile read for the gate, unless a
  cached dashboard-profile helper is added first.
- Exact row layout for the plan target, the actionable gap, and the waiting
  note.

## Parked: budget templates (loadouts)

Logged as a later candidate, not part of this slice:

- Named presets of expense budgets and savings percentages.
- Applying a preset to a month, without deleting the others.
- Needs a decision on replace versus merge, a confirmation flow, and a rule
  for categories that changed.
- If built, start with expense-only templates and keep savings rules
  standing, so the two models cannot contradict each other.
- Revisit after at least one month of real use with the auto savings rules.
