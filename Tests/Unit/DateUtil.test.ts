// Unit tests for the Asia/Tokyo calendar helpers: ISO week and year boundaries, half-open ranges, offset parsing.
import { describe, expect, it } from "vitest";
import { AddDays, FormatJstDateTime, GetIsoWeek, GetIsoWeekMonday, GetIsoWeekday, GetIssuePeriod, GetIssueRelativeDir, GetJstDate, IsInHalfOpenRange, ListWeekDates, ParseDayNumber, ParseIssueId, ParseIssueRelativeDir, ParseOffsetDateTime } from "../../Scripts/Lib/DateUtil.ts";

describe("ISO week", () => {
  it("assigns 2026-12-28..2027-01-03 to 2026-W53", () => {
    for (const d of ["2026-12-28", "2026-12-31", "2027-01-01", "2027-01-03"]) expect(GetIsoWeek(d)).toEqual({ isoYear: 2026, week: 53 });
    expect(GetIsoWeek("2027-01-04")).toEqual({ isoYear: 2027, week: 1 });
    expect(GetIsoWeek("2026-12-27")).toEqual({ isoYear: 2026, week: 52 });
  });

  it("handles year starts that belong to the previous ISO year", () => {
    expect(GetIsoWeek("2021-01-01")).toEqual({ isoYear: 2020, week: 53 });
    expect(GetIsoWeek("2024-12-30")).toEqual({ isoYear: 2025, week: 1 });
    expect(GetIsoWeek("2026-12-16")).toEqual({ isoYear: 2026, week: 51 });
  });

  it("computes Mondays and rejects weeks that do not exist", () => {
    expect(GetIsoWeekMonday(2026, 51)).toBe("2026-12-14");
    expect(GetIsoWeekMonday(2026, 53)).toBe("2026-12-28");
    expect(GetIsoWeekMonday(2027, 1)).toBe("2027-01-04");
    expect(() => GetIsoWeekMonday(2027, 53)).toThrow();
    expect(() => GetIsoWeekMonday(2026, 0)).toThrow();
  });

  it("lists seven dates Monday to Sunday", () => {
    expect(ListWeekDates(2026, 53)).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(GetIsoWeekday("2026-12-14")).toBe(1);
    expect(GetIsoWeekday("2026-12-20")).toBe(7);
  });
});

describe("calendar", () => {
  it("validates real dates, including leap days", () => {
    expect(ParseDayNumber("2028-02-29")).not.toBeNull();
    expect(ParseDayNumber("2027-02-29")).toBeNull();
    expect(ParseDayNumber("2026-13-01")).toBeNull();
    expect(AddDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(AddDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("issue periods", () => {
  it("daily periods are half-open [00:00, next 00:00) in +09:00", () => {
    const p = GetIssuePeriod("daily-2026-12-16");
    expect(p.periodStart).toBe("2026-12-16T00:00:00+09:00");
    expect(p.periodEndExclusive).toBe("2026-12-17T00:00:00+09:00");
    expect(p.endMs - p.startMs).toBe(86_400_000);
    expect(IsInHalfOpenRange(p.startMs, p.startMs, p.endMs)).toBe(true);
    expect(IsInHalfOpenRange(p.endMs - 1, p.startMs, p.endMs)).toBe(true);
    expect(IsInHalfOpenRange(p.endMs, p.startMs, p.endMs)).toBe(false);
    expect(IsInHalfOpenRange(p.startMs - 1, p.startMs, p.endMs)).toBe(false);
  });

  it("daily period crosses a year boundary", () => {
    const p = GetIssuePeriod("daily-2026-12-31");
    expect(p.periodEndExclusive).toBe("2027-01-01T00:00:00+09:00");
  });

  it("weekly period for 2026-W53 spans Monday to the next Monday", () => {
    const p = GetIssuePeriod("weekly-2026-W53");
    expect(p.periodStart).toBe("2026-12-28T00:00:00+09:00");
    expect(p.periodEndExclusive).toBe("2027-01-04T00:00:00+09:00");
    expect(p.endMs - p.startMs).toBe(7 * 86_400_000);
  });

  it("uses JST for the calendar date of an instant", () => {
    // 2026-12-16T15:00:00Z is already 2026-12-17 00:00 in Tokyo.
    expect(GetJstDate(Date.parse("2026-12-16T14:59:59Z"))).toBe("2026-12-16");
    expect(GetJstDate(Date.parse("2026-12-16T15:00:00Z"))).toBe("2026-12-17");
    expect(FormatJstDateTime(Date.parse("2026-12-16T15:00:00Z"))).toBe("2026-12-17T00:00:00+09:00");
  });
});

describe("issue ids and directories", () => {
  it("round-trips ids and directories", () => {
    expect(GetIssueRelativeDir("daily-2026-12-16")).toBe("Daily/2026/12/16");
    expect(GetIssueRelativeDir("weekly-2026-W51")).toBe("Weekly/2026/W51");
    expect(ParseIssueRelativeDir("Daily/2026/12/16")).toBe("daily-2026-12-16");
    expect(ParseIssueRelativeDir("Weekly/2026/W53")).toBe("weekly-2026-W53");
  });

  it("rejects malformed ids and impossible weeks or dates", () => {
    for (const bad of ["daily-2026-02-30", "weekly-2027-W53", "weekly-2026-W00", "daily-2026-1-1", "monthly-2026-12", "daily-2026-12-16 "]) expect(ParseIssueId(bad)).toBeNull();
    expect(ParseIssueRelativeDir("Daily/2026/02/30")).toBeNull();
    expect(ParseIssueRelativeDir("Weekly/2027/W53")).toBeNull();
  });
});

describe("offset date-time parsing", () => {
  it("requires a numeric offset and valid fields", () => {
    expect(ParseOffsetDateTime("2026-12-16T00:00:00+09:00")).toBe(Date.parse("2026-12-15T15:00:00Z"));
    expect(ParseOffsetDateTime("2026-12-16T00:00:00-05:00")).toBe(Date.parse("2026-12-16T05:00:00Z"));
    expect(ParseOffsetDateTime("2026-12-16T00:00:00.500+09:00")).toBe(Date.parse("2026-12-15T15:00:00.500Z"));
    expect(ParseOffsetDateTime("2026-12-16T00:00:00Z")).toBeNull();
    expect(ParseOffsetDateTime("2026-12-16 00:00:00+09:00")).toBeNull();
    expect(ParseOffsetDateTime("2026-12-16T24:00:00+09:00")).toBeNull();
    expect(ParseOffsetDateTime("2026-02-30T00:00:00+09:00")).toBeNull();
  });
});
