// Unit tests for the loader, digest and validator against the valid and invalid fixtures.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LoadContentOrThrow, ContentLoadError, LoadContentRoot, ParseMarkdownFile } from "../../Scripts/Lib/ContentLoader.ts";
import { CollectCorrectionNotices } from "../../Scripts/Lib/Corrections.ts";
import { CanonicalizeJson, ComputeIssueDigest } from "../../Scripts/Lib/Digest.ts";
import { REPOSITORY_ROOT } from "../../Scripts/Lib/SchemaRegistry.ts";
import type { FixtureMode } from "../../Scripts/Lib/Types.ts";
import { ValidateContentRoot, ValidateIssueInRoot } from "../../Scripts/Lib/Validator.ts";

const FIXTURES = path.join(REPOSITORY_ROOT, "Tests", "Fixtures");
const DAILY = path.join(FIXTURES, "Daily", "2026", "12", "16");

/** Copies the fixture tree to a temp dir so a test can edit it. */
function CopyFixtures(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fx-"));
  for (const sub of ["Daily", "Weekly"]) fs.cpSync(path.join(FIXTURES, sub), path.join(dir, sub), { recursive: true });
  return dir;
}

describe("valid fixtures", () => {
  it("validate cleanly in fixture mode", () => {
    const report = ValidateContentRoot(FIXTURES, { fixtureMode: "require" });
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.issues.map((i) => i.issueId)).toEqual(["daily-2026-12-16", "daily-2026-12-17", "weekly-2026-W51"]);
    expect(report.warnings).toEqual([]);
  });

  it("are rejected as real content", () => {
    const report = ValidateContentRoot(FIXTURES, { fixtureMode: "forbid" });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.message.includes("fixture data is not allowed in real content"))).toBe(true);
  });

  it("real Content/ is valid and contains no fixture issues", () => {
    const report = ValidateContentRoot(path.join(REPOSITORY_ROOT, "Content"), { fixtureMode: "forbid" });
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.issues.every((issue) => issue.metadata?.fixture !== true)).toBe(true);
    expect(fs.existsSync(path.join(REPOSITORY_ROOT, "Content", ".gitkeep"))).toBe(true);
  });

  it("can validate one issue", () => {
    expect(ValidateIssueInRoot(FIXTURES, "weekly-2026-W51", { fixtureMode: "require" }).ok).toBe(true);
    expect(ValidateIssueInRoot(FIXTURES, "daily-2030-01-01", { fixtureMode: "require" }).ok).toBe(false);
  });
});

describe("invalid fixtures", () => {
  const root = path.join(FIXTURES, "Invalid");
  const cases = fs.readdirSync(root).sort();

  it("has the expected negative cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(20);
    for (const name of ["MissingSource", "TamperedAfterReview", "BadDate", "RawHtmlScript", "FixtureInRealContent"]) expect(cases).toContain(name);
  });

  it.each(cases)("%s is rejected with the expected message", (name) => {
    const dir = path.join(root, name);
    const expected = JSON.parse(fs.readFileSync(path.join(dir, "Expected.json"), "utf8")) as { mode: FixtureMode; messageIncludes: string };
    const report = ValidateContentRoot(dir, { fixtureMode: expected.mode });
    expect(report.ok).toBe(false);
    const all = report.errors.map((e) => e.message);
    expect(
      all.some((m) => m.includes(expected.messageIncludes)),
      `expected "${expected.messageIncludes}" in:\n${all.join("\n")}`,
    ).toBe(true);
  });

  it("isolated defects do not cascade into review digest errors (only TamperedAfterReview reports a digest mismatch)", () => {
    for (const name of cases) {
      const expected = JSON.parse(fs.readFileSync(path.join(root, name, "Expected.json"), "utf8")) as { mode: FixtureMode };
      const report = ValidateContentRoot(path.join(root, name), { fixtureMode: expected.mode });
      const digestErrors = report.errors.filter((e) => e.message.includes("draftDigest mismatch"));
      expect(digestErrors.length > 0, name).toBe(name === "TamperedAfterReview");
    }
  });
});

describe("review digest", () => {
  it("is stable, ignores Review.json and publishedAt, and detects any content change", () => {
    const dir = CopyFixtures();
    const issueDir = path.join(dir, "Daily", "2026", "12", "16");
    const base = ComputeIssueDigest(issueDir);
    expect(base).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(base).toBe(JSON.parse(fs.readFileSync(path.join(issueDir, "Review.json"), "utf8")).draftDigest);

    // Review.json itself is excluded.
    const review = JSON.parse(fs.readFileSync(path.join(issueDir, "Review.json"), "utf8"));
    review.reviewMethod = "changed";
    fs.writeFileSync(path.join(issueDir, "Review.json"), JSON.stringify(review));
    expect(ComputeIssueDigest(issueDir)).toBe(base);

    // Mutable metadata and JSON formatting do not matter.
    const metaPath = path.join(issueDir, "Metadata.json");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    meta.publishedAt = "2026-12-17T07:05:00+09:00";
    fs.writeFileSync(metaPath, JSON.stringify(meta));
    expect(ComputeIssueDigest(issueDir)).toBe(base);
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).ok).toBe(true);

    // CRLF line endings in Markdown do not matter.
    const mdPath = path.join(issueDir, "Articles", "FictChip.md");
    const md = fs.readFileSync(mdPath, "utf8");
    fs.writeFileSync(mdPath, md.replace(/\n/g, "\r\n"));
    expect(ComputeIssueDigest(issueDir)).toBe(base);

    // Any real content change does.
    fs.writeFileSync(mdPath, md.replace("発表した", "発表した。"));
    expect(ComputeIssueDigest(issueDir)).not.toBe(base);
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).errors.some((e) => e.message.includes("draftDigest mismatch"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("changes when a file is added or a chart value changes", () => {
    const dir = CopyFixtures();
    const issueDir = path.join(dir, "Daily", "2026", "12", "16");
    const base = ComputeIssueDigest(issueDir);
    fs.writeFileSync(path.join(issueDir, "Extra.txt"), "x");
    expect(ComputeIssueDigest(issueDir)).not.toBe(base);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("canonicalizes JSON key order", () => {
    expect(CanonicalizeJson({ b: 1, a: [{ d: 1, c: 2 }] })).toBe('{"a":[{"c":2,"d":1}],"b":1}');
  });
});

describe("filesystem safety", () => {
  it("rejects symbolic links in an issue", () => {
    const dir = CopyFixtures();
    const issueDir = path.join(dir, "Daily", "2026", "12", "16");
    fs.writeFileSync(path.join(dir, "Secret.md"), "secret");
    fs.symlinkSync(path.join(dir, "Secret.md"), path.join(issueDir, "Articles", "Link.md"));
    const report = ValidateContentRoot(dir, { fixtureMode: "require" });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.message.includes("symbolic links"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("reports misnamed issue directories", () => {
    const dir = CopyFixtures();
    fs.cpSync(path.join(dir, "Daily", "2026", "12", "16"), path.join(dir, "Daily", "2026", "12", "32"), { recursive: true });
    const report = ValidateContentRoot(dir, { fixtureMode: "require" });
    expect(report.errors.some((e) => e.file === "Daily/2026/12/32")).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("refuses executable front matter", () => {
    expect(() => ParseMarkdownFile("---js\n{ id: process.exit(1) }\n---\nbody")).toThrow();
    expect(ParseMarkdownFile("---\nid: a\n---\nbody").frontmatter).toEqual({ id: "a" });
  });
});

describe("loader", () => {
  it("loads typed issues for the UI", () => {
    const issues = LoadContentOrThrow(FIXTURES);
    const daily = issues.find((i) => i.issueId === "daily-2026-12-16")!;
    expect(daily.articles).toHaveLength(5);
    expect(daily.charts.map((c) => c.id).sort()).toEqual(["fx-accuracy-bar", "fx-latency-line"]);
    expect(daily.tables[0]?.id).toBe("fx-benchmark-scores");
    expect(daily.sources?.sources[0]?.id).toBe("S1");
    expect(daily.articles[0]?.body).toContain("## 概要");
    expect(daily.review?.decision).toBe("pass");
  });

  it("throws ContentLoadError for broken content and returns problems otherwise", () => {
    const broken = path.join(FIXTURES, "Invalid", "MissingArticleFile");
    expect(() => LoadContentOrThrow(broken)).toThrow(ContentLoadError);
    expect(LoadContentRoot(broken).problems.length).toBeGreaterThan(0);
    expect(LoadContentRoot(path.join(os.tmpdir(), "does-not-exist-techscope")).problems).toHaveLength(1);
  });
});

describe("weekly references", () => {
  it("flags a missing day that is declared present or declared missing while existing", () => {
    const dir = CopyFixtures();
    const metaPath = path.join(dir, "Weekly", "2026", "W51", "Metadata.json");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    meta.missingDailyDates.push("2026-12-16");
    fs.writeFileSync(metaPath, JSON.stringify(meta));
    const report = ValidateContentRoot(dir, { fixtureMode: "require" });
    expect(report.errors.some((e) => e.message.includes("exists but is declared missing"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("keeps ids globally unique across issues", () => {
    const dir = CopyFixtures();
    const metaPath = path.join(dir, "Weekly", "2026", "W51", "Metadata.json");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    meta.articles[1].id = "fx-20261216-fict-chip";
    fs.writeFileSync(metaPath, JSON.stringify(meta));
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).errors.some((e) => e.message.includes("already used by daily-2026-12-16"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe("size caps", () => {
  it("rejects an oversized Markdown file", () => {
    const dir = CopyFixtures();
    fs.appendFileSync(path.join(dir, "Daily", "2026", "12", "16", "Articles", "FictChip.md"), `\n${"あ".repeat(30000)}\n`);
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).errors.some((e) => e.message.includes("Markdown file exceeds"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("uses the daily fixture path as documented", () => {
    expect(fs.existsSync(path.join(DAILY, "Metadata.json"))).toBe(true);
  });
});

describe("schema version 2", () => {
  const V2_DIR = path.join(FIXTURES, "Daily", "2026", "12", "17");

  it("loads summary, glossary, claim kinds and diagrams for the UI", () => {
    const issue = LoadContentOrThrow(FIXTURES).find((i) => i.issueId === "daily-2026-12-17")!;
    expect(issue.metadata?.schemaVersion).toBe(2);
    expect(issue.diagrams.map((d) => d.type).sort()).toEqual(["architecture", "beforeAfter", "beforeAfter", "flowchart", "statCards", "statCards", "timeline"]);
    expect(issue.diagrams.find((d) => d.nature === "illustrative")?.id).toBe("fx-patch-example");
    const major = issue.articles[0]!;
    expect(major.summary).toContain("架空の推論エンジン");
    expect(major.glossary.map((g) => g.term)).toEqual(["KV キャッシュ", "バッチ処理"]);
    expect(major.claimKinds).toEqual(["vendor-claim", "independent-verification", "analysis"]);
    expect(issue.articles[2]!.glossary).toEqual([]);
    expect(issue.review?.reviewRoles?.map((r) => r.role)).toEqual(["fact-source", "technical", "reader"]);
    // version 1 issues expose the same fields with empty defaults
    const v1 = LoadContentOrThrow(FIXTURES).find((i) => i.issueId === "daily-2026-12-16")!;
    expect(v1.diagrams).toEqual([]);
    expect(v1.articles[0]!.summary).toBeNull();
  });

  it("includes Diagrams/ in the review digest", () => {
    const dir = CopyFixtures();
    const issueDir = path.join(dir, "Daily", "2026", "12", "17");
    const base = ComputeIssueDigest(issueDir);
    expect(base).toBe(JSON.parse(fs.readFileSync(path.join(issueDir, "Review.json"), "utf8")).draftDigest);
    const file = path.join(issueDir, "Diagrams", "FxInferStats.json");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("約1.6", "約1.7"));
    expect(ComputeIssueDigest(issueDir)).not.toBe(base);
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).errors.some((e) => e.message.includes("draftDigest mismatch"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("allows a figure to be referenced without being placed, and renders none of its own", () => {
    const issue = LoadContentOrThrow(FIXTURES).find((i) => i.issueId === "daily-2026-12-17")!;
    expect(issue.articles[0]!.body).not.toContain("{{diagram:fx-infer-architecture}}");
    expect(issue.articles[0]!.meta.diagramRefs).toContain("fx-infer-architecture");
    expect(ValidateContentRoot(FIXTURES, { fixtureMode: "require" }).ok).toBe(true);
  });

  it("downgrades unresolved correction targets to warnings for partial validation", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fx-partial-"));
    fs.mkdirSync(path.join(dir, "Daily", "2026", "12"), { recursive: true });
    fs.cpSync(V2_DIR, path.join(dir, "Daily", "2026", "12", "17"), { recursive: true });
    const strict = ValidateContentRoot(dir, { fixtureMode: "require" });
    expect(strict.errors.some((e) => e.message.includes("does not resolve to any known article"))).toBe(true);
    const partial = ValidateContentRoot(dir, { fixtureMode: "require", partial: true });
    expect(partial.errors).toEqual([]);
    expect(partial.warnings.filter((w) => w.message.includes("checked against the whole repository"))).toHaveLength(2);
    expect(partial.warnings.filter((w) => w.message.includes("relatedArticleId"))).toHaveLength(2);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("rejects an unsupported schemaVersion", () => {
    const dir = CopyFixtures();
    const metaPath = path.join(dir, "Daily", "2026", "12", "17", "Metadata.json");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    meta.schemaVersion = 3;
    fs.writeFileSync(metaPath, JSON.stringify(meta));
    expect(ValidateContentRoot(dir, { fixtureMode: "require" }).errors.some((e) => e.message.includes("unsupported schemaVersion 3"))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("computes correction backlinks without touching the past issue", () => {
    const issues = LoadContentOrThrow(FIXTURES);
    const notices = CollectCorrectionNotices(issues);
    expect([...notices.keys()].sort()).toEqual(["fx-20261216-fict-chip", "fx-20261216-nova-one-eval"]);
    expect(notices.get("fx-20261216-fict-chip")).toMatchObject([{ issueId: "daily-2026-12-17", correction: { kind: "supplement" } }]);
    const past = issues.find((i) => i.issueId === "daily-2026-12-16")!;
    expect(past.metadata?.schemaVersion).toBe(1);
    expect(past.metadata?.corrections).toBeUndefined();
  });

  describe("rules revision 2", () => {
    const WithEditedIssue = (edit: (issueDir: string) => void): ReturnType<typeof ValidateContentRoot> => {
      const dir = CopyFixtures();
      edit(path.join(dir, "Daily", "2026", "12", "17"));
      const report = ValidateContentRoot(dir, { fixtureMode: "require" });
      fs.rmSync(dir, { recursive: true, force: true });
      return report;
    };
    const EditJsonFile = (file: string, fn: (v: any) => void): void => {
      const value = JSON.parse(fs.readFileSync(file, "utf8"));
      fn(value);
      fs.writeFileSync(file, JSON.stringify(value, null, 2));
    };

    it("loads the revision and the new fields from the fixture issue", () => {
      const issue = LoadContentOrThrow(FIXTURES).find((i) => i.issueId === "daily-2026-12-17")!;
      expect(issue.metadata?.rulesRevision).toBe(2);
      expect(issue.metadata?.finalCheckedAt).toBe("2026-12-18T00:30:00+09:00");
      expect(issue.articles[0]!.meta.timeBasis?.kind).toBe("timestamped-publication");
      const reader = issue.review?.reviewRoles?.find((r) => r.role === "reader");
      expect(reader?.comprehensionChecks?.[0]?.target).toBe("fx-20261217-fict-infer");
      const architecture = issue.diagrams.find((d) => d.id === "fx-infer-architecture");
      expect(architecture?.type === "architecture" && architecture.edges.some((e) => e.bidirectional === true)).toBe(true);
      const nested = issue.diagrams.find((d) => d.id === "fx-infer-investment");
      expect(nested?.type === "statCards" && nested.cards.find((c) => c.id === "factory")?.partOf).toBe("additional");
    });

    it("keeps revision 1 content valid: the stricter rules are gated on rulesRevision", () => {
      const report = WithEditedIssue((dir) => {
        EditJsonFile(path.join(dir, "Metadata.json"), (v) => {
          delete v.rulesRevision;
          delete v.finalCheckedAt;
          for (const a of v.articles) delete a.timeBasis;
        });
        EditJsonFile(path.join(dir, "Review.json"), (v) => {
          for (const role of v.reviewRoles) {
            delete role.minorCount;
            delete role.minorOmittedCount;
            delete role.comprehensionChecks;
            for (const p of role.improvementPoints) delete p.reasonNotAddressed;
          }
        });
        const file = path.join(dir, "Articles", "FictBrowserPatch.md");
        fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("## 限界・不確実性", "【独立評価】未宣言のラベル。\n\n## 限界・不確実性"));
      });
      expect(report.errors.filter((e) => !e.message.includes("draftDigest mismatch"))).toEqual([]);
    });

    it("lets an inline label satisfy a declared claim kind without its heading", () => {
      const report = WithEditedIssue((dir) => {
        const file = path.join(dir, "Articles", "FictBrowserPatch.md");
        fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("## 発表元の主張\n\n", ""));
      });
      expect(report.errors.filter((e) => !e.message.includes("draftDigest mismatch"))).toEqual([]);
    });
  });
});
