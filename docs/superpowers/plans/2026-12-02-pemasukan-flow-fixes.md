# /pemasukan Flow Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the seven `/pemasukan` flow defects without changing the page's overall layout or the posting engine's public contract.

**Architecture:** One append-only migration adds a month-level posting guard. A new pure module, `lib/income-schedule.ts`, owns coverage, clamped due day, status, next schedule, manual-due list, and runway math so the page, stats, and list cannot disagree. The page header gains one post action that works for income and bills. Copy and guide text are updated in both locales.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, Supabase Postgres + RPC, Zod, Vitest.

**Spec:** [`docs/superpowers/specs/2026-12-02-pemasukan-flow-fixes.md`](../specs/2026-12-02-pemasukan-flow-fixes.md)

## Global Constraints

- Work in the current checkout. Do not revert or alter the uncommitted `/anggaran` work (`app/(dashboard)/anggaran/page.tsx`, `components/budgets/*`, and the budget copy already in `lib/i18n/dictionaries.ts`). Re-read the dictionary around the income keys before editing so the budget changes stay intact.
- Do not commit or push. `AGENTS.md` requires an explicit release request.
- Do not edit applied migrations. Add `supabase/migrations/0028_recurring_month_guard.sql` and `0029_recurring_post_anchor.sql`. Migrations are applied manually: preview first, production before merge.
- Every user-facing string needs `id` and `en`. No `;`, `—`, or `–` in dictionary values or guide copy.
- Money stays in IDR. Render with `<Money>`; never hardcode `Rp`.
- `@/` imports. Server Components by default. `"use client"` only for the new post button.
- Base UI primitives. No `asChild`.
- Verification: `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`. Run the full set once at the end, plus the targeted test after each task.
- The plan file is the progress ledger. Tick each step and append one line to `## Progress log` after a task passes.

## Review Focus

- A schedule that posted in the previous month must not count as posted this month, and a day edit after posting must not create a second row in the same month.
- Days 29-31 in February, April, and December must clamp to the month's last day in status, next, and posting.
- Ended, future, and paused schedules must never appear as "Next" or in the runway plan.
- A month with only one-off income and no schedules must show the recorded total, not a 0% fraction against zero.
- A due manual schedule must be confirmed before the bulk action creates it, so a manually recorded income is not silently duplicated.
- A user with only bills and no income schedules must still have a post control.

---

### Task 1: Month-level posting guard

**Files:**
- Create: `supabase/migrations/0028_recurring_month_guard.sql`

**Interfaces:**
- Consumes: `public.materialize_monthly_incomes(date, boolean)` from `0016`.
- Produces: the same signature, with one added month-level `exists` check.

- [x] **Step 1: Create the migration**

Write `supabase/migrations/0028_recurring_month_guard.sql` with:

```sql
-- ============================================================================
-- Money Tracker - recurring schedule month guard (2026-12-02)
--
-- A schedule could post twice in one month after its day_of_month was edited,
-- because transactions_recurring_month_key is (user, schedule, occurred_on).
-- The posting loop now skips a schedule that already has a transaction inside
-- the target month. The unique index stays as the concurrency backstop.
--
-- Idempotent: safe to run more than once. Apply after 0027.
-- ============================================================================

drop function if exists public.materialize_monthly_incomes(date);
drop function if exists public.materialize_monthly_incomes(date, boolean);

create or replace function public.materialize_monthly_incomes(
  p_month date,
  p_include_manual boolean default false
)
returns integer
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_month date := date_trunc('month', p_month)::date;
  v_schedule public.monthly_incomes%rowtype;
  v_occurred date;
  v_last_day integer;
  v_day integer;
  v_created integer := 0;
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  v_last_day := extract(
    day from (date_trunc('month', v_month) + interval '1 month - 1 day')
  )::integer;

  for v_schedule in
    select *
    from public.monthly_incomes
    where user_id = v_uid
      and is_active
      and (auto_post or p_include_manual)
      and start_month <= v_month
      and (end_month is null or end_month >= v_month)
  loop
    -- One posting per schedule per month, even if day_of_month changed after
    -- the first posting.
    if exists (
      select 1
      from public.transactions
      where user_id = v_uid
        and recurring_income_id = v_schedule.id
        and occurred_on >= v_month
        and occurred_on < (v_month + interval '1 month')::date
    ) then
      continue;
    end if;

    v_day := least(v_schedule.day_of_month, v_last_day);
    v_occurred := v_month + (v_day - 1);

    if v_occurred > current_date then
      continue;
    end if;

    insert into public.transactions (
      user_id, category_id, type, amount, description, occurred_on,
      recurring_income_id
    )
    values (
      v_uid,
      v_schedule.category_id,
      v_schedule.kind,
      v_schedule.amount,
      v_schedule.name,
      v_occurred,
      v_schedule.id
    )
    on conflict (user_id, recurring_income_id, occurred_on)
      where recurring_income_id is not null
      do nothing;

    if found then
      v_created := v_created + 1;
    end if;
  end loop;

  return v_created;
end;
$$;
```

- [x] **Step 2: Review the SQL against the existing function**

Compare with `supabase/migrations/0016_month_end_payday.sql`. The only intended differences are the added `exists` block and its comment. The day clamp, `current_date` skip, `on conflict`, and `v_created` counter stay the same. Do not edit `0016`.

- [x] **Step 3: Apply the migration to the preview project**

Supabase dashboard, SQL editor, paste the file, run. Expected: no error. If the preview project is paused, restore it first. This writes to a shared database, so ask the owner before running it. If access is unavailable, leave the step unchecked and record `Task 1: migration written, preview application pending` in the progress log.

- [x] **Step 4: Verify the guard with a disposable schedule**

On preview, signed in as user A:

1. Create a schedule with day 1 (or any day already passed this month), `auto_post = true`.
2. Open `/pemasukan` so the render path posts it. Confirm one transaction in `/transaksi`.
3. Edit the schedule's day to 2 (still in the past).
4. Reload `/pemasukan`, then open `/transaksi`.

Expected: the same one transaction, no second row. Run the SQL check below and expect one row.

```sql
select occurred_on, amount
from public.transactions
where recurring_income_id = '<schedule-id>'
  and occurred_on >= date_trunc('month', current_date)::date
  and occurred_on < (date_trunc('month', current_date) + interval '1 month')::date;
```

- [x] **Step 5: Record the task**

Tick these steps and add `Task 1: complete (migration written, preview guarded)` to `## Progress log`. The code fix is inert until the migration is applied; say so in the final report.

---

### Task 2: Pure schedule helpers and tests

**Files:**
- Create: `lib/income-schedule.ts`
- Modify: `tests/fixtures.ts` (add `makeIncome`)
- Test: `tests/income-schedule.test.ts`

**Interfaces:**
- Consumes: `MonthlyIncome` from `@/lib/types`, `akhirBulan` from `@/lib/format`.
- Produces:
  - `type ScheduleStatus = "paused" | "not-applicable" | "posted" | "waiting" | "not-posted"`
  - `interface ScheduleMonthState { applies: boolean; dueDay: number; isFuture: boolean; status: ScheduleStatus }`
  - `dueDayOfMonth(dayOfMonth: number, month: string): number`
  - `scheduleCoversMonth(schedule: Pick<MonthlyIncome, "start_month" | "end_month">, month: string): boolean`
  - `scheduleMonthState(schedule: MonthlyIncome, options: { month: string; today: string; postedIds: Iterable<string> }): ScheduleMonthState`
  - `nextIncomeSchedule(schedules: MonthlyIncome[], options: { month: string; today: string; postedIds: Iterable<string> }): MonthlyIncome | null`
  - `manualSchedulesDue(schedules: MonthlyIncome[], options: { month: string; today: string; postedIds: Iterable<string> }): MonthlyIncome[]`
  - `interface ScheduleRunway { planned: number; posted: number; progress: number }`
  - `scheduleRunway(schedules: MonthlyIncome[], options: { month: string; postedIds: Iterable<string> }): ScheduleRunway`

- [x] **Step 1: Add the fixture**

In `tests/fixtures.ts`, add:

```ts
export function makeIncome(
  overrides: Partial<MonthlyIncome> = {},
): MonthlyIncome {
  return {
    id: "income-1",
    user_id: "user-1",
    kind: "income",
    name: "Salary",
    amount: 5_000_000,
    category_id: null,
    day_of_month: 25,
    start_month: "2026-01-01",
    end_month: null,
    is_active: true,
    auto_post: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
```

- [x] **Step 2: Write the failing tests**

Create `tests/income-schedule.test.ts`. Cover exactly these cases:

```ts
import { describe, expect, it } from "vitest";
import {
  dueDayOfMonth,
  manualSchedulesDue,
  nextIncomeSchedule,
  scheduleCoversMonth,
  scheduleMonthState,
  scheduleRunway,
} from "@/lib/income-schedule";
import { makeIncome } from "./fixtures";

describe("dueDayOfMonth", () => {
  it("clamps 31 to the last day of short months", () => {
    expect(dueDayOfMonth(31, "2026-04")).toBe(30);
    expect(dueDayOfMonth(31, "2026-02")).toBe(28);
    expect(dueDayOfMonth(31, "2028-02")).toBe(29);
    expect(dueDayOfMonth(31, "2026-12")).toBe(31);
  });

  it("keeps days that exist", () => {
    expect(dueDayOfMonth(15, "2026-04")).toBe(15);
    expect(dueDayOfMonth(1, "2026-01")).toBe(1);
  });
});

describe("scheduleCoversMonth", () => {
  it("is inclusive of the start and end month", () => {
    expect(scheduleCoversMonth({ start_month: "2026-04-01", end_month: "2026-04-01" }, "2026-04")).toBe(true);
    expect(scheduleCoversMonth({ start_month: "2026-05-01", end_month: null }, "2026-04")).toBe(false);
    expect(scheduleCoversMonth({ start_month: "2026-01-01", end_month: "2026-03-01" }, "2026-04")).toBe(false);
  });
});

describe("scheduleMonthState", () => {
  const options = { month: "2026-04", today: "2026-04-29", postedIds: [] as string[] };

  it("marks an inactive schedule paused before anything else", () => {
    expect(scheduleMonthState(makeIncome({ is_active: false }), options).status).toBe("paused");
  });

  it("marks an ended or future schedule not applicable", () => {
    expect(scheduleMonthState(makeIncome({ end_month: "2026-03-01" }), options).status).toBe("not-applicable");
    expect(scheduleMonthState(makeIncome({ start_month: "2026-05-01" }), options).status).toBe("not-applicable");
  });

  it("marks a posted schedule posted", () => {
    const state = scheduleMonthState(makeIncome({ day_of_month: 31 }), { ...options, postedIds: ["income-1"] });
    expect(state.status).toBe("posted");
    expect(state.dueDay).toBe(30);
  });

  it("uses the clamped day for waiting and due states", () => {
    const waiting = scheduleMonthState(makeIncome({ day_of_month: 31 }), options);
    expect(waiting).toMatchObject({ dueDay: 30, isFuture: true, status: "waiting" });

    const due = scheduleMonthState(makeIncome({ day_of_month: 31 }), { ...options, today: "2026-04-30" });
    expect(due).toMatchObject({ dueDay: 30, isFuture: false, status: "not-posted" });
  });
});

describe("nextIncomeSchedule", () => {
  const options = { month: "2026-04", today: "2026-04-10", postedIds: [] as string[] };

  it("ignores ended, future, inactive, posted, and bill schedules", () => {
    const schedules = [
      makeIncome({ id: "ended", end_month: "2026-03-01", day_of_month: 12 }),
      makeIncome({ id: "future", start_month: "2026-05-01", day_of_month: 12 }),
      makeIncome({ id: "paused", is_active: false, day_of_month: 12 }),
      makeIncome({ id: "posted", day_of_month: 12 }),
      makeIncome({ id: "bill", kind: "expense", day_of_month: 12 }),
      makeIncome({ id: "later", day_of_month: 20 }),
      makeIncome({ id: "sooner", day_of_month: 15 }),
    ];

    expect(nextIncomeSchedule(schedules, { ...options, postedIds: ["posted"] })?.id).toBe("sooner");
  });

  it("does not show a schedule whose day already passed unposted", () => {
    const schedules = [makeIncome({ day_of_month: 5 })];
    expect(nextIncomeSchedule(schedules, options)).toBeNull();
  });

  it("shows a due-today schedule that is not posted", () => {
    const schedules = [makeIncome({ day_of_month: 10 })];
    expect(nextIncomeSchedule(schedules, options)?.id).toBe("income-1");
  });
});

describe("manualSchedulesDue", () => {
  const options = { month: "2026-04", today: "2026-04-29", postedIds: [] as string[] };

  it("returns active, applicable, due, unposted, auto-post-off schedules only", () => {
    const schedules = [
      makeIncome({ id: "manual", auto_post: false, day_of_month: 28 }),
      makeIncome({ id: "auto", auto_post: true, day_of_month: 28 }),
      makeIncome({ id: "future", auto_post: false, day_of_month: 30 }),
      makeIncome({ id: "posted", auto_post: false, day_of_month: 28 }),
      makeIncome({ id: "ended", auto_post: false, day_of_month: 28, end_month: "2026-03-01" }),
      makeIncome({ id: "bill", auto_post: false, day_of_month: 28, kind: "expense" }),
    ];

    expect(manualSchedulesDue(schedules, { ...options, postedIds: ["posted"] }).map((item) => item.id)).toEqual([
      "manual",
      "bill",
    ]);
  });
});

describe("scheduleRunway", () => {
  const options = { month: "2026-04", postedIds: [] as string[] };

  it("counts only active income schedules that cover the month", () => {
    const schedules = [
      makeIncome({ id: "salary", amount: 10_000_000 }),
      makeIncome({ id: "ended", amount: 2_000_000, end_month: "2026-03-01" }),
      makeIncome({ id: "paused", amount: 3_000_000, is_active: false }),
      makeIncome({ id: "bill", amount: 4_000_000, kind: "expense" }),
    ];
    expect(scheduleRunway(schedules, options)).toEqual({ planned: 10_000_000, posted: 0, progress: 0 });
  });

  it("measures posted schedule amount and caps progress at 100", () => {
    const schedules = [makeIncome({ id: "salary", amount: 10_000_000 })];
    expect(scheduleRunway(schedules, { ...options, postedIds: ["salary"] })).toEqual({
      planned: 10_000_000,
      posted: 10_000_000,
      progress: 100,
    });
  });

  it("returns zero progress with no plan", () => {
    expect(scheduleRunway([], options)).toEqual({ planned: 0, posted: 0, progress: 0 });
  });
});
```

- [x] **Step 3: Run the tests and watch them fail**

Run: `npx vitest run tests/income-schedule.test.ts`
Expected: FAIL because `@/lib/income-schedule` does not exist.

- [x] **Step 4: Implement the helpers**

Create `lib/income-schedule.ts` with the exported signatures above. Rules:

- `dueDayOfMonth` uses `akhirBulan(month)` and returns `Math.min(dayOfMonth, lastDay)`.
- `scheduleCoversMonth` compares `start_month <= `${month}-01`` and `end_month` is null or `>=`.
- `scheduleMonthState` uses this precedence: paused, not-applicable, posted, waiting, not-posted. `isFuture` is `dueDay > todayDay` only when `today.slice(0, 7) === month`; otherwise treat the day as due.
- `nextIncomeSchedule` filters `kind === "income"`, `is_active`, coverage, not posted, `dueDay >= todayDay`; sorts by `dueDay`, then `name`, and returns the first or null.
- `manualSchedulesDue` filters `!auto_post`, `is_active`, coverage, not posted, `dueDay <= todayDay`, any kind; sorts by `dueDay`, then `name`.
- `scheduleRunway` filters `kind === "income"`, `is_active`, coverage; `planned` sums each amount, `posted` sums amounts whose id is in `postedIds`, `progress` is 0 when planned is 0, otherwise `Math.min(Math.round((posted / planned) * 100), 100)`.
- Use `new Set(options.postedIds)` once per call.

- [x] **Step 5: Run the tests and watch them pass**

Run: `npx vitest run tests/income-schedule.test.ts`
Expected: PASS, all cases.

- [x] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit 0.

- [x] **Step 7: Record the task**

Tick the steps and add `Task 2: complete (helpers + tests)` to `## Progress log`.

---

### Task 3: Use the helpers for status and next, and fix bill copy

**Files:**
- Modify: `app/(dashboard)/pemasukan/page.tsx`
- Modify: `components/incomes/income-list.tsx`
- Modify: `components/incomes/income-stats.tsx`
- Modify: `components/incomes/delete-income-dialog.tsx`
- Modify: `lib/i18n/dictionaries.ts`
- Modify: `lib/guide-tours.ts`
- Modify: `lib/guide-tours-en.ts`

**Interfaces:**
- Consumes: `scheduleMonthState`, `nextIncomeSchedule` from Task 2.
- Produces: `IncomeList` gains `month: string` and `today: string` props; `IncomeStats` gains `month: string` and `today: string`; `DeleteIncomeDialog` gains `kind: "income" | "expense"`.

- [x] **Step 1: Pass one month and today into both lists and the stats strip**

In `app/(dashboard)/pemasukan/page.tsx`:

- Import `hariIni`.
- Compute `const today = hariIni();` next to `const month = bulanIni();`.
- Pass `month={month}` and `today={today}` to `<IncomeStats>` and both `<IncomeList>` calls.
- Keep `getPlannedIncomeTotal` and `plannedTotal` for this task; Task 4 replaces them.

- [x] **Step 2: Replace the list's ad-hoc status math**

In `components/incomes/income-list.tsx`:

- Add `month` and `today` props. Remove the local `hariIni()` and `bulanIni()` reads.
- Import `scheduleMonthState` from `@/lib/income-schedule`.
- Inside the row map, compute `const state = scheduleMonthState(income, { month, today, postedIds: postedRecurringIds });`.
- Use `state.dueDay` for the day badge and for `${t.waitingDay} ${state.dueDay}`.
- Map `state.status` to the existing labels and tones: `paused` muted, `not-applicable` muted, `posted` positive, `waiting` muted, `not-posted` warning. Keep the current precedence via the helper.
- Delete the local `appliesThisMonth`, `isPosted`, `isFuture`, `statusLabel`, and `statusTone` blocks.
- Use `t.editBill` / `t.deleteBill` for bill rows and `t.editIncome` / `t.deleteIncome` for income rows.
- Pass `kind={isBill ? "expense" : "income"}` to `<DeleteIncomeDialog>`.

- [x] **Step 3: Replace the stats next-income math**

In `components/incomes/income-stats.tsx`:

- Add `month` and `today` props. Remove `Number(hariIni().slice(8, 10))`.
- Import `nextIncomeSchedule`.
- Compute `const next = nextIncomeSchedule(incomes, { month, today, postedIds: postedRecurringIds });`.
- Keep the rest of the strip unchanged for now. Task 4 replaces the fraction.

- [x] **Step 4: Give bills their own delete copy**

In `components/incomes/delete-income-dialog.tsx`:

- Add `kind?: "income" | "expense"` to the props, default `"income"`.
- Title: `kind === "expense" ? t.deleteBillTitle : t.deleteIncomeTitle`.
- Description: `kind === "expense" ? t.deleteBillDesc : t.deleteIncomeDesc`.
- Success toast: `kind === "expense" ? t.billDeleted : t.incomeDeleted`.
- Confirm button: `kind === "expense" ? t.deleteBill : t.deleteIncome`.

- [x] **Step 5: Add the dictionary keys in both locales**

In `lib/i18n/dictionaries.ts`, add next to the existing income keys:

| Key | `id` | `en` |
| --- | --- | --- |
| `editBill` | `Edit Tagihan` | `Edit Bill` |
| `deleteBill` | `Hapus Tagihan` | `Delete Bill` |
| `deleteBillTitle` | `Hapus Tagihan Rutin?` | `Delete Recurring Bill?` |
| `deleteBillDesc` | `Jadwal akan berhenti diposting. Transaksi pengeluaran yang sudah tercatat tetap tersimpan di halaman Transaksi.` | `The schedule will stop posting. Expense transactions already recorded remain in Transactions.` |
| `billDeleted` | `Tagihan rutin berhasil dihapus` | `Recurring bill deleted` |

- [x] **Step 6: Update the guide's stats step**

In `lib/guide-tours.ts`, the `pemasukan-stats` step description becomes:
`"Bandingkan pemasukan dari jadwal dengan rencana, lihat progres, dan jadwal berikutnya."`

In `lib/guide-tours-en.ts`, the same step becomes:
`"Compare income from schedules with the plan, see progress, and the next schedule."`

- [x] **Step 7: Run the checks**

Run: `npx tsc --noEmit`
Run: `npx vitest run tests/income-schedule.test.ts tests/i18n.test.ts`
Expected: both pass.

- [x] **Step 8: Record the task**

Tick the steps and add `Task 3: complete (status, next, bill copy)` to `## Progress log`.

---

### Task 4: Make the runway measure plan completion

**Files:**
- Modify: `components/incomes/income-stats.tsx`
- Modify: `app/(dashboard)/pemasukan/page.tsx`
- Modify: `lib/data.ts`
- Modify: `lib/i18n/dictionaries.ts`

**Interfaces:**
- Consumes: `scheduleRunway` from Task 2.
- Produces: `IncomeStats` no longer takes `plannedTotal`; it computes the plan from `incomes`. `getPlannedIncomeTotal` and `incomeCoversMonth` are removed from `lib/data.ts`.

- [x] **Step 1: Replace the stats props and math**

In `components/incomes/income-stats.tsx`:

- Remove the `plannedTotal` prop. Keep `actualThisMonth`, `incomes`, `postedRecurringIds`, `month`, `today`, `locale`.
- Import `scheduleRunway`.
- Compute `const runway = scheduleRunway(incomes, { month, postedIds: postedRecurringIds });`.
- Keep `const next = nextIncomeSchedule(...)`.

- [x] **Step 2: Render the plan fraction and the total recorded income**

When `runway.planned > 0`:

- First group label: `t.fromSchedules`. Value: `<Money value={runway.posted} />` / `<Money value={runway.planned} />`.
- Second group: `t.progressLabel` and `runway.progress` with `%`.
- Third group: the existing next block, unchanged.
- Bar width: `runway.progress`.
- When `actualThisMonth !== runway.posted`, add a muted line under the main row: `{t.totalRecorded}: <Money value={actualThisMonth} />`.

When `runway.planned === 0`:

- Show one group: `t.recordedThisMonth` and `<Money value={actualThisMonth} />`.
- Do not render a progress percentage, a bar, or the next block.

- [x] **Step 3: Remove the redundant planned query**

In `app/(dashboard)/pemasukan/page.tsx`:

- Remove `getPlannedIncomeTotal` from the import list and from the `Promise.all` array.
- Remove `plannedTotal` from the `Promise.all` destructuring.
- Remove `plannedTotal={plannedTotal}` from `<IncomeStats>`.

In `lib/data.ts`:

- Delete `incomeCoversMonth` and `getPlannedIncomeTotal`. They have no remaining callers.
- Leave the rest of the monthly-income section (`listMonthlyIncomes`, `getMonthIncomeBase`, `getPostedRecurringIncomeIds`, `ensureMonthlyIncomePosted`) unchanged.

- [x] **Step 4: Add the two labels in both locales**

| Key | `id` | `en` |
| --- | --- | --- |
| `fromSchedules` | `Dari jadwal` | `From schedules` |
| `totalRecorded` | `Total tercatat` | `Total recorded` |

- [x] **Step 5: Run the checks**

Run: `npx tsc --noEmit`
Run: `npx vitest run tests/income-schedule.test.ts tests/i18n.test.ts`
Expected: both pass.

- [x] **Step 6: Record the task**

Tick the steps and add `Task 4: complete (runway + total)` to `## Progress log`.

---

### Task 5: One post action for income and bills

**Files:**
- Create: `components/incomes/post-due-button.tsx`
- Modify: `app/(dashboard)/pemasukan/page.tsx`
- Modify: `components/incomes/income-list.tsx`
- Modify: `lib/i18n/dictionaries.ts`
- Modify: `lib/guide-tours.ts`
- Modify: `lib/guide-tours-en.ts`

**Interfaces:**
- Consumes: `manualSchedulesDue` from Task 2; `postMonthlyIncome` from `@/lib/actions/incomes`.
- Produces: `PostDueButton({ manualDueNames }: { manualDueNames: string[] })`; the page header renders it when at least one schedule exists.

- [x] **Step 1: Compute the manual due list on the page**

In `app/(dashboard)/pemasukan/page.tsx`:

- Import `manualSchedulesDue` and `PostDueButton`.
- After the `Promise.all`, compute:
  `const manualDueNames = manualSchedulesDue([...incomes, ...bills], { month, today, postedIds: postedRecurringIds }).map((schedule) => schedule.name);`
- Add `actions={incomes.length + bills.length > 0 ? <PostDueButton manualDueNames={manualDueNames} /> : undefined}` to `<PageHeader>`.

- [x] **Step 2: Create the button with the confirmation**

Create `components/incomes/post-due-button.tsx`:

- `"use client"`.
- Props: `manualDueNames: string[]`.
- State: `const [confirmOpen, setConfirmOpen] = React.useState(false);` and `const [isPosting, startPosting] = React.useTransition();`.
- `runPost` calls `postMonthlyIncome()`. On `!res.ok`, `toastError(res.error)`. On `res.created === 0`, `toast.info(t.noScheduleDue)`. Otherwise `${res.created} ${res.created === 1 ? t.postedCountOne : t.postedCount}`.
- Click handler: if `manualDueNames.length > 0`, open the confirm dialog; otherwise run immediately.
- Render a `Button size="sm" variant="outline" className="gap-1.5" disabled={isPosting}` with a `PlayIcon` or `Loader2Icon` and `t.postDue`. Put `data-tour="pemasukan-post"` on it.
- Render an `AlertDialog` with title `t.postDueConfirmTitle`, description `t.postDueConfirmDesc`, a `<ul>` of `manualDueNames`, Cancel, and a confirm button `t.postDueConfirmAction`. The confirm button runs `runPost` and closes the dialog. Use the same pending guard as `DeleteIncomeDialog` so a click cannot dismiss while posting.

- [x] **Step 3: Remove the old post button**

In `components/incomes/income-list.tsx`:

- Remove the `postMonthlyIncome` import, the `isPosting` transition, `handlePost`, and the `!isBill` post button block.
- Keep the add button and the count line.
- Do not leave an unused `PlayIcon` or `Loader2Icon` import.

- [x] **Step 4: Update the auto-post copy**

Replace `autoPostDesc` in both locales:

- `id`: `Sistem menambahkan transaksi satu kali per bulan. Jika dimatikan, transaksi tidak dibuat otomatis. Gunakan tombol Posting jatuh tempo untuk mencatatnya.`
- `en`: `The system adds one transaction per month. If off, the transaction is not created automatically. Use Post due to record it.`

- [x] **Step 5: Replace the post-related keys**

Remove `postThisMonth`, `noIncomeToPost`, and `postedCountBefore`. Add:

| Key | `id` | `en` |
| --- | --- | --- |
| `postDue` | `Posting jatuh tempo` | `Post due` |
| `noScheduleDue` | `Tidak ada jadwal yang jatuh tempo saat ini` | `No schedules are due right now` |
| `postedCountOne` | `transaksi berhasil diposting` | `transaction posted` |
| `postedCount` | `transaksi berhasil diposting` | `transactions posted` |
| `postDueConfirmTitle` | `Posting jadwal manual?` | `Post manual schedules?` |
| `postDueConfirmDesc` | `Jadwal berikut tidak diposting otomatis dan akan ikut dicatat.` | `These schedules are not auto-posted and will also be recorded.` |
| `postDueConfirmAction` | `Posting sekarang` | `Post now` |

- [x] **Step 6: Update the guide's post step**

In `lib/guide-tours.ts`, the `pemasukan-post` description becomes:
`"Tombol ini memposting jadwal yang sudah jatuh tempo. Jadwal manual akan dikonfirmasi dulu."`

In `lib/guide-tours-en.ts`:
`"This button posts schedules that are due. Manual schedules are confirmed first."`

- [x] **Step 7: Run the checks**

Run: `npx tsc --noEmit`
Run: `npx vitest run tests/income-schedule.test.ts tests/i18n.test.ts`
Run: `npm run lint`
Expected: all pass.

- [x] **Step 8: Record the task**

Tick the steps and add `Task 5: complete (header post + confirmation)` to `## Progress log`.

---

### Task 6: Record the change, add the QA script, verify

**Files:**
- Modify: `TASK.md`
- Create: `docs/test-case/pemasukan.md`

**Interfaces:**
- Consumes: everything above.
- Produces: a release record and a manual QA script.

- [x] **Step 1: Add the TASK.md section**

Insert `### 3.53 Pemasukan Flow Fixes (2026-12-02)` before `## Security hardening (2026-11-26)` (around line 1928). Include:

- Status: code complete, migration `0028` written and applied to preview, no release request yet.
- The seven fixes, one line each.
- The migration note: apply `0028` to production before merging; the duplicate guard is inert until then.
- The non-goal: delete a posted schedule and re-add it in the same month, because the old transaction is unlinked.
- Manual QA: `docs/test-case/pemasukan.md`.
- The verification result line once the checks pass.

- [x] **Step 2: Write the QA script**

Create `docs/test-case/pemasukan.md` with a compact table. Cover at least:

| ID | Scenario | Expected |
| --- | --- | --- |
| PI-01 | Edit the day after this month posted | One transaction in the month after the reload |
| PI-02 | Bills only, one manual bill | Header post button exists and posts it |
| PI-03 | Manual schedule due | Confirmation lists the schedule, then one transaction |
| PI-04 | One-off income with a plan | Plan fraction uses schedules, total recorded shows the full income |
| PI-05 | No plan, one-off income | Recorded total only, no 0% bar |
| PI-06 | Ended or future schedule | Never appears as Next |
| PI-07 | Day 31 in April | Status and Next say April 30 |
| PI-08 | Delete a bill | Bill copy, not income copy |
| PI-09 | English locale | No Indonesian UI markers on the page |

Add the `id` and `en` labels for the changed buttons and toasts under a short "Copy check" heading.

- [x] **Step 3: Run the full static checks**

Run, in order:

1. `npx tsc --noEmit`
2. `npm test`
3. `npm run lint`
4. `npm run build`

Expected: exit 0 for each. If `0028` is not applied yet, note it; the build still passes.

- [ ] **Step 4: Manual QA**

Start `npx next dev -p 3100`, sign in as user A, and run `docs/test-case/pemasukan.md` with the migration applied. Check both locales. If the preview migration or login is unavailable, record the exact rows left unverified in the progress log and the final report. Do not claim runtime verification without the evidence.

- [ ] **Step 5: Record the task**

Tick the steps and add `Task 6: complete (TASK.md, test-case, checks)` to `## Progress log`.

---

## Post-review fix (2026-12-03)

The fresh review found one Important issue and a set of minor items. This pass
addresses the Important issue and the in-scope copy/doc items.

- **Clock alignment.** `0029_recurring_post_anchor.sql` adds `p_today` to the
  posting RPC and clamps it to one day either side of `current_date`.
  `ensureMonthlyIncomePosted`, `postMonthlyIncome`, the page, and
  `PostDueButton` now share one app date. The standalone bundle includes `0029`
  after `0028`.
- **Bill add/edit copy.** `billCreated`, `billUpdated`, `billAmountPositive`,
  and `billDay` replace the income keys in `income-dialog.tsx`.
- **No-plan branch.** Next is rendered only when a plan exists.
- **Total comparison.** The strip uses a 0.005 epsilon before showing the total
  recorded line.
- **Punctuation.** The pre-existing en dash in the schedule period line is now a
  hyphen.
- **QA script.** PI-05 is runnable, and PI-11 plus the bill copy rows were
  added.

Deferred minors from the review: the runway numerator still uses the schedule
amount rather than the posted transaction amount (the spec's chosen plan
completion math).

## Post-QA design pass (2026-12-04)

PI-01 through PI-05 passed on preview. The owner asked for two changes to the
manual post confirmation, and delegated the design.

- **Ruling: amounts and grouping in the confirmation.** Each manual due schedule
  is now shown as a receipt row (name, dotted leader, amount via `<Money>`), and
  the list is split into `Pemasukan` and `Tagihan` groups. Only non-empty groups
  render. The data flows as `{ name, amount, kind }` instead of names, so the
  dialog and the RPC cannot disagree on what will be posted.
- New keys: `postDueGroupIncome`, `postDueGroupBills` in both locales.
- **Ruling: coverage before pause.** `scheduleMonthState` now reports
  `not-applicable` before `paused`, so a schedule that ended or has not started
  reads "Tidak berlaku bulan ini" even when it is also deactivated. Pause is
  still shown for a deactivated schedule that covers the month.
- **Default category labels.** `DEFAULT_CATEGORY_LABELS_EN` now covers all 14
  names seeded by `0022`, so the seeded categories read in English under `en`
  and stay Indonesian under `id`. Custom names pass through unchanged, and no
  database rows changed. The test pins the 14-name list.
- **Ruling: budget base is the plan.** Percentage budgets now use the scheduled
  income total for the month, falling back to recorded income only when no
  schedule applies. Recorded income above the plan no longer raises the base.
  This matches the owner's rule that allocations follow the schedules on
  `/pemasukan`. Cost if wrong: a month whose real income exceeds the schedule
  allocates against the smaller planned number.
- PI-07 (day 31 in April) is not reachable in the running UI because the page
  only renders the current month. The clamp is covered by
  `tests/income-schedule.test.ts`.

## Progress log

- Plan created 2026-12-02.
- Task 1: migrations `0028` and `0029` written and mirrored to `docs/sql/2026-12-02-pemasukan-flow-fixes.sql`.
- Task 1: owner applied `0028` and `0029` to the preview project. Anon-key RPC smoke check resolves the 3-arg signature `materialize_monthly_incomes(p_month, p_include_manual, p_today)` and returns `P0001 Tidak terautentikasi`, so the deployed function matches `0029`. Step 4 (day-edit guard) still needs a signed-in session.
- Task 2: complete (helpers + tests). `npx vitest run tests/income-schedule.test.ts` 14/14, full suite 211/211, `tsc` clean.
- Task 3: complete (status, next, bill copy). `tsc` clean, targeted suite 23/23.
- Task 4: complete (runway + total). `tsc` clean, targeted suite 23/23.
- Task 5: complete (header post + confirmation). `tsc` clean, targeted suite 23/23, `lint` clean.
- Task 6: static checks complete. `tsc` clean, full suite 213/213, `lint` clean, `build` clean. Manual QA pending migration application.
- Final review round 1: Important clock issue fixed with `0029`; `tests/income-posting.test.ts` RED on the old call shape, GREEN after. Bill add/edit copy, no-plan Next guard, total epsilon, and the period hyphen fixed. Full suite 213/213.
- Final: minor (deferred): runway numerator uses the schedule amount, not the posted transaction amount, per the spec's plan-completion math.
- 2026-12-04: owner applied `0028` and `0029` to preview. Task 1 complete: a schedule posted, then its day was edited to another past day, and the reload still produced one transaction. RPC smoke check also resolved the 3-arg signature.
- 2026-12-04: manual QA passed PI-01, PI-02, PI-03, PI-05. PI-07 is not reachable from the UI in December; clamp stays covered by tests.
- 2026-12-04: post-QA design pass implemented (grouped receipt list with amounts). `tsc` clean, `tests/i18n.test.ts` 9/9, `lint` clean.
- 2026-12-04: category labels completed for all 14 seeded names; status precedence changed to coverage before pause. `tsc` clean, 29/29 targeted.
- 2026-12-04: budget base changed to the scheduled total with a recorded-income fallback. `tsc` clean, 52/52 across analytics, category labels, income schedule, and i18n.
