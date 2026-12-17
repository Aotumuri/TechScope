// Display helpers for issues: human-readable period labels in JST, derived from the half-open period.
import { AddDays } from "../../Scripts/Lib/DateUtil.ts";
import { T } from "../I18n/Index.ts";
import { ToJstDate } from "./DateFormat.ts";
import type { SiteIssue } from "./Site.ts";

/**
 * Builds the reader-facing label of an issue's period, e.g. "2026-12-16 (JST)" or "2026-12-14 〜 2026-12-20 (JST)".
 * The exclusive end is shown as its last included day so readers see inclusive dates.
 *
 * @param issue - The issue.
 * @returns The label.
 */
export function PeriodLabel(issue: SiteIssue): string {
  const start = ToJstDate(issue.meta.periodStart) ?? issue.key;
  const endExclusive = ToJstDate(issue.meta.periodEndExclusive) ?? start;
  const lastDay = AddDays(endExclusive, -1);
  const jst = T("date.unit.jst");
  return start === lastDay ? `${start} (${jst})` : `${T("date.weekRange", { start, end: lastDay })} (${jst})`;
}

/**
 * Builds a localized title for a year-month group.
 *
 * @param date - A YYYY-MM-DD date.
 * @returns The year and month parts.
 */
export function SplitYearMonth(date: string): { year: string; month: string } {
  return { year: date.slice(0, 4), month: date.slice(5, 7) };
}
