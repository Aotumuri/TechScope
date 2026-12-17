// Test helper: detects whether git hooks actually run in this sandbox so hook-dependent tests can skip instead of failing.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };

function RunGit(cwd: string, args: string[]): void {
  execFileSync("git", args, { cwd, stdio: "ignore", env: GIT_ENV });
}

/**
 * Probes whether a rejecting local commit hook is honored by git here.
 *
 * @returns True when a commit-msg hook that exits 1 blocks a commit.
 */
export function CanRunLocalHooks(): boolean {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "probe-local-"));
  try {
    RunGit(dir, ["init", "-q"]);
    RunGit(dir, ["config", "user.email", "p@example.com"]);
    RunGit(dir, ["config", "user.name", "P"]);
    fs.mkdirSync(path.join(dir, "hooks"));
    fs.writeFileSync(path.join(dir, "hooks", "commit-msg"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    RunGit(dir, ["config", "core.hooksPath", path.join(dir, "hooks")]);
    fs.writeFileSync(path.join(dir, "a.txt"), "a");
    RunGit(dir, ["add", "."]);
    try {
      RunGit(dir, ["commit", "-q", "-m", "probe"]);
      return false;
    } catch {
      return true;
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Probes whether a rejecting pre-receive hook of a local bare remote is honored by git here.
 *
 * @returns True when a pre-receive hook that exits 1 blocks a push.
 */
export function CanRunRemoteHooks(): boolean {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "probe-remote-"));
  try {
    const remote = path.join(base, "remote.git");
    const work = path.join(base, "work");
    fs.mkdirSync(work);
    RunGit(base, ["init", "-q", "--bare", remote]);
    fs.writeFileSync(path.join(remote, "hooks", "pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    RunGit(remote, ["config", "core.hooksPath", path.join(remote, "hooks")]);
    RunGit(work, ["init", "-q", "-b", "main"]);
    RunGit(work, ["config", "user.email", "p@example.com"]);
    RunGit(work, ["config", "user.name", "P"]);
    fs.writeFileSync(path.join(work, "a.txt"), "a");
    RunGit(work, ["add", "."]);
    RunGit(work, ["commit", "-q", "-m", "probe"]);
    RunGit(work, ["remote", "add", "origin", remote]);
    try {
      RunGit(work, ["push", "-q", "origin", "main"]);
      return false;
    } catch {
      return true;
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}
