// Commit scope rules shared by the CI range check: which paths a commit may touch depends on its subject (publication, correction or development).
import { GetIssueRelativeDir, ParseIssueId } from "./DateUtil.ts";
import { PUBLISH_SUBJECT_PATTERN } from "./CommitMessage.ts";

/** One changed path of a commit, as reported by `git diff-tree --name-status`. */
export interface ChangedPath {
  /** Single-letter git status such as A, M, D (renames are reported as D plus A). */
  status: string;
  path: string;
}

/** Matches the subject of a material-error correction commit. */
export const CORRECTION_SUBJECT_PATTERN = /^fix: correct material error in ((?:daily-\d{4}-\d{2}-\d{2})|(?:weekly-\d{4}-W\d{2}))$/;

/** Matches the subject of a repair commit for an issue whose publication failed verification and therefore never went live. */
export const REPAIR_SUBJECT_PATTERN = /^fix: repair failed publication of ((?:daily-\d{4}-\d{2}-\d{2})|(?:weekly-\d{4}-W\d{2}))$/;

const CONTENT_PREFIX = "Content/";

function IsContentPath(path: string): boolean {
  return path.startsWith(CONTENT_PREFIX) && path !== "Content/.gitkeep";
}

/**
 * Converts the subject of a publication commit into an issue ID.
 *
 * @param subject - For example "news: publish daily 2026-12-16".
 * @returns For example daily-2026-12-16, or null if the subject is not a publication subject.
 */
export function GetPublishedIssueId(subject: string): string | null {
  const m = PUBLISH_SUBJECT_PATTERN.exec(subject);
  if (!m) return null;
  const [edition, id] = (m[1] as string).split(" ") as [string, string];
  return `${edition}-${id}`;
}

/**
 * Checks that the files a commit changed are allowed for its subject.
 *
 * Publication commits only add files of the one issue they name; correction and repair commits only touch the one issue they name;
 * every other commit leaves Content/ alone. This is enforced in CI because hooks cannot bind commits made through connectors.
 *
 * @param subject - First line of the commit message.
 * @param changes - Changed paths of the commit.
 * @returns Problems found; an empty list means the scope is acceptable.
 */
export function CheckCommitScope(subject: string, changes: ChangedPath[]): string[] {
  const problems: string[] = [];
  const publishId = GetPublishedIssueId(subject);
  const correctionId = CORRECTION_SUBJECT_PATTERN.exec(subject)?.[1] ?? REPAIR_SUBJECT_PATTERN.exec(subject)?.[1] ?? null;
  const issueId = publishId ?? correctionId;

  if (issueId === null) {
    if (/^news:/.test(subject)) problems.push("news: commits must use the subject 'news: publish daily YYYY-MM-DD' or 'news: publish weekly YYYY-Www'");
    const touched = changes.filter((c) => IsContentPath(c.path));
    if (touched.length > 0) problems.push(`only publication or correction commits may change Content/ (touched ${touched[0]?.path}${touched.length > 1 ? ` and ${touched.length - 1} more` : ""})`);
    return problems;
  }

  if (ParseIssueId(issueId) === null) return [`invalid issue ID in subject: ${issueId}`];
  const dir = `${CONTENT_PREFIX}${GetIssueRelativeDir(issueId)}/`;
  const outside = changes.filter((c) => !c.path.startsWith(dir));
  if (outside.length > 0)
    problems.push(
      `commit changes files outside ${dir}: ${outside
        .slice(0, 3)
        .map((c) => c.path)
        .join(", ")}`,
    );
  if (changes.length === 0) problems.push("commit changes no files");

  if (publishId !== null) {
    const notAdded = changes.filter((c) => c.status !== "A");
    if (notAdded.length > 0) problems.push(`a publication commit may only add files (${notAdded[0]?.status} ${notAdded[0]?.path}); use a correction commit to change a published issue`);
    for (const required of ["Metadata.json", "Review.json", "Index.md"]) {
      if (!changes.some((c) => c.path === `${dir}${required}`)) problems.push(`publication commit does not add ${required}`);
    }
  } else if (changes.some((c) => c.status === "D")) {
    problems.push("a correction or repair commit must not delete files (published URLs stay valid)");
  }
  return problems;
}
