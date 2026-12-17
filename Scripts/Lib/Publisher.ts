// Serialized, idempotent publisher: lock, fetch, no-op check, scope check, full validation, one co-authored commit, plain push, remote SHA verification.
import fs from "node:fs";
import path from "node:path";
import { BuildPublishMessage, CheckCommitMessage, PUBLISH_SUBJECT_PATTERN, ReadCoauthor } from "./CommitMessage.ts";
import { GetIssueRelativeDir, ParseIssueId } from "./DateUtil.ts";
import { RunGit } from "./Git.ts";
import type { FixtureMode } from "./Types.ts";
import { ValidateContentRoot } from "./Validator.ts";

/** Options of PublishIssue. */
export interface PublishOptions {
  /** Repository root (working tree). */
  repoDir: string;
  /** Issue to publish, e.g. daily-2026-12-16. */
  issueId: string;
  /** True to commit and push; false (default) performs every check and stops. */
  push?: boolean;
  /** Remote name (default origin). */
  remote?: string;
  /** Branch (default main). */
  branch?: string;
  /** Content directory relative to repoDir (default Content). */
  contentDir?: string;
  /** Fixture handling; real publication always uses "forbid" (only tests override it). */
  fixtureMode?: FixtureMode;
  /** Co-author "Name <email>"; default read from CLAUDE_COAUTHOR / .claude/settings*.json. */
  coauthor?: string;
  /** Progress logger. */
  log?: (message: string) => void;
}

/** Outcome of PublishIssue. */
export interface PublishResult {
  /** noop: already published; dry-run: all checks passed, nothing changed; published: committed and pushed. */
  status: "noop" | "dry-run" | "published";
  issueId: string;
  /** Planned or created commit message. */
  message?: string;
  /** Commit SHA when published. */
  commit?: string;
}

/** Error with a message intended for operators. */
export class PublishError extends Error {
  /**
   * Creates the error.
   *
   * @param message - Operator-facing explanation.
   */
  constructor(message: string) {
    super(message);
    this.name = "PublishError";
  }
}

function IsProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * Acquires the exclusive publish lock inside the git directory.
 *
 * @param lockPath - Lock file path.
 * @returns A function that releases the lock.
 * @throws PublishError when another live publisher holds the lock.
 */
export function AcquirePublishLock(lockPath: string): () => void {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lockPath, "wx");
      fs.writeSync(fd, `${process.pid}\n`);
      fs.closeSync(fd);
      return () => fs.rmSync(lockPath, { force: true });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      const pid = Number.parseInt(fs.readFileSync(lockPath, "utf8"), 10);
      if (Number.isInteger(pid) && IsProcessAlive(pid)) throw new PublishError(`another publish is in progress (pid ${pid}, lock ${lockPath})`);
      fs.rmSync(lockPath, { force: true });
    }
  }
  throw new PublishError(`could not acquire lock ${lockPath}`);
}

function ChangedPaths(repoDir: string): string[] {
  const out = RunGit(repoDir, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
  if (out === "") return [];
  const parts = out.split("\0").filter((p) => p.length > 0);
  const paths: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i] as string;
    paths.push(entry.slice(3));
    // rename/copy entries carry a second path
    if (entry[0] === "R" || entry[0] === "C") paths.push(parts[++i] as string);
  }
  return paths;
}

/**
 * Publishes one issue as a single co-authored commit, or reports what it would do.
 *
 * @param options - Publish options.
 * @returns The outcome.
 * @throws PublishError when any precondition or verification fails; the repository is left without a stray commit.
 */
export function PublishIssue(options: PublishOptions): PublishResult {
  const { repoDir, issueId } = options;
  const log = options.log ?? ((): void => undefined);
  const remote = options.remote ?? "origin";
  const branch = options.branch ?? "main";
  const contentDir = options.contentDir ?? "Content";
  const parsed = ParseIssueId(issueId);
  if (!parsed) throw new PublishError(`invalid issue ID: ${issueId}`);
  const relDir = `${contentDir}/${GetIssueRelativeDir(issueId)}`;
  const coauthor = options.coauthor ?? ReadCoauthor(repoDir);
  if (!coauthor) throw new PublishError("no co-author configured (set CLAUDE_COAUTHOR in .claude/settings.json)");

  const gitDir = RunGit(repoDir, ["rev-parse", "--absolute-git-dir"]);
  const release = AcquirePublishLock(path.join(gitDir, "techscope-publish.lock"));
  try {
    log(`lock acquired; target ${relDir}`);
    const current = RunGit(repoDir, ["rev-parse", "--abbrev-ref", "HEAD"]);
    if (current !== branch) throw new PublishError(`must run on branch ${branch}, currently on ${current}`);

    RunGit(repoDir, ["fetch", remote, branch]);
    const remoteRef = `${remote}/${branch}`;
    const [ahead, behind] = RunGit(repoDir, ["rev-list", "--left-right", "--count", `HEAD...${remoteRef}`])
      .split(/\s+/)
      .map(Number) as [number, number];
    if (ahead > 0) throw new PublishError(`local ${branch} has ${ahead} commit(s) not on ${remoteRef}; refusing to publish on top of unpushed work`);

    // idempotency: the latest remote state decides
    if (RunGit(repoDir, ["ls-tree", "-r", "--name-only", remoteRef, "--", relDir]) !== "") {
      log(`${issueId} is already published on ${remoteRef}; nothing to do`);
      return { status: "noop", issueId };
    }
    if (!fs.existsSync(path.join(repoDir, relDir))) throw new PublishError(`issue directory not found: ${relDir}`);

    if (behind > 0) {
      if (!options.push) log(`would fast-forward ${behind} commit(s) from ${remoteRef}`);
      else {
        // the working tree must be clean outside the target for a safe fast-forward
        RunGit(repoDir, ["merge", "--ff-only", remoteRef]);
        log(`fast-forwarded ${behind} commit(s)`);
      }
    }

    const stray = ChangedPaths(repoDir).filter((p) => !p.startsWith(`${relDir}/`));
    if (stray.length > 0) throw new PublishError(`working tree has changes outside ${relDir}: ${stray.slice(0, 5).join(", ")}`);

    const report = ValidateContentRoot(path.join(repoDir, contentDir), { fixtureMode: options.fixtureMode ?? "forbid" });
    if (!report.ok) throw new PublishError(`validation failed:\n${report.errors.map((e) => `  ${e.file}: ${e.message}`).join("\n")}`);
    if (!report.issues.some((i) => i.issueId === issueId)) throw new PublishError(`issue ${issueId} was not found by the loader`);
    log(`validation passed (${report.issues.length} issue(s), ${report.warnings.length} warning(s))`);

    const message = BuildPublishMessage(issueId, coauthor);
    const subject = message.split("\n")[0] as string;
    const messageProblems = [...CheckCommitMessage(message, coauthor), ...(PUBLISH_SUBJECT_PATTERN.test(subject) ? [] : [`subject does not match the publication format: ${subject}`])];
    if (messageProblems.length > 0) throw new PublishError(`bad commit message: ${messageProblems.join("; ")}`);

    if (!options.push) {
      log(`dry run: would commit "${subject}" touching only ${relDir}/ and push to ${remoteRef}`);
      return { status: "dry-run", issueId, message };
    }

    const before = RunGit(repoDir, ["rev-parse", "HEAD"]);
    RunGit(repoDir, ["add", "--", relDir]);
    const staged = RunGit(repoDir, ["diff", "--cached", "--name-only", "-z"]).split("\0").filter(Boolean);
    if (staged.length === 0 || staged.some((p) => !p.startsWith(`${relDir}/`))) {
      RunGit(repoDir, ["reset", "-q"]);
      throw new PublishError(`staged set is not limited to ${relDir}: ${staged.join(", ")}`);
    }
    RunGit(repoDir, ["commit", "--cleanup=verbatim", "-F", "-"], message);
    const commit = RunGit(repoDir, ["rev-parse", "HEAD"]);

    // post-commit verification
    const parents = RunGit(repoDir, ["rev-list", "--parents", "-n", "1", commit]).split(" ").slice(1);
    const touched = RunGit(repoDir, ["show", "--name-only", "--format=", "-z", commit]).split("\0").filter(Boolean);
    const actualMessage = RunGit(repoDir, ["log", "-1", "--format=%B", commit]);
    const problems = [...(parents.length === 1 && parents[0] === before ? [] : ["commit is not a single child of the previous HEAD"]), ...(touched.every((p) => p.startsWith(`${relDir}/`)) ? [] : ["commit touches files outside the target issue"]), ...CheckCommitMessage(actualMessage, coauthor), ...(PUBLISH_SUBJECT_PATTERN.test(actualMessage.split("\n")[0] as string) ? [] : ["commit subject changed by a hook"])];
    if (problems.length > 0) {
      RunGit(repoDir, ["reset", "--mixed", "-q", before]);
      throw new PublishError(`post-commit verification failed (commit undone, files kept): ${problems.join("; ")}`);
    }

    try {
      RunGit(repoDir, ["push", remote, `HEAD:refs/heads/${branch}`]);
    } catch (e) {
      RunGit(repoDir, ["reset", "--mixed", "-q", before]);
      throw new PublishError(`push rejected or failed (commit undone, files kept, safe to re-run after fetching): ${(e as Error).message}`);
    }
    const remoteSha = RunGit(repoDir, ["ls-remote", remote, `refs/heads/${branch}`]).split(/\s+/)[0];
    if (remoteSha !== commit) throw new PublishError(`remote SHA ${String(remoteSha)} differs from local commit ${commit}`);
    log(`pushed ${commit} to ${remoteRef}`);
    return { status: "published", issueId, message, commit };
  } finally {
    release();
  }
}
