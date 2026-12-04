# /pemasukan Flow Fixes

**Date:** 2026-12-02
**Scope:** `/pemasukan` only. No schema change beyond one posting guard.
**Status:** spec approved for planning.

## Context

`/pemasukan` holds recurring income schedules and recurring bills. The page
auto-posts `auto_post` schedules during render, the "Posting Bulan Ini" button
posts due schedules, and a runway strip compares recorded income with the plan.
An audit of the whole path found seven flow defects.

## Defects

### D1. Editing the payday after posting can duplicate the month

The posting RPC keys idempotency on `(user_id, recurring_income_id,
occurred_on)`, not on the month. Editing `day_of_month` after a schedule has
posted creates a second transaction on the new date in the same month. The list
still says "Posted" because it checks whether any transaction for that schedule
exists in the month.

### D2. Bills-only users cannot post manual bills

The post button renders only inside the income list, only when that list is not
empty, and never for the bills list. A user with zero income schedules and a
bill with `auto_post = false` has no UI path to post it.

### D3. The runway ratio mixes two populations

The numerator is every income transaction in the month. The denominator is the
sum of active income schedules. A one-off bonus can push the bar to 100% while
the salary is still unposted, and no plan at all shows "Rp5.000.000 / Rp0" with
0% progress.

### D4. "Next" ignores start and end month

The strip picks the next active, unposted schedule with `day_of_month >= today`
without checking whether the schedule applies to the current month. A schedule
that ended last month or starts next month can appear as "Next" while its row
says "Not active this month".

### D5. Auto-post off is not an opt-out

The dialog says a schedule with auto-post off is only used as a percentage
budget base. The bulk button still posts it (`p_include_manual = true`). A user
who recorded the real amount manually and then clicks the bulk button gets a
second entry for the same income.

### D6. Day 29-31 clamping is missing from status and next

The RPC clamps the posting date to the last day of the month. The UI compares
the raw `day_of_month`, so a day-31 schedule in April reads "Waiting for day 31"
and "Next: day 31" even though it posts on April 30.

### D7. Copy and control labels

Bills use income copy in delete dialogs, tooltips, and the post toast. Clicking
the bulk button before any payday says "No new income to post this month" even
when schedules exist later in the month. The toast counts bills as income.

### D8. The confirmation and the RPC use different clocks

The page decides "due" with the app timezone (`Asia/Jakarta` by default). The
RPC uses the database's `current_date`, which is UTC by default. Between 00:00
and 07:00 WIB the app date is one day ahead, so a manual schedule can be listed
in the confirmation, confirmed, and then post nothing. A month rollover between
render and click can also make the confirmation and the posted month disagree.

## Decisions

1. **Month guard in the RPC.** Add an `exists` check for a transaction with the
   same schedule inside the target month before inserting. Keep the existing
   unique index as a concurrency backstop. Migration `0028`.
2. **One app date.** The page reads the app date once and uses it for the month
   and the anchor. The posting action passes that anchor to the RPC as
   `p_today`. Migration `0029` clamps it to one day either side of the database
   date so a direct call cannot post a distant future month.
3. **One page-level post action.** Move the post button into the page header so
   it exists with income schedules, bills, or both. It posts due schedules for
   both kinds and confirms first when manual schedules are due.
4. **Auto-post off means manual posting.** The copy changes to say the schedule
   is not created automatically and must be posted with the header button. The
   bulk action still includes manual schedules, with a confirmation listing
   them.
5. **The runway measures plan completion.** The fraction and bar are posted
   schedule amount over planned schedule amount. Total recorded income is shown
   separately when it differs. With no plan, show the recorded total and no
   percentage.
6. **Shared pure helpers.** Coverage, clamped due day, status, next schedule,
   manual due list, and runway live in `lib/income-schedule.ts`, so the page,
   stats, and list agree and the rules are unit tested.
7. **Bills have their own copy.** Delete, edit, add, and post wording matches
   the object.

## Non-goals

- Delete a posted schedule then re-add the same schedule in the same month. The
  old transaction is unlinked, so the new schedule posts again. Correct the
  schedule or the transaction instead.
- Per-month skip of one recurring transaction.
- Settling auto-savings from the render-time auto-post path.
- Changing the database timezone or hardcoding `Asia/Jakarta` in SQL.
- Deduplicating rows that already exist from D1. The guard stops new ones.

## Acceptance criteria

- Editing the day after a posting does not add a second transaction in the same
  month once `0028` is applied.
- A user with only bills and one manual bill can post it from `/pemasukan`.
- A manual schedule confirmed on the app's due day posts in that same click,
  including 00:00-07:00 WIB.
- The runway shows plan completion from schedules, never exceeds 100%, and
  shows the recorded total when one-off income exists.
- "Next" never names an ended, future, paused, or already posted schedule.
- A day-31 schedule in April shows April 30 in status and next.
- Bulk posting a due manual schedule asks for confirmation first.
- Every visible string exists in `id` and `en`, with no `;`, `—`, or `–`.
- `npx tsc --noEmit`, `npm test`, `npm run lint`, and `npm run build` pass.
