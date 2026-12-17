// Unit tests for the commit message rules (TypeScript implementation and the shared shell hook script).
import { CanRunLocalHooks } from "./GitHookProbe.ts";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BuildPublishMessage, CheckCommitMessage, PUBLISH_SUBJECT_PATTERN, ReadCoauthor } from "../../Scripts/Lib/CommitMessage.ts";
import { REPOSITORY_ROOT } from "../../Scripts/Lib/SchemaRegistry.ts";

// Isolate git from the machine's global and system configuration (signing, hooksPath, identity).
process.env.GIT_CONFIG_GLOBAL = "/dev/null";
process.env.GIT_CONFIG_NOSYSTEM = "1";

const COAUTHOR = "Alice Example <1+alice@users.noreply.github.com>";

describe("CheckCommitMessage", () => {
  it("accepts a message with the trailer in the final paragraph", () => {
    expect(CheckCommitMessage(`feat: x\n\nbody\n\nCo-Authored-By: ${COAUTHOR}\nClaude-Session: https://example.com/s\n`, COAUTHOR)).toEqual([]);
    expect(CheckCommitMessage(`feat: x\n\nco-authored-by: ${COAUTHOR.toLowerCase()}`, COAUTHOR)).toEqual([]);
  });

  it("rejects missing, wrong, misplaced and subject-only trailers", () => {
    expect(CheckCommitMessage("feat: x\n\nbody\n", COAUTHOR)).not.toEqual([]);
    expect(CheckCommitMessage(`feat: x\n\nCo-Authored-By: Mallory <m@example.com>\n`, COAUTHOR)).not.toEqual([]);
    expect(CheckCommitMessage(`Co-Authored-By: ${COAUTHOR}\n\nfeat: x\n`, COAUTHOR)).not.toEqual([]);
    expect(CheckCommitMessage(`feat: x\nCo-Authored-By: ${COAUTHOR}\n`, COAUTHOR)).not.toEqual([]);
    expect(CheckCommitMessage("", COAUTHOR)).not.toEqual([]);
  });

  it("allows merge commits and ignores comment lines", () => {
    expect(CheckCommitMessage("Merge branch 'x' into main\n", COAUTHOR)).toEqual([]);
    expect(CheckCommitMessage(`feat: x\n\nCo-Authored-By: ${COAUTHOR}\n# comment\n`, COAUTHOR)).toEqual([]);
  });

  it("builds publication messages that satisfy the rules", () => {
    for (const [id, subject] of [
      ["daily-2026-12-16", "news: publish daily 2026-12-16"],
      ["weekly-2026-W51", "news: publish weekly 2026-W51"],
    ] as const) {
      const message = BuildPublishMessage(id, COAUTHOR);
      expect(message.split("\n")[0]).toBe(subject);
      expect(PUBLISH_SUBJECT_PATTERN.test(subject)).toBe(true);
      expect(CheckCommitMessage(message, COAUTHOR)).toEqual([]);
    }
  });
});

describe("ReadCoauthor", () => {
  it("prefers the environment and falls back to settings.json", () => {
    expect(ReadCoauthor("/nonexistent", { CLAUDE_COAUTHOR: COAUTHOR })).toBe(COAUTHOR);
    expect(ReadCoauthor(REPOSITORY_ROOT, {})).toMatch(/^.+ <.+@.+>$/);
    expect(ReadCoauthor("/nonexistent", {})).toBeNull();
  });
});

describe("CheckCommitMessage.sh", () => {
  const script = path.join(REPOSITORY_ROOT, "Scripts", "CheckCommitMessage.sh");
  const run = (message: string): number | null => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "msg-"));
    const file = path.join(dir, "MSG");
    fs.writeFileSync(file, message);
    const result = spawnSync("bash", [script, file], { env: { ...process.env, CLAUDE_COAUTHOR: COAUTHOR }, encoding: "utf8" });
    fs.rmSync(dir, { recursive: true, force: true });
    return result.status;
  };

  it("matches the TypeScript rules", () => {
    expect(run(`feat: x\n\nCo-Authored-By: ${COAUTHOR}\n`)).toBe(0);
    expect(run(`feat: x\n\nbody\n\nCo-Authored-By: ${COAUTHOR}\nClaude-Session: s\n# c\n`)).toBe(0);
    expect(run("Merge branch 'x'\n")).toBe(0);
    expect(run("feat: x\n")).toBe(1);
    expect(run(`feat: x\nCo-Authored-By: ${COAUTHOR}\n`)).toBe(1);
    expect(run("feat: x\n\nCo-Authored-By: Mallory <m@example.com>\n")).toBe(1);
    expect(run("")).toBe(1);
  });

  it.skipIf(!CanRunLocalHooks())("works as the commit-msg hook of a real repository (skipped when git hooks cannot run here)", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-"));
    const git = (...args: string[]): string => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CLAUDE_COAUTHOR: COAUTHOR } });
    git("init", "-q", "-b", "main");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "T");
    fs.mkdirSync(path.join(dir, ".githooks"));
    fs.copyFileSync(path.join(REPOSITORY_ROOT, ".githooks", "commit-msg"), path.join(dir, ".githooks", "commit-msg"));
    fs.chmodSync(path.join(dir, ".githooks", "commit-msg"), 0o755);
    fs.mkdirSync(path.join(dir, "Scripts"));
    fs.copyFileSync(script, path.join(dir, "Scripts", "CheckCommitMessage.sh"));
    fs.chmodSync(path.join(dir, "Scripts", "CheckCommitMessage.sh"), 0o755);
    git("config", "core.hooksPath", ".githooks");
    fs.writeFileSync(path.join(dir, "a.txt"), "a");
    git("add", ".");
    expect(() => git("commit", "-q", "-m", "feat: no trailer")).toThrow();
    expect(() => git("commit", "-q", "-m", `feat: with trailer\n\nCo-Authored-By: ${COAUTHOR}`)).not.toThrow();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
