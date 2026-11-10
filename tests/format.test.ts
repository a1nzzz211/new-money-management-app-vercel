import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APP_TIME_ZONE,
  bulanIni,
  bulanValid,
  hariIni,
  namaBulan,
  tanggal,
  tanggalPendek,
  tanggalPendekWaktu,
  tanggalValid,
} from "@/lib/format";

afterEach(() => {
  vi.useRealTimers();
});

describe("date formatting", () => {
  it("uses one date shape with localized month names", () => {
    expect(tanggal("2026-05-13", "id")).toBe("13-Mei-2026");
    expect(tanggal("2026-05-13", "en")).toBe("13-May-2026");
    expect(tanggalPendek("2026-05-13", "id")).toBe("13-Mei-2026");
    expect(namaBulan("2026-05", "id")).toBe("Mei 2026");
    expect(namaBulan("2026-05", "en")).toBe("May 2026");
  });

  it("validates month and date keys", () => {
    expect(bulanValid("2026-11")).toBe("2026-11");
    expect(bulanValid("2026-13")).toBeNull();
    expect(bulanValid("11-2026")).toBeNull();
    expect(tanggalValid("2026-11-07")).toBe("2026-11-07");
    expect(tanggalValid("2026-11-7")).toBeNull();
    expect(tanggalValid("07/11/2026")).toBeNull();
  });
});

describe("app timezone boundaries", () => {
  it("defaults to Asia/Jakarta", () => {
    expect(APP_TIME_ZONE).toBe("Asia/Jakarta");
  });

  it("rolls the day at Jakarta midnight, not UTC midnight", () => {
    // 18:30 UTC is 01:30 the next day in Jakarta (UTC+7).
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-07T18:30:00Z"));

    expect(hariIni()).toBe("2026-11-08");
    expect(bulanIni()).toBe("2026-11");
  });

  it("rolls the month at Jakarta midnight on the last day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-31T18:30:00Z"));

    expect(hariIni()).toBe("2026-11-01");
    expect(bulanIni()).toBe("2026-11");
  });

  it("formats notification timestamps in the app timezone", () => {
    expect(
      tanggalPendekWaktu("2026-10-31T18:30:00Z", "en"),
    ).toBe("01-Nov-2026");
  });
});
