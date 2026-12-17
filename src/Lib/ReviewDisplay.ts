// Review display model: picks Japanese texts (nameJa, summaryJa, findingJa, ...) for Japanese pages and falls back to the English fields; version 1 reviews show the original fields.
import type { ComprehensionCheck, ImprovementPoint, ReviewRecord, ReviewRole } from "../../Scripts/Lib/Types.ts";
import { CURRENT_LOCALE, type Locale } from "../I18n/Index.ts";

/** An improvement point ready for display. */
export interface PointView {
  target: string;
  severity: "major" | "minor";
  finding: string;
  suggestion: string;
  addressed: boolean;
  /** Why the point was left as it is; null when addressed or not recorded. */
  reasonNotAddressed: string | null;
}

/** Counts of minor findings of one role: all raised, those listed in the public record and those kept in the private operations record. */
export interface MinorCountsView {
  total: number;
  listed: number;
  omitted: number;
}

/** One reviewer role ready for display. */
export interface RoleView {
  role: ReviewRole;
  decision: "pass" | "fail";
  majorCount: number;
  summary: string | null;
  points: PointView[];
  /** Null when the record has no minor counts (published issues before rules revision 2). */
  minor: MinorCountsView | null;
  /** Reader role only: own-words comprehension checks, limited to the shown targets; empty otherwise. */
  comprehensionChecks: ComprehensionCheck[];
}

/** One review check ready for display. */
export interface CheckView {
  name: string;
  result: "pass" | "fail";
  note: string | null;
}

/** A whole review ready for display. */
export interface ReviewView {
  decision: "pass" | "fail";
  method: string;
  reviewedAt: string;
  reviewerCount: number;
  unresolvedMajorCount: number;
  summary: string | null;
  checks: CheckView[];
  /** Empty for version 1 reviews. */
  roles: RoleView[];
  /** Words on the private operations records that exist; null when absent. */
  privateRecordNote: string | null;
}

type JaCheck = ReviewRecord["checks"][number] & { nameJa?: string; noteJa?: string };

function Pick(locale: Locale, ja: string | undefined, en: string | undefined): string | null {
  const text = locale === "ja" ? (ja ?? en) : (en ?? ja);
  return text === undefined || text === "" ? null : text;
}

/**
 * Builds the display model of a review.
 *
 * @param review - The review record (version 1 or 2).
 * @param locale - Display locale; Japanese uses the *Ja fields when present.
 * @param only - When given, improvement points are limited to these targets (role summaries stay).
 * @returns The display model.
 */
export function BuildReviewView(review: ReviewRecord, locale: Locale = CURRENT_LOCALE, only?: ReadonlySet<string>): ReviewView {
  const point = (p: ImprovementPoint): PointView => ({ target: p.target, severity: p.severity, finding: Pick(locale, p.findingJa, p.finding) ?? "", suggestion: Pick(locale, p.suggestionJa, p.suggestion) ?? "", addressed: p.addressed, reasonNotAddressed: p.addressed ? null : (p.reasonNotAddressed ?? null) });
  return {
    decision: review.decision,
    method: review.reviewMethod,
    reviewedAt: review.reviewedAt,
    reviewerCount: review.reviewerCount,
    unresolvedMajorCount: review.unresolvedMajorCount,
    summary: locale === "ja" ? (review.summaryJa ?? null) : null,
    checks: (review.checks as JaCheck[]).map((c) => ({ name: Pick(locale, c.nameJa, c.name) ?? c.name, result: c.result, note: Pick(locale, c.noteJa, c.note) })),
    roles: (review.reviewRoles ?? []).map((r) => ({
      role: r.role,
      decision: r.decision,
      majorCount: r.majorCount,
      summary: locale === "ja" ? (r.summaryJa ?? null) : null,
      points: r.improvementPoints.filter((p) => only === undefined || only.has(p.target)).map(point),
      minor: r.minorCount === undefined ? null : { total: r.minorCount, listed: r.minorCount - (r.minorOmittedCount ?? 0), omitted: r.minorOmittedCount ?? 0 },
      comprehensionChecks: (r.comprehensionChecks ?? []).filter((c) => only === undefined || only.has(c.target)),
    })),
    privateRecordNote: review.privateRecordNote ?? null,
  };
}
