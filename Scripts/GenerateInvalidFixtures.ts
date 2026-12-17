// Dev tool: regenerates Tests/Fixtures/Invalid/<Case>/ from the valid fixtures by applying one deliberate defect per case. Usage: pnpm tsx Scripts/GenerateInvalidFixtures.ts
import fs from "node:fs";
import path from "node:path";
import { SealReview } from "./SealReview.ts";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";
import type { FixtureMode } from "./Lib/Types.ts";

const FIXTURES = path.join(REPOSITORY_ROOT, "Tests", "Fixtures");
const DAILY = "Daily/2026/12/16";
const WEEKLY = "Weekly/2026/W51";

/** One negative fixture: a defect applied to a copy of the valid fixtures. */
interface InvalidCase {
  name: string;
  mode: FixtureMode;
  /** Substring that must appear in at least one validation error. */
  expected: string;
  /** Issue directory kept in the case (the other edition is dropped unless keepBoth). */
  issue: "daily" | "weekly";
  /** Re-seal Review.json after the mutation so only the intended defect remains. */
  seal: boolean;
  /** Applies the defect; receives the case root. */
  mutate: (root: string) => void;
}

const ReadText = (root: string, rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const WriteText = (root: string, rel: string, text: string): void => fs.writeFileSync(path.join(root, rel), text);
const EditText = (root: string, rel: string, from: string | RegExp, to: string): void => {
  const before = ReadText(root, rel);
  const after = before.replace(from, to);
  if (before === after) throw new Error(`Mutation had no effect: ${rel} / ${String(from)}`);
  WriteText(root, rel, after);
};
const EditJson = (root: string, rel: string, fn: (value: any) => void): void => {
  const value = JSON.parse(ReadText(root, rel));
  fn(value);
  WriteText(root, rel, `${JSON.stringify(value, null, 2)}\n`);
};

const CASES: InvalidCase[] = [
  { name: "MissingSource", mode: "require", expected: "sourceId S2 does not resolve", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Sources.json`, (v) => (v.sources = v.sources.filter((s: { id: string }) => s.id !== "S2"))) },
  { name: "UnresolvedCitation", mode: "require", expected: "citation [S9] does not resolve", issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "[S4]。", "[S4] [S9]。") },
  { name: "TamperedAfterReview", mode: "require", expected: "draftDigest mismatch", issue: "daily", seal: false, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "発表した", "発表したと主張した") },
  { name: "BadDate", mode: "require", expected: "schema", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Metadata.json`, (v) => (v.scheduledAt = "2026-12-17 07:00")) },
  { name: "ImpossibleDate", mode: "require", expected: "periodStart must be", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Metadata.json`, (v) => (v.periodStart = "2026-13-16T00:00:00+09:00")) },
  { name: "WrongPeriod", mode: "require", expected: "periodEndExclusive must be", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Metadata.json`, (v) => (v.periodEndExclusive = "2026-12-16T23:59:59+09:00")) },
  { name: "RawHtmlScript", mode: "require", expected: "raw HTML is not allowed", issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "## 出典", "<script>alert(1)</script>\n\n## 出典") },
  { name: "Iframe", mode: "require", expected: "raw HTML is not allowed", issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "## 出典", '<iframe src="https://example.com/x"></iframe>\n\n## 出典') },
  { name: "DangerousLink", mode: "require", expected: "link scheme or target is not allowed", issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "## 出典", "[click](javascript:alert(1))\n\n## 出典") },
  { name: "MdxImport", mode: "require", expected: "MDX import/export is not allowed", issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/FictChip.md`, "## 出典", "import Widget from './Widget.jsx'\n\n## 出典") },
  { name: "PathTraversal", mode: "require", expected: "schema", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Metadata.json`, (v) => (v.articles[3].path = "Articles/../../Secret.md")) },
  { name: "MissingArticleFile", mode: "require", expected: "file is missing", issue: "daily", seal: true, mutate: (r) => fs.rmSync(path.join(r, `${DAILY}/Articles/FictChip.md`)) },
  { name: "DuplicateArticleId", mode: "require", expected: "duplicate article id", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Metadata.json`, (v) => (v.articles[4].id = v.articles[3].id)) },
  { name: "MissingSection", mode: "require", expected: 'missing required section "## 限界・不確実性"', issue: "daily", seal: true, mutate: (r) => EditText(r, `${DAILY}/Articles/NovaOneEval.md`, "## 限界・不確実性", "## 補足") },
  { name: "UnexpectedFile", mode: "require", expected: "unexpected file", issue: "daily", seal: true, mutate: (r) => WriteText(r, `${DAILY}/Notes.txt`, "private working notes\n") },
  { name: "NotAccessibleCitation", mode: "require", expected: "not-accessible", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Sources.json`, (v) => (v.sources[0].accessStatus = "not-accessible")) },
  { name: "ReviewFailed", mode: "require", expected: "unresolvedMajorCount is 1", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Review.json`, (v) => (v.unresolvedMajorCount = 1)) },
  { name: "SingleReviewer", mode: "require", expected: "at least 2 independent review runs", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Review.json`, (v) => (v.reviewerCount = 1)) },
  { name: "FixtureInRealContent", mode: "forbid", expected: "fixture data is not allowed in real content", issue: "daily", seal: false, mutate: () => undefined },
  { name: "FixtureFlagMissing", mode: "require", expected: "fixture data must set fixture: true", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Charts/FxLatencyLine.json`, (v) => delete v.fixture) },
  {
    name: "PlaceholderHostInRealContent",
    mode: "forbid",
    expected: 'placeholder host "example.com"',
    issue: "daily",
    seal: true,
    mutate: (r) => {
      // Strip every fixture flag so only the placeholder hosts give the content away.
      for (const rel of ["Metadata.json", "Sources.json", "Review.json", "Charts/FxAccuracyBar.json", "Charts/FxLatencyLine.json", "Tables/FxBenchmarkScores.json"]) EditJson(r, `${DAILY}/${rel}`, (v) => delete v.fixture);
      for (const rel of ["Index.md", "Articles/NovaOneEval.md", "Articles/FictDb42.md", "Articles/FictAdvisory.md", "Articles/FictChip.md", "Articles/FictProtocol.md"]) EditText(r, `${DAILY}/${rel}`, /fixture: true\n/, "");
    },
  },
  { name: "ChartValueOutOfRange", mode: "require", expected: "above max 100", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Tables/FxBenchmarkScores.json`, (v) => (v.rows[0].accuracy = 184)) },
  { name: "ChartMissingUnit", mode: "require", expected: "schema", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Charts/FxLatencyLine.json`, (v) => delete v.y.unit) },
  { name: "ChartInventedValue", mode: "require", expected: "y must be a finite number or null", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Charts/FxLatencyLine.json`, (v) => (v.rows[1].medianLatency = "約11")) },
  { name: "TableTypeMismatch", mode: "require", expected: "not a valid integer", issue: "daily", seal: true, mutate: (r) => EditJson(r, `${DAILY}/Tables/FxBenchmarkScores.json`, (v) => (v.rows[0].latencyMs = 420.5)) },
  { name: "WeeklyMissingDaily", mode: "require", expected: "dailyRef daily-2026-12-16 does not exist", issue: "weekly", seal: true, mutate: () => undefined },
  { name: "WeeklyBadWeekDate", mode: "require", expected: "outside weekly-2026-W51", issue: "weekly", seal: true, mutate: (r) => EditJson(r, `${WEEKLY}/Metadata.json`, (v) => (v.missingDailyDates[0] = "2026-12-21")) },
  { name: "RelatedArticleMissing", mode: "require", expected: "does not resolve to any known article", issue: "weekly", seal: true, mutate: () => undefined },
];

/**
 * Writes all negative fixtures below Tests/Fixtures/Invalid.
 */
export function GenerateInvalidFixtures(): void {
  const invalidRoot = path.join(FIXTURES, "Invalid");
  fs.rmSync(invalidRoot, { recursive: true, force: true });
  for (const c of CASES) {
    const root = path.join(invalidRoot, c.name);
    const rel = c.issue === "daily" ? DAILY : WEEKLY;
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.cpSync(path.join(FIXTURES, rel), path.join(root, rel), { recursive: true });
    c.mutate(root);
    if (c.seal) SealReview(path.join(root, rel));
    fs.writeFileSync(path.join(root, "Expected.json"), `${JSON.stringify({ mode: c.mode, messageIncludes: c.expected }, null, 2)}\n`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  GenerateInvalidFixtures();
  console.log(`Generated ${CASES.length} invalid fixtures.`);
}
