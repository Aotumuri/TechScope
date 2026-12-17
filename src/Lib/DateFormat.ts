// Date display helpers: renders offset ISO 8601 values in Asia/Tokyo for readers and in RFC 822 for RSS, reusing the shared DateUtil.
import { FormatJstDateTime, ParseOffsetDateTime } from "../../Scripts/Lib/DateUtil.ts";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A date value prepared for display. */
export interface DisplayDate {
  /** Text shown to readers, e.g. "2026-12-16 10:00 JST" or "2026-12-16". */
  text: string;
  /** Machine-readable value for the datetime attribute (original value). */
  iso: string;
  /** True when only the date is known. */
  dateOnly: boolean;
}

/**
 * Formats an ISO value (date-only or offset date-time) for display in JST.
 *
 * @param value - A YYYY-MM-DD date or an offset ISO 8601 date-time.
 * @param jstLabel - Label appended to date-times (e.g. "JST").
 * @returns The display model, or null when the value is malformed.
 */
export function FormatDisplayDate(value: string, jstLabel: string): DisplayDate | null {
  if (DATE_ONLY.test(value)) return { text: value, iso: value, dateOnly: true };
  const ms = ParseOffsetDateTime(value);
  if (ms === null) return null;
  const jst = FormatJstDateTime(ms);
  return { text: `${jst.slice(0, 10)} ${jst.slice(11, 16)} ${jstLabel}`, iso: jst, dateOnly: false };
}

/**
 * Returns the JST calendar date (YYYY-MM-DD) of a date-only or date-time value.
 *
 * @param value - A YYYY-MM-DD date or an offset ISO 8601 date-time.
 * @returns The JST date, or null when malformed.
 */
export function ToJstDate(value: string): string | null {
  if (DATE_ONLY.test(value)) return value;
  const ms = ParseOffsetDateTime(value);
  return ms === null ? null : FormatJstDateTime(ms).slice(0, 10);
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/**
 * Formats an instant as an RFC 822 date in the +0900 zone, as used by RSS.
 *
 * @param offsetDateTime - An offset ISO 8601 date-time.
 * @returns For example "Thu, 17 Dec 2026 07:00:00 +0900", or null when malformed.
 */
export function ToRfc822(offsetDateTime: string): string | null {
  const ms = ParseOffsetDateTime(offsetDateTime);
  if (ms === null) return null;
  const shifted = new Date(ms + 9 * 3_600_000);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${DAY_NAMES[shifted.getUTCDay()]}, ${pad(shifted.getUTCDate())} ${MONTH_NAMES[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())} +0900`;
}
