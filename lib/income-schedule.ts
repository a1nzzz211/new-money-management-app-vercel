import type { MonthlyIncome } from "@/lib/types";
import { akhirBulan } from "@/lib/format";

export type ScheduleStatus =
  | "paused"
  | "not-applicable"
  | "posted"
  | "waiting"
  | "not-posted";

export interface ScheduleMonthState {
  applies: boolean;
  dueDay: number;
  isFuture: boolean;
  status: ScheduleStatus;
}

export interface ScheduleContext {
  month: string;
  today: string;
  postedIds: Iterable<string>;
}

export interface ScheduleRunway {
  planned: number;
  posted: number;
  progress: number;
}

/** The day a schedule actually posts in a month, clamped to its last day. */
export function dueDayOfMonth(dayOfMonth: number, month: string): number {
  const lastDay = Number(akhirBulan(month).slice(8, 10));
  return Math.max(1, Math.min(dayOfMonth, lastDay));
}

/** True when a schedule applies to the given month key (`yyyy-MM`). */
export function scheduleCoversMonth(
  schedule: Pick<MonthlyIncome, "start_month" | "end_month">,
  month: string,
): boolean {
  const monthStart = `${month}-01`;
  return (
    schedule.start_month <= monthStart &&
    (!schedule.end_month || schedule.end_month >= monthStart)
  );
}

/** Day number of `today` when it falls in `month`; 0 before, 31 after. */
function todayDayIn(month: string, today: string): number {
  const todayMonth = today.slice(0, 7);
  if (todayMonth === month) return Number(today.slice(8, 10));
  return todayMonth < month ? 0 : 31;
}

export function scheduleMonthState(
  schedule: MonthlyIncome,
  options: ScheduleContext,
): ScheduleMonthState {
  const applies = scheduleCoversMonth(schedule, options.month);
  const dueDay = dueDayOfMonth(schedule.day_of_month, options.month);
  const isFuture = dueDay > todayDayIn(options.month, options.today);
  const isPosted = new Set(options.postedIds).has(schedule.id);

  let status: ScheduleStatus;
  if (!applies) status = "not-applicable";
  else if (!schedule.is_active) status = "paused";
  else if (isPosted) status = "posted";
  else if (isFuture) status = "waiting";
  else status = "not-posted";

  return { applies, dueDay, isFuture, status };
}

/** Orders schedules by the day they post, then by name. */
function byDueDayThenName(month: string) {
  return (a: MonthlyIncome, b: MonthlyIncome) =>
    dueDayOfMonth(a.day_of_month, month) -
      dueDayOfMonth(b.day_of_month, month) || a.name.localeCompare(b.name);
}

/**
 * The next income schedule that still needs a posting this month: active,
 * applicable, unposted, and due today or later. Bills are excluded.
 */
export function nextIncomeSchedule(
  schedules: MonthlyIncome[],
  options: ScheduleContext,
): MonthlyIncome | null {
  const posted = new Set(options.postedIds);
  const todayDay = todayDayIn(options.month, options.today);

  return (
    schedules
      .filter(
        (schedule) =>
          schedule.kind === "income" &&
          schedule.is_active &&
          scheduleCoversMonth(schedule, options.month) &&
          !posted.has(schedule.id) &&
          dueDayOfMonth(schedule.day_of_month, options.month) >= todayDay,
      )
      .sort(byDueDayThenName(options.month))[0] ?? null
  );
}

/**
 * Every schedule the bulk post action records for the month: active,
 * applicable, unposted, and due today or earlier. Both kinds and both posting
 * modes are included because the RPC posts due income and bills alike.
 */
export function dueSchedules(
  schedules: MonthlyIncome[],
  options: ScheduleContext,
): MonthlyIncome[] {
  const posted = new Set(options.postedIds);
  const todayDay = todayDayIn(options.month, options.today);

  return schedules
    .filter(
      (schedule) =>
        schedule.is_active &&
        scheduleCoversMonth(schedule, options.month) &&
        !posted.has(schedule.id) &&
        dueDayOfMonth(schedule.day_of_month, options.month) <= todayDay,
    )
    .sort(byDueDayThenName(options.month));
}

/**
 * Schedules that are due, applicable, unposted, and have automatic posting
 * turned off. The bulk post action asks before it records these.
 */
export function manualSchedulesDue(
  schedules: MonthlyIncome[],
  options: ScheduleContext,
): MonthlyIncome[] {
  return dueSchedules(schedules, options).filter(
    (schedule) => !schedule.auto_post,
  );
}

/**
 * Plan completion for the runway strip: how much of the active income
 * schedule total already has a posting this month.
 */
export function scheduleRunway(
  schedules: MonthlyIncome[],
  options: { month: string; postedIds: Iterable<string> },
): ScheduleRunway {
  const posted = new Set(options.postedIds);
  const eligible = schedules.filter(
    (schedule) =>
      schedule.kind === "income" &&
      schedule.is_active &&
      scheduleCoversMonth(schedule, options.month),
  );

  const planned = eligible.reduce(
    (sum, schedule) => sum + Number(schedule.amount),
    0,
  );
  const postedAmount = eligible
    .filter((schedule) => posted.has(schedule.id))
    .reduce((sum, schedule) => sum + Number(schedule.amount), 0);

  return {
    planned,
    posted: postedAmount,
    progress:
      planned > 0
        ? Math.min(Math.round((postedAmount / planned) * 100), 100)
        : 0,
  };
}
