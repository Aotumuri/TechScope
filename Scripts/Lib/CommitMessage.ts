// Commit message rules shared by the local commit-msg hook, the publisher and the CI range check: a final-paragraph Co-Authored-By trailer is mandatory.
import fs from "node:fs";
import path from "node:path";

/** Matches the subject of a publication commit. */
export const PUBLISH_SUBJECT_PATTERN = /^news: publish (daily \d{4}-\d{2}-\d{2}|weekly \d{4}-W\d{2})$/;

/**
 * Reads the required co-author ("Name <email>") from the environment or the Claude settings files.
 *
 * @param repoRoot - Repository root containing .claude/.
 * @param env - Environment to consult first (defaults to process.env).
 * @returns The co-author string, or null if none is configured.
 */
export function ReadCoauthor(repoRoot: string, env: Record<string, string | undefined> = process.env): string | null {
  const fromEnv = env.CLAUDE_COAUTHOR?.trim();
  if (fromEnv) return fromEnv;
  for (const file of ["settings.local.json", "settings.json"]) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(repoRoot, ".claude", file), "utf8")) as { env?: { CLAUDE_COAUTHOR?: string } };
      const value = parsed.env?.CLAUDE_COAUTHOR?.trim();
      if (value) return value;
    } catch {
      // missing or unreadable settings file: try the next one
    }
  }
  return null;
}

/**
 * Tests whether a message is a merge commit message (allowed without a trailer).
 *
 * @param message - Full commit message.
 * @returns True when the subject starts with "Merge ".
 */
export function IsMergeMessage(message: string): boolean {
  return /^Merge /.test(message.trimStart());
}

/**
 * Checks a commit message against the project rules.
 *
 * @param message - Full commit message (comment lines starting with # are ignored).
 * @param coauthor - Required co-author, "Name <email>".
 * @returns Problems found; an empty list means the message is acceptable.
 */
export function CheckCommitMessage(message: string, coauthor: string): string[] {
  const lines = message
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((l) => !l.startsWith("#"));
  const text = lines.join("\n").trim();
  if (text.length === 0) return ["commit message is empty"];
  if (IsMergeMessage(text)) return [];
  const paragraphs = text.split(/\n\s*\n/);
  const problems: string[] = [];
  if (paragraphs.length < 2) problems.push("message needs a blank line before the trailer block");
  const trailerBlock = (paragraphs[paragraphs.length - 1] as string).split("\n").map((l) => l.trim());
  const wanted = `co-authored-by: ${coauthor}`.toLowerCase();
  if (paragraphs.length < 2 || !trailerBlock.some((l) => l.toLowerCase() === wanted)) {
    problems.push(`missing trailer in the final paragraph: Co-Authored-By: ${coauthor}`);
  }
  return problems;
}

/**
 * Builds the commit message of an issue publication.
 *
 * @param issueId - For example daily-2026-12-16 or weekly-2026-W51.
 * @param coauthor - Co-author, "Name <email>".
 * @returns For example "news: publish daily 2026-12-16" plus a blank line and the trailer.
 */
export function BuildPublishMessage(issueId: string, coauthor: string): string {
  const m = /^(daily|weekly)-(.+)$/.exec(issueId);
  if (!m) throw new Error(`Invalid issue ID: ${issueId}`);
  return `news: publish ${m[1]} ${m[2]}\n\nCo-Authored-By: ${coauthor}\n`;
}
