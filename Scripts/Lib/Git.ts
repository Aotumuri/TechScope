// Thin wrapper around the git CLI used by the publisher and the CI commit check.
import { execFileSync } from "node:child_process";

/** Error raised when a git command fails. */
export class GitError extends Error {
  /**
   * Creates the error.
   *
   * @param args - Git arguments that failed.
   * @param stderr - Captured standard error.
   */
  constructor(
    public readonly args: string[],
    public readonly stderr: string,
  ) {
    super(`git ${args.join(" ")} failed: ${stderr.trim()}`);
    this.name = "GitError";
  }
}

/**
 * Runs git in a directory and returns trimmed standard output.
 *
 * @param cwd - Working directory.
 * @param args - Git arguments (never includes shell syntax).
 * @param input - Optional standard input.
 * @returns Trimmed standard output.
 * @throws GitError on a non-zero exit status.
 */
export function RunGit(cwd: string, args: string[], input?: string): string {
  try {
    return execFileSync("git", args, { cwd, input, encoding: "utf8", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" }, stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (e) {
    const err = e as { stderr?: Buffer | string; message: string };
    throw new GitError(args, String(err.stderr ?? err.message));
  }
}
