// Backlink computation for corrections[]: groups the corrections of newer issues by the past article they point to, without modifying any past issue.
import type { CorrectionEntry, LoadedIssue } from "./Types.ts";

/** A correction notice to show on the page of a past article. */
export interface CorrectionNotice {
  /** Issue whose Metadata.json carries the correction. */
  issueId: string;
  /** The correction entry itself. */
  correction: CorrectionEntry;
}

/**
 * Collects correction notices per target article across all loaded issues.
 *
 * @param issues - Loaded issues (schema version 2 issues may carry corrections).
 * @returns Map from target article ID to its notices, oldest correction date first, ties by issue ID.
 */
export function CollectCorrectionNotices(issues: readonly LoadedIssue[]): Map<string, CorrectionNotice[]> {
  const result = new Map<string, CorrectionNotice[]>();
  for (const issue of issues) {
    for (const correction of issue.metadata?.corrections ?? []) {
      const list = result.get(correction.targetArticleId) ?? [];
      list.push({ issueId: issue.issueId, correction });
      result.set(correction.targetArticleId, list);
    }
  }
  for (const list of result.values()) list.sort((a, b) => a.correction.date.localeCompare(b.correction.date) || a.issueId.localeCompare(b.issueId));
  return result;
}
