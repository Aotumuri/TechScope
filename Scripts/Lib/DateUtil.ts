// Asia/Tokyo calendar helpers: issue IDs, ISO weeks, half-open periods and offset ISO 8601 parsing. Japan has no DST, so JST is a fixed +09:00.

/** The fixed UTC offset string used for all generated period boundaries. */
export const JST_OFFSET = "+09:00";

const MS_PER_DAY = 86_400_000;
const JST_OFFSET_MS = 9 * 3_600_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const OFFSET_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d+)?([+-])(\d{2}):(\d{2})$/;

/** A half-open time range [start, endExclusive) in epoch milliseconds plus its ISO strings. */
export interface IssuePeriod {
  issueId: string;
  edition: "daily" | "weekly";
  /** Start, inclusive, e.g. 2026-12-16T00:00:00+09:00. */
  periodStart: string;
  /** End, exclusive, e.g. 2026-12-17T00:00:00+09:00. */
  periodEndExclusive: string;
  startMs: number;
  endMs: number;
}

/** A parsed issue ID. */
export type ParsedIssueId = { edition: "daily"; date: string } | { edition: "weekly"; isoYear: number; week: number };

/**
 * Converts a calendar date string to its day number (days since 1970-01-01).
 *
 * @param date - A date string YYYY-MM-DD.
 * @returns The day number, or null if the string is not a real calendar date.
 */
export function ParseDayNumber(date: string): number | null {
  const match = DATE_PATTERN.exec(date);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return ms / MS_PER_DAY;
}

/**
 * Converts a day number to a YYYY-MM-DD string.
 *
 * @param dayNumber - Days since 1970-01-01.
 * @returns The date string.
 */
export function FormatDayNumber(dayNumber: number): string {
  const d = new Date(dayNumber * MS_PER_DAY);
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/**
 * Adds days to a calendar date.
 *
 * @param date - A date string YYYY-MM-DD.
 * @param days - Number of days (may be negative).
 * @returns The shifted date string.
 * @throws If the date is invalid.
 */
export function AddDays(date: string, days: number): string {
  const n = ParseDayNumber(date);
  if (n === null) throw new Error(`Invalid date: ${date}`);
  return FormatDayNumber(n + days);
}

/**
 * Returns the ISO weekday of a date.
 *
 * @param date - A date string YYYY-MM-DD.
 * @returns 1 (Monday) to 7 (Sunday).
 */
export function GetIsoWeekday(date: string): number {
  const n = ParseDayNumber(date);
  if (n === null) throw new Error(`Invalid date: ${date}`);
  // 1970-01-01 was a Thursday (ISO weekday 4).
  return ((((n + 3) % 7) + 7) % 7) + 1;
}

/**
 * Returns the ISO week-numbering year and week of a date.
 *
 * @param date - A date string YYYY-MM-DD.
 * @returns The ISO year and week (1-53).
 */
export function GetIsoWeek(date: string): { isoYear: number; week: number } {
  const n = ParseDayNumber(date);
  if (n === null) throw new Error(`Invalid date: ${date}`);
  // The Thursday of the same ISO week decides the ISO year.
  const thursday = n - (GetIsoWeekday(date) - 1) + 3;
  const thursdayDate = FormatDayNumber(thursday);
  const isoYear = Number(thursdayDate.slice(0, 4));
  const jan1 = ParseDayNumber(`${String(isoYear).padStart(4, "0")}-01-01`) as number;
  return { isoYear, week: Math.floor((thursday - jan1) / 7) + 1 };
}

/**
 * Returns the Monday of an ISO week.
 *
 * @param isoYear - ISO week-numbering year.
 * @param week - ISO week number.
 * @returns The Monday date, or throws if the week does not exist in that year.
 */
export function GetIsoWeekMonday(isoYear: number, week: number): string {
  const jan4 = ParseDayNumber(`${String(isoYear).padStart(4, "0")}-01-04`) as number;
  const week1Monday = jan4 - (GetIsoWeekday(FormatDayNumber(jan4)) - 1);
  const monday = FormatDayNumber(week1Monday + (week - 1) * 7);
  const check = GetIsoWeek(monday);
  if (week < 1 || check.isoYear !== isoYear || check.week !== week) throw new Error(`ISO week does not exist: ${isoYear}-W${week}`);
  return monday;
}

/**
 * Lists the seven dates of an ISO week, Monday first.
 *
 * @param isoYear - ISO week-numbering year.
 * @param week - ISO week number.
 * @returns Seven YYYY-MM-DD strings.
 */
export function ListWeekDates(isoYear: number, week: number): string[] {
  const monday = GetIsoWeekMonday(isoYear, week);
  return Array.from({ length: 7 }, (_, i) => AddDays(monday, i));
}

/**
 * Formats the midnight of a date in JST as an offset ISO 8601 string.
 *
 * @param date - A date string YYYY-MM-DD.
 * @returns For example 2026-12-16T00:00:00+09:00.
 */
export function FormatJstMidnight(date: string): string {
  if (ParseDayNumber(date) === null) throw new Error(`Invalid date: ${date}`);
  return `${date}T00:00:00${JST_OFFSET}`;
}

/**
 * Formats an instant as a JST offset ISO 8601 string (whole seconds).
 *
 * @param instant - A Date or epoch milliseconds.
 * @returns For example 2026-12-17T00:10:00+09:00.
 */
export function FormatJstDateTime(instant: Date | number): string {
  const ms = typeof instant === "number" ? instant : instant.getTime();
  const shifted = new Date(ms + JST_OFFSET_MS);
  const pad = (v: number): string => String(v).padStart(2, "0");
  return `${FormatDayNumber(Math.floor((ms + JST_OFFSET_MS) / MS_PER_DAY))}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}${JST_OFFSET}`;
}

/**
 * Returns the JST calendar date of an instant.
 *
 * @param instant - A Date or epoch milliseconds.
 * @returns A YYYY-MM-DD string in Asia/Tokyo.
 */
export function GetJstDate(instant: Date | number = new Date()): string {
  const ms = typeof instant === "number" ? instant : instant.getTime();
  return FormatDayNumber(Math.floor((ms + JST_OFFSET_MS) / MS_PER_DAY));
}

/**
 * Parses an offset ISO 8601 date-time (numeric offset required) into epoch milliseconds.
 *
 * @param value - For example 2026-12-16T09:30:00+09:00.
 * @returns Epoch milliseconds, or null if the value is malformed or out of range.
 */
export function ParseOffsetDateTime(value: string): number | null {
  const m = OFFSET_DATETIME_PATTERN.exec(value);
  if (!m) return null;
  const dayNumber = ParseDayNumber(`${m[1]}-${m[2]}-${m[3]}`);
  if (dayNumber === null) return null;
  const [hh, mm, ss, oh, om] = [Number(m[4]), Number(m[5]), Number(m[6]), Number(m[9]), Number(m[10])];
  if (hh > 23 || mm > 59 || ss > 59 || oh > 23 || om > 59) return null;
  const fraction = m[7] ? Math.round(Number(`0${m[7]}`) * 1000) : 0;
  const offsetMs = (m[8] === "-" ? -1 : 1) * (oh * 60 + om) * 60_000;
  return dayNumber * MS_PER_DAY + (hh * 3600 + mm * 60 + ss) * 1000 + fraction - offsetMs;
}

/**
 * Tests whether an instant lies in the half-open range [start, endExclusive).
 *
 * @param instantMs - The instant in epoch milliseconds.
 * @param startMs - Inclusive start.
 * @param endMs - Exclusive end.
 * @returns True when start <= instant < end.
 */
export function IsInHalfOpenRange(instantMs: number, startMs: number, endMs: number): boolean {
  return instantMs >= startMs && instantMs < endMs;
}

/**
 * Formats a daily issue ID.
 *
 * @param date - Target date YYYY-MM-DD.
 * @returns For example daily-2026-12-16.
 */
export function FormatDailyIssueId(date: string): string {
  if (ParseDayNumber(date) === null) throw new Error(`Invalid date: ${date}`);
  return `daily-${date}`;
}

/**
 * Formats a weekly issue ID.
 *
 * @param isoYear - ISO week-numbering year.
 * @param week - ISO week number.
 * @returns For example weekly-2026-W51.
 */
export function FormatWeeklyIssueId(isoYear: number, week: number): string {
  GetIsoWeekMonday(isoYear, week);
  return `weekly-${String(isoYear).padStart(4, "0")}-W${String(week).padStart(2, "0")}`;
}

/**
 * Parses and validates an issue ID.
 *
 * @param issueId - For example daily-2026-12-16 or weekly-2026-W51.
 * @returns The parsed ID, or null if malformed or not a real date/week.
 */
export function ParseIssueId(issueId: string): ParsedIssueId | null {
  const daily = /^daily-(\d{4}-\d{2}-\d{2})$/.exec(issueId);
  if (daily) return ParseDayNumber(daily[1] as string) === null ? null : { edition: "daily", date: daily[1] as string };
  const weekly = /^weekly-(\d{4})-W(\d{2})$/.exec(issueId);
  if (weekly) {
    const [isoYear, week] = [Number(weekly[1]), Number(weekly[2])];
    try {
      GetIsoWeekMonday(isoYear, week);
    } catch {
      return null;
    }
    return { edition: "weekly", isoYear, week };
  }
  return null;
}

/**
 * Computes the half-open JST period of an issue.
 *
 * @param issueId - A valid issue ID.
 * @returns The period; daily is [date 00:00, next day 00:00), weekly is [Monday 00:00, next Monday 00:00).
 * @throws If the issue ID is invalid.
 */
export function GetIssuePeriod(issueId: string): IssuePeriod {
  const parsed = ParseIssueId(issueId);
  if (!parsed) throw new Error(`Invalid issue ID: ${issueId}`);
  const startDate = parsed.edition === "daily" ? parsed.date : GetIsoWeekMonday(parsed.isoYear, parsed.week);
  const endDate = AddDays(startDate, parsed.edition === "daily" ? 1 : 7);
  const periodStart = FormatJstMidnight(startDate);
  const periodEndExclusive = FormatJstMidnight(endDate);
  return {
    issueId,
    edition: parsed.edition,
    periodStart,
    periodEndExclusive,
    startMs: ParseOffsetDateTime(periodStart) as number,
    endMs: ParseOffsetDateTime(periodEndExclusive) as number,
  };
}

/**
 * Returns the content directory of an issue relative to the content root.
 *
 * @param issueId - A valid issue ID.
 * @returns Daily/2026/12/16 or Weekly/2026/W51 (posix separators).
 */
export function GetIssueRelativeDir(issueId: string): string {
  const parsed = ParseIssueId(issueId);
  if (!parsed) throw new Error(`Invalid issue ID: ${issueId}`);
  if (parsed.edition === "daily") {
    const [y, m, d] = parsed.date.split("-") as [string, string, string];
    return `Daily/${y}/${m}/${d}`;
  }
  return `Weekly/${String(parsed.isoYear).padStart(4, "0")}/W${String(parsed.week).padStart(2, "0")}`;
}

/**
 * Derives the issue ID from a content-root-relative issue directory.
 *
 * @param relDir - For example Daily/2026/12/16 or Weekly/2026/W51.
 * @returns The issue ID, or null if the directory does not name a valid issue.
 */
export function ParseIssueRelativeDir(relDir: string): string | null {
  const daily = /^Daily\/(\d{4})\/(\d{2})\/(\d{2})$/.exec(relDir);
  if (daily) {
    const date = `${daily[1]}-${daily[2]}-${daily[3]}`;
    return ParseDayNumber(date) === null ? null : `daily-${date}`;
  }
  const weekly = /^Weekly\/(\d{4})\/W(\d{2})$/.exec(relDir);
  if (weekly) {
    const id = `weekly-${weekly[1]}-W${weekly[2]}`;
    return ParseIssueId(id) ? id : null;
  }
  return null;
}
