import { describe, expect, it } from "vitest";
import {
  dueDayOfMonth,
  dueSchedules,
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
    expect(
      scheduleCoversMonth(
        { start_month: "2026-04-01", end_month: "2026-04-01" },
        "2026-04",
      ),
    ).toBe(true);
    expect(
      scheduleCoversMonth(
        { start_month: "2026-05-01", end_month: null },
        "2026-04",
      ),
    ).toBe(false);
    expect(
      scheduleCoversMonth(
        { start_month: "2026-01-01", end_month: "2026-03-01" },
        "2026-04",
      ),
    ).toBe(false);
  });
});

describe("scheduleMonthState", () => {
  const options = {
    month: "2026-04",
    today: "2026-04-29",
    postedIds: [] as string[],
  };

  it("marks an inactive schedule paused when it covers the month", () => {
    expect(
      scheduleMonthState(makeIncome({ is_active: false }), options).status,
    ).toBe("paused");
  });

  it("reports coverage before pause so an ended schedule reads not applicable", () => {
    expect(
      scheduleMonthState(
        makeIncome({ is_active: false, end_month: "2026-03-01" }),
        options,
      ).status,
    ).toBe("not-applicable");
  });

  it("marks an ended or future schedule not applicable", () => {
    expect(
      scheduleMonthState(
        makeIncome({ end_month: "2026-03-01" }),
        options,
      ).status,
    ).toBe("not-applicable");
    expect(
      scheduleMonthState(
        makeIncome({ start_month: "2026-05-01" }),
        options,
      ).status,
    ).toBe("not-applicable");
  });

  it("marks a posted schedule posted", () => {
    const state = scheduleMonthState(makeIncome({ day_of_month: 31 }), {
      ...options,
      postedIds: ["income-1"],
    });
    expect(state.status).toBe("posted");
    expect(state.dueDay).toBe(30);
  });

  it("uses the clamped day for waiting and due states", () => {
    const waiting = scheduleMonthState(
      makeIncome({ day_of_month: 31 }),
      options,
    );
    expect(waiting).toMatchObject({
      dueDay: 30,
      isFuture: true,
      status: "waiting",
    });

    const due = scheduleMonthState(makeIncome({ day_of_month: 31 }), {
      ...options,
      today: "2026-04-30",
    });
    expect(due).toMatchObject({
      dueDay: 30,
      isFuture: false,
      status: "not-posted",
    });
  });
});

describe("nextIncomeSchedule", () => {
  const options = {
    month: "2026-04",
    today: "2026-04-10",
    postedIds: [] as string[],
  };

  it("ignores ended, future, inactive, posted, and bill schedules", () => {
    const schedules = [
      makeIncome({ id: "ended", end_month: "2026-03-01", day_of_month: 12 }),
      makeIncome({
        id: "future",
        start_month: "2026-05-01",
        day_of_month: 12,
      }),
      makeIncome({ id: "paused", is_active: false, day_of_month: 12 }),
      makeIncome({ id: "posted", day_of_month: 12 }),
      makeIncome({ id: "bill", kind: "expense", day_of_month: 12 }),
      makeIncome({ id: "later", day_of_month: 20 }),
      makeIncome({ id: "sooner", day_of_month: 15 }),
    ];

    expect(
      nextIncomeSchedule(schedules, {
        ...options,
        postedIds: ["posted"],
      })?.id,
    ).toBe("sooner");
  });

  it("does not show a schedule whose day already passed unposted", () => {
    const schedules = [makeIncome({ day_of_month: 5 })];
    expect(nextIncomeSchedule(schedules, options)).toBeNull();
  });

  it("shows a due-today schedule that is not posted", () => {
    const schedules = [makeIncome({ day_of_month: 10 })];
    expect(nextIncomeSchedule(schedules, options)?.id).toBe("income-1");
  });

  it("uses the clamped day to pick a day-31 schedule in April", () => {
    const schedules = [makeIncome({ day_of_month: 31 })];
    expect(
      nextIncomeSchedule(schedules, {
        month: "2026-04",
        today: "2026-04-29",
        postedIds: [],
      })?.id,
    ).toBe("income-1");
    expect(
      nextIncomeSchedule(schedules, {
        month: "2026-04",
        today: "2026-04-30",
        postedIds: [],
      })?.id,
    ).toBe("income-1");
  });
});

describe("dueSchedules", () => {
  const options = {
    month: "2026-04",
    today: "2026-04-29",
    postedIds: [] as string[],
  };

  it("returns every due schedule, both kinds and both posting modes", () => {
    const schedules = [
      makeIncome({
        id: "salary",
        name: "Salary",
        auto_post: true,
        day_of_month: 25,
      }),
      makeIncome({
        id: "rent",
        name: "Rent",
        auto_post: false,
        day_of_month: 1,
        kind: "expense",
      }),
      makeIncome({
        id: "freelance",
        name: "Freelance",
        auto_post: false,
        day_of_month: 10,
      }),
      makeIncome({
        id: "internet",
        name: "Internet",
        auto_post: true,
        day_of_month: 20,
        kind: "expense",
      }),
    ];

    expect(dueSchedules(schedules, options).map((item) => item.id)).toEqual([
      "rent",
      "freelance",
      "internet",
      "salary",
    ]);
  });

  it("skips paused, ended, not-started, future, and posted schedules", () => {
    const schedules = [
      makeIncome({ id: "due", day_of_month: 29 }),
      makeIncome({ id: "paused", is_active: false, day_of_month: 28 }),
      makeIncome({ id: "ended", day_of_month: 28, end_month: "2026-03-01" }),
      makeIncome({ id: "not-started", day_of_month: 28, start_month: "2026-05-01" }),
      makeIncome({ id: "future", day_of_month: 30 }),
      makeIncome({ id: "posted", day_of_month: 28 }),
    ];

    expect(
      dueSchedules(schedules, {
        ...options,
        postedIds: ["posted"],
      }).map((item) => item.id),
    ).toEqual(["due"]);
  });

  it("uses the clamped due day for day-31 schedules", () => {
    const schedules = [makeIncome({ day_of_month: 31 })];

    expect(dueSchedules(schedules, options)).toEqual([]);
    expect(
      dueSchedules(schedules, { ...options, today: "2026-04-30" }).map(
        (item) => item.id,
      ),
    ).toEqual(["income-1"]);
  });
});

describe("manualSchedulesDue", () => {
  const options = {
    month: "2026-04",
    today: "2026-04-29",
    postedIds: [] as string[],
  };

  it("returns active, applicable, due, unposted, auto-post-off schedules only", () => {
    const schedules = [
      makeIncome({ id: "manual", auto_post: false, day_of_month: 28 }),
      makeIncome({ id: "auto", auto_post: true, day_of_month: 28 }),
      makeIncome({ id: "future", auto_post: false, day_of_month: 30 }),
      makeIncome({ id: "posted", auto_post: false, day_of_month: 28 }),
      makeIncome({
        id: "ended",
        auto_post: false,
        day_of_month: 28,
        end_month: "2026-03-01",
      }),
      makeIncome({
        id: "bill",
        auto_post: false,
        day_of_month: 28,
        kind: "expense",
      }),
    ];

    expect(
      manualSchedulesDue(schedules, {
        ...options,
        postedIds: ["posted"],
      }).map((item) => item.id),
    ).toEqual(["manual", "bill"]);
  });
});

describe("scheduleRunway", () => {
  const options = { month: "2026-04", postedIds: [] as string[] };

  it("counts only active income schedules that cover the month", () => {
    const schedules = [
      makeIncome({ id: "salary", amount: 10_000_000 }),
      makeIncome({
        id: "ended",
        amount: 2_000_000,
        end_month: "2026-03-01",
      }),
      makeIncome({
        id: "paused",
        amount: 3_000_000,
        is_active: false,
      }),
      makeIncome({
        id: "bill",
        amount: 4_000_000,
        kind: "expense",
      }),
    ];
    expect(scheduleRunway(schedules, options)).toEqual({
      planned: 10_000_000,
      posted: 0,
      progress: 0,
    });
  });

  it("measures posted schedule amount and caps progress at 100", () => {
    const schedules = [makeIncome({ id: "salary", amount: 10_000_000 })];
    expect(
      scheduleRunway(schedules, {
        ...options,
        postedIds: ["salary"],
      }),
    ).toEqual({
      planned: 10_000_000,
      posted: 10_000_000,
      progress: 100,
    });
  });

  it("returns zero progress with no plan", () => {
    expect(scheduleRunway([], options)).toEqual({
      planned: 0,
      posted: 0,
      progress: 0,
    });
  });
});
