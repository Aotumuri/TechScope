// Unit tests for the publisher and the CI commit-range check, using throwaway git repositories and a local bare remote.
import { CanRunRemoteHooks } from "./GitHookProbe.ts";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CheckCommitRange } from "../../Scripts/CheckCommits.ts";
import { AcquirePublishLock, PublishError, PublishIssue } from "../../Scripts/Lib/Publisher.ts";
import { REPOSITORY_ROOT } from "../../Scripts/Lib/SchemaRegistry.ts";

// Isolate git from the machine's global and system configuration (signing, hooksPath, identity).
process.env.GIT_CONFIG_GLOBAL = "/dev/null";
process.env.GIT_CONFIG_NOSYSTEM = "1";

const COAUTHOR = "Alice Example <1+alice@users.noreply.github.com>";
const FIXTURES = path.join(REPOSITORY_ROOT, "Tests", "Fixtures");
const temps: string[] = [];

const Git = (cwd: string, ...args: string[]): string => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

function CloneWithIdentity(remote: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pub-work-"));
  temps.push(dir);
  Git(dir, "clone", "-q", remote, ".");
  Git(dir, "config", "user.email", "bot@example.com");
  Git(dir, "config", "user.name", "Bot");
  Git(dir, "config", "commit.gpgsign", "false");
  return dir;
}

/** Creates a bare remote with an initial main commit and returns it plus a working clone. */
function CreateRepos(): { remote: string; work: string } {
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), "pub-remote-"));
  temps.push(remote);
  Git(remote, "init", "-q", "--bare", "-b", "main");
  const seed = fs.mkdtempSync(path.join(os.tmpdir(), "pub-seed-"));
  temps.push(seed);
  Git(seed, "init", "-q", "-b", "main");
  Git(seed, "config", "user.email", "bot@example.com");
  Git(seed, "config", "user.name", "Bot");
  fs.mkdirSync(path.join(seed, "Content"));
  fs.writeFileSync(path.join(seed, "Content", ".gitkeep"), "");
  Git(seed, "add", ".");
  Git(seed, "commit", "-q", "-m", `chore: init\n\nCo-Authored-By: ${COAUTHOR}`);
  Git(seed, "remote", "add", "origin", remote);
  Git(seed, "push", "-q", "origin", "main");
  return { remote, work: CloneWithIdentity(remote) };
}

function AddFixture(work: string, rel: string): void {
  fs.mkdirSync(path.dirname(path.join(work, "Content", rel)), { recursive: true });
  fs.cpSync(path.join(FIXTURES, rel), path.join(work, "Content", rel), { recursive: true });
}

const Options = (work: string, issueId: string, push: boolean) => ({ repoDir: work, issueId, push, coauthor: COAUTHOR, fixtureMode: "require" as const });

afterEach(() => {
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("PublishIssue", () => {
  it("dry run checks everything but changes nothing", () => {
    const { remote, work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    const head = Git(work, "rev-parse", "HEAD");
    const result = PublishIssue(Options(work, "daily-2026-12-16", false));
    expect(result.status).toBe("dry-run");
    expect(result.message).toContain("news: publish daily 2026-12-16");
    expect(Git(work, "rev-parse", "HEAD")).toBe(head);
    expect(Git(remote, "rev-parse", "main")).toBe(head);
    expect(Git(work, "status", "--porcelain", "--untracked-files=all")).toContain("Content/Daily/2026/12/16/");
  });

  it("publishes one co-authored commit touching only the issue, then is a no-op", () => {
    const { remote, work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    const result = PublishIssue(Options(work, "daily-2026-12-16", true));
    expect(result.status).toBe("published");
    expect(Git(remote, "rev-parse", "main")).toBe(result.commit);
    const message = Git(work, "log", "-1", "--format=%B");
    expect(message.split("\n")[0]).toBe("news: publish daily 2026-12-16");
    expect(message).toContain(`Co-Authored-By: ${COAUTHOR}`);
    const files = Git(work, "show", "--name-only", "--format=").split("\n");
    expect(files.length).toBeGreaterThan(10);
    expect(files.every((f) => f.startsWith("Content/Daily/2026/12/16/"))).toBe(true);
    expect(Git(work, "rev-list", "--count", "HEAD")).toBe("2");
    expect(fs.existsSync(path.join(work, ".git", "techscope-publish.lock"))).toBe(false);

    const count = Git(work, "rev-list", "--count", "HEAD");
    expect(PublishIssue(Options(work, "daily-2026-12-16", true)).status).toBe("noop");
    expect(Git(work, "rev-list", "--count", "HEAD")).toBe(count);
  });

  it("publishes a weekly issue after its daily issue", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    PublishIssue(Options(work, "daily-2026-12-16", true));
    AddFixture(work, "Daily/2026/12/17");
    PublishIssue(Options(work, "daily-2026-12-17", true));
    AddFixture(work, "Weekly/2026/W51");
    const result = PublishIssue(Options(work, "weekly-2026-W51", true));
    expect(result.status).toBe("published");
    expect(Git(work, "log", "-1", "--format=%s")).toBe("news: publish weekly 2026-W51");
  });

  it("publishes a schema version 2 issue whose corrections point to a published issue, and refuses it without the target", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/17");
    expect(() => PublishIssue(Options(work, "daily-2026-12-17", true))).toThrow(/does not resolve to any known article/);
    fs.rmSync(path.join(work, "Content", "Daily", "2026", "12", "17"), { recursive: true });
    AddFixture(work, "Daily/2026/12/16");
    PublishIssue(Options(work, "daily-2026-12-16", true));
    AddFixture(work, "Daily/2026/12/17");
    expect(PublishIssue(Options(work, "daily-2026-12-17", true)).status).toBe("published");
  });

  it("refuses a weekly issue whose referenced daily issue is missing", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Weekly/2026/W51");
    expect(() => PublishIssue(Options(work, "weekly-2026-W51", true))).toThrow(/does not exist/);
    expect(Git(work, "rev-list", "--count", "HEAD")).toBe("1");
  });

  it("is a no-op when another clone already published the issue", () => {
    const { remote, work } = CreateRepos();
    const other = CloneWithIdentity(remote);
    AddFixture(other, "Daily/2026/12/16");
    PublishIssue(Options(other, "daily-2026-12-16", true));
    AddFixture(work, "Daily/2026/12/16");
    expect(PublishIssue(Options(work, "daily-2026-12-16", true)).status).toBe("noop");
  });

  it("fast-forwards onto a newer remote main without losing data", () => {
    const { remote, work } = CreateRepos();
    const other = CloneWithIdentity(remote);
    fs.writeFileSync(path.join(other, "Other.txt"), "other");
    Git(other, "add", ".");
    Git(other, "commit", "-q", "-m", `feat: other\n\nCo-Authored-By: ${COAUTHOR}`);
    Git(other, "push", "-q", "origin", "main");
    AddFixture(work, "Daily/2026/12/16");
    const result = PublishIssue(Options(work, "daily-2026-12-16", true));
    expect(result.status).toBe("published");
    expect(Git(remote, "log", "--format=%s", "-3")).toContain("feat: other");
    expect(fs.existsSync(path.join(work, "Other.txt"))).toBe(true);
    expect(Git(remote, "rev-parse", "main")).toBe(result.commit);
  });

  it("refuses to push on top of unpushed local commits", () => {
    const { work } = CreateRepos();
    fs.writeFileSync(path.join(work, "Local.txt"), "x");
    Git(work, "add", ".");
    Git(work, "commit", "-q", "-m", `feat: local\n\nCo-Authored-By: ${COAUTHOR}`);
    AddFixture(work, "Daily/2026/12/16");
    expect(() => PublishIssue(Options(work, "daily-2026-12-16", true))).toThrow(/not on origin\/main/);
  });

  it("refuses when the working tree has changes outside the target", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    fs.writeFileSync(path.join(work, "Stray.txt"), "x");
    expect(() => PublishIssue(Options(work, "daily-2026-12-16", true))).toThrow(/outside Content\/Daily\/2026\/12\/16/);
    expect(Git(work, "rev-list", "--count", "HEAD")).toBe("1");
  });

  it("refuses content edited after review and creates no commit", () => {
    const { remote, work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    const article = path.join(work, "Content", "Daily", "2026", "12", "16", "Articles", "FictChip.md");
    fs.writeFileSync(article, `${fs.readFileSync(article, "utf8")}\n追記。\n`);
    expect(() => PublishIssue(Options(work, "daily-2026-12-16", true))).toThrow(/draftDigest mismatch/);
    expect(Git(work, "rev-list", "--count", "HEAD")).toBe("1");
    expect(Git(remote, "rev-list", "--count", "main")).toBe("1");
  });

  it("refuses fixtures when publishing real content (default mode)", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    expect(() => PublishIssue({ repoDir: work, issueId: "daily-2026-12-16", push: true, coauthor: COAUTHOR })).toThrow(/fixture data is not allowed/);
  });

  it("requires a co-author and a valid issue id", () => {
    const { work } = CreateRepos();
    expect(() => PublishIssue({ repoDir: work, issueId: "daily-2026-02-30", coauthor: COAUTHOR })).toThrow(PublishError);
    expect(() => PublishIssue({ repoDir: work, issueId: "daily-2026-12-16", coauthor: "" })).toThrow(/co-author/);
  });

  it.skipIf(!CanRunRemoteHooks())("undoes its commit and keeps the files when the push is rejected (skipped when remote hooks cannot run here)", () => {
    const { remote, work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    // a pre-receive hook on the remote rejects every push
    fs.writeFileSync(path.join(remote, "hooks", "pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    Git(remote, "config", "core.hooksPath", path.join(remote, "hooks"));
    const head = Git(work, "rev-parse", "HEAD");
    expect(() => PublishIssue(Options(work, "daily-2026-12-16", true))).toThrow(/push rejected/);
    expect(Git(work, "rev-parse", "HEAD")).toBe(head);
    expect(fs.existsSync(path.join(work, "Content", "Daily", "2026", "12", "16", "Metadata.json"))).toBe(true);
  });

  it("serializes publishers with a lock", () => {
    const { work } = CreateRepos();
    AddFixture(work, "Daily/2026/12/16");
    const release = AcquirePublishLock(path.join(work, ".git", "techscope-publish.lock"));
    expect(() => PublishIssue(Options(work, "daily-2026-12-16", true))).toThrow(/another publish is in progress/);
    release();
    expect(PublishIssue(Options(work, "daily-2026-12-16", false)).status).toBe("dry-run");
  });

  it("recovers from a stale lock of a dead process", () => {
    const { work } = CreateRepos();
    fs.writeFileSync(path.join(work, ".git", "techscope-publish.lock"), "999999999\n");
    const release = AcquirePublishLock(path.join(work, ".git", "techscope-publish.lock"));
    release();
  });
});

describe("CheckCommitRange", () => {
  it("flags commits without the trailer and skips merges", () => {
    const { work } = CreateRepos();
    const base = Git(work, "rev-parse", "HEAD");
    fs.writeFileSync(path.join(work, "A.txt"), "a");
    Git(work, "add", ".");
    Git(work, "commit", "-q", "-m", `feat: good\n\nCo-Authored-By: ${COAUTHOR}`);
    fs.writeFileSync(path.join(work, "B.txt"), "b");
    Git(work, "add", ".");
    Git(work, "commit", "-q", "-m", "feat: bad");
    const result = CheckCommitRange(work, base, "HEAD", COAUTHOR);
    expect(result.checked).toBe(2);
    expect(result.failures.map((f) => f.subject)).toEqual(["feat: bad"]);

    Git(work, "checkout", "-q", "-b", "side", base);
    fs.writeFileSync(path.join(work, "C.txt"), "c");
    Git(work, "add", ".");
    Git(work, "commit", "-q", "-m", `feat: side\n\nCo-Authored-By: ${COAUTHOR}`);
    Git(work, "checkout", "-q", "main");
    Git(work, "merge", "-q", "--no-ff", "-m", "Merge branch 'side'", "side");
    const merged = CheckCommitRange(work, base, "HEAD", COAUTHOR);
    expect(merged.checked).toBe(3);
    expect(CheckCommitRange(work, "0000000000000000000000000000000000000000", "HEAD", COAUTHOR).checked).toBe(0);
  });

  it("checks the repository's own initial commit", () => {
    const first = Git(REPOSITORY_ROOT, "rev-list", "--max-parents=0", "HEAD").split("\n")[0] as string;
    const coauthor = "Aotumuri <177696764+Aotumuri@users.noreply.github.com>";
    expect(CheckCommitRange(REPOSITORY_ROOT, "", first, coauthor).failures).toEqual([]);
  });
});
