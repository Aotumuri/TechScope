// Unit tests for the commit scope rules enforced by the CI range check.
import { describe, expect, it } from "vitest";
import { CheckCommitScope, GetPublishedIssueId } from "../../Scripts/Lib/CommitScope.ts";

const DIR = "Content/Daily/2026/12/16/";
const ISSUE_FILES = ["Metadata.json", "Review.json", "Index.md", "Sources.json", "Articles/A.md"].map((f) => ({ status: "A", path: DIR + f }));

describe("GetPublishedIssueId", () => {
  it("maps publication subjects to issue IDs", () => {
    expect(GetPublishedIssueId("news: publish daily 2026-12-16")).toBe("daily-2026-12-16");
    expect(GetPublishedIssueId("news: publish weekly 2026-W51")).toBe("weekly-2026-W51");
    expect(GetPublishedIssueId("feat: x")).toBeNull();
  });
});

describe("CheckCommitScope", () => {
  it("accepts a complete publication commit", () => {
    expect(CheckCommitScope("news: publish daily 2026-12-16", ISSUE_FILES)).toEqual([]);
  });

  it("rejects publication commits that touch other paths or issues", () => {
    expect(CheckCommitScope("news: publish daily 2026-12-16", [...ISSUE_FILES, { status: "A", path: "src/Evil.ts" }])).not.toEqual([]);
    expect(CheckCommitScope("news: publish daily 2026-12-17", ISSUE_FILES)).not.toEqual([]);
  });

  it("rejects publication commits that modify, delete or omit required files", () => {
    expect(CheckCommitScope("news: publish daily 2026-12-16", [{ status: "M", path: DIR + "Index.md" }])).not.toEqual([]);
    expect(
      CheckCommitScope(
        "news: publish daily 2026-12-16",
        ISSUE_FILES.filter((f) => !f.path.endsWith("Review.json")),
      ),
    ).toEqual(["publication commit does not add Review.json"]);
  });

  it("allows corrections of the named issue only, without deletions", () => {
    const subject = "fix: correct material error in daily-2026-12-16";
    expect(CheckCommitScope(subject, [{ status: "M", path: DIR + "Articles/A.md" }])).toEqual([]);
    expect(CheckCommitScope(subject, [{ status: "D", path: DIR + "Articles/A.md" }])).not.toEqual([]);
    expect(CheckCommitScope(subject, [{ status: "M", path: "Content/Daily/2026/12/15/Index.md" }])).not.toEqual([]);
  });

  it("allows repair commits of the named issue only, without deletions", () => {
    const subject = "fix: repair failed publication of daily-2026-12-16";
    expect(CheckCommitScope(subject, [{ status: "M", path: DIR + "Tables/A.json" }])).toEqual([]);
    expect(CheckCommitScope(subject, [{ status: "D", path: DIR + "Tables/A.json" }])).not.toEqual([]);
    expect(CheckCommitScope(subject, [{ status: "M", path: "Content/Daily/2026/12/15/Index.md" }])).not.toEqual([]);
    expect(CheckCommitScope(subject, [{ status: "M", path: "src/Evil.ts" }])).not.toEqual([]);
  });

  it("keeps Content/ off limits to development commits and bad news subjects", () => {
    expect(CheckCommitScope("feat: add page", [{ status: "M", path: "src/pages/index.astro" }])).toEqual([]);
    expect(CheckCommitScope("chore: keep", [{ status: "A", path: "Content/.gitkeep" }])).toEqual([]);
    expect(CheckCommitScope("feat: sneaky", [{ status: "A", path: DIR + "Index.md" }])).not.toEqual([]);
    expect(CheckCommitScope("news: publish today", ISSUE_FILES)).not.toEqual([]);
  });
});
