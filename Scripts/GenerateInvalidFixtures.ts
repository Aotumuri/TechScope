// Dev tool: regenerates Tests/Fixtures/Invalid/<Case>/ from the valid fixtures by applying one deliberate defect per case. Usage: pnpm tsx Scripts/GenerateInvalidFixtures.ts
import fs from "node:fs";
import path from "node:path";
import { SealReview } from "./SealReview.ts";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";
import type { FixtureMode } from "./Lib/Types.ts";

const FIXTURES = path.join(REPOSITORY_ROOT, "Tests", "Fixtures");
const DAILY = "Daily/2026/12/16";
const DAILY_V2 = "Daily/2026/12/17";
const WEEKLY = "Weekly/2026/W51";

/** One negative fixture: a defect applied to a copy of the valid fixtures. */
interface InvalidCase {
  name: string;
  mode: FixtureMode;
  /** Substring that must appear in at least one validation error. */
  expected: string;
  /** Issue directories kept in the case: the schema v1 daily, the weekly, or the schema v2 daily together with the v1 daily it corrects. */
  issue: "daily" | "weekly" | "dailyV2";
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

const FIGURE = `${DAILY_V2}/Articles/FictInferEngine.md`;
const REVIEW_V2 = `${DAILY_V2}/Review.json`;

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
  { name: "V2UnresolvedDirective", mode: "require", expected: "does not resolve to a chart of this issue", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "{{chart:fx-infer-throughput}}", "{{chart:fx-no-such-chart}}") },
  { name: "V2DirectiveNotListed", mode: "require", expected: "is placed but not listed in diagramRefs", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.articles[0].diagramRefs = v.articles[0].diagramRefs.filter((id: string) => id !== "fx-infer-stats"))) },
  { name: "V2DirectiveInline", mode: "require", expected: "figure directive must be alone on its line", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "次の図に示す（概念図）。", "次の図 {{diagram:fx-infer-pipeline}} に示す（概念図）。") },
  { name: "V2UnknownDirective", mode: "require", expected: "unknown directive", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "{{table:fx-infer-conditions}}", "{{figure:fx-infer-conditions}}") },
  { name: "V2DirectivePlacedTwice", mode: "require", expected: "is placed more than once", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "{{chart:fx-infer-throughput}}", "{{chart:fx-infer-throughput}}\n\n{{chart:fx-infer-throughput}}") },
  { name: "V2MissingSummary", mode: "require", expected: "missing summary", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, /summary: .*\n/, "") },
  { name: "V2ClaimSectionMissing", mode: "require", expected: 'the section "## 独立した検証・反証" is missing', issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "## 独立した検証・反証", "## 第三者の測定") },
  { name: "V2MajorWithoutAnalysis", mode: "require", expected: "must declare claimKinds including analysis", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, FIGURE, "  - analysis\n", "") },
  { name: "V2MissingReaderRole", mode: "require", expected: "missing required review role: reader", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewRoles = v.reviewRoles.filter((x: { role: string }) => x.role !== "reader"))) },
  { name: "V2OnlyTwoReviewers", mode: "require", expected: "at least 3 independent review runs", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewerCount = 2)) },
  { name: "V2SharedReviewerRun", mode: "require", expected: "reviewerRunId is shared by several roles", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewRoles[2].reviewerRunId = v.reviewRoles[0].reviewerRunId)) },
  {
    name: "V2MajorPointUnaddressed",
    mode: "require",
    expected: "major improvement point is not addressed",
    issue: "dailyV2",
    seal: true,
    mutate: (r) =>
      EditJson(r, REVIEW_V2, (v) => {
        v.reviewRoles[2].improvementPoints[0].addressed = false;
        v.unresolvedMajorCount = 1;
      }),
  },
  { name: "V2IllustrativeWithoutNature", mode: "require", expected: "must have required property 'nature'", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxPatchExample.json`, (v) => delete v.nature) },
  { name: "V2IllustrativeStatCards", mode: "require", expected: "statCards must be measured or reported", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferStats.json`, (v) => (v.nature = "illustrative")) },
  { name: "V2DiagramEdgeUnknownNode", mode: "require", expected: "edge target does not resolve to a node", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferPipeline.json`, (v) => (v.edges[0].to = "nowhere")) },
  { name: "V2DiagramUrlInText", mode: "require", expected: "must not contain URLs, HTML or code", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferArchitecture.json`, (v) => (v.nodes[0].note = "詳細は https://evil.test/x を参照")) },
  { name: "V2DiagramHtmlInText", mode: "require", expected: "schema", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferPipeline.json`, (v) => (v.nodes[0].label = "<b>受信</b>")) },
  { name: "V2DiagramFieldForWrongType", mode: "require", expected: "schema", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferBeforeAfter.json`, (v) => (v.nodes = [{ id: "a", label: "x" }])) },
  { name: "V2DiagramUnresolvedRef", mode: "require", expected: "diagramRef fx-no-such-diagram does not resolve", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => v.articles[2].diagramRefs.push("fx-no-such-diagram")) },
  { name: "V2CorrectionTargetMissing", mode: "require", expected: "does not resolve to any known article", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.corrections[0].targetArticleId = "fx-20990101-no-such-article")) },
  { name: "V2CorrectionTargetSameIssue", mode: "require", expected: "must point to articles of past issues", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.corrections[0].targetArticleId = "fx-20261217-fict-patch")) },
  { name: "V2CorrectionWithoutSource", mode: "require", expected: "schema", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.corrections[0].sourceIds = [])) },
  { name: "V2FinalCheckedAtMissing", mode: "require", expected: "finalCheckedAt is required", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => delete v.finalCheckedAt) },
  { name: "V2FinalCheckedAtBeforePeriodEnd", mode: "require", expected: "finalCheckedAt is before the end of the period", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.finalCheckedAt = "2026-12-17T23:00:00+09:00")) },
  { name: "V2FinalCheckedAtAfterPrepared", mode: "require", expected: "finalCheckedAt is later than preparedAt", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.finalCheckedAt = "2026-12-18T01:00:00+09:00")) },
  { name: "V2UnsupportedRulesRevision", mode: "require", expected: "schema", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.rulesRevision = 3)) },
  { name: "V2MissingTimeBasis", mode: "require", expected: "missing timeBasis", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => delete v.articles[0].timeBasis) },
  { name: "V2TimeBasisInferenceWithDatetime", mode: "require", expected: "cannot support datePrecision datetime", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => (v.articles[0].timeBasis = { kind: "date-only-inference", note: "米国の日付から推定した。" })) },
  {
    name: "V2TimeBasisUnknownWithoutNote",
    mode: "require",
    expected: "needs a note that states the limitation",
    issue: "dailyV2",
    seal: true,
    mutate: (r) =>
      EditJson(r, `${DAILY_V2}/Metadata.json`, (v) => {
        v.articles[0].timeBasis = { kind: "unknown" };
        v.articles[0].datePrecision = "date";
        v.articles[0].eventAt = "2026-12-17";
        v.articles[0].announcedAt = "2026-12-17";
      }),
  },
  { name: "V2UndeclaredInlineLabel", mode: "require", expected: "inline claim label of kind independent-verification is not declared", issue: "dailyV2", seal: true, mutate: (r) => EditText(r, `${DAILY_V2}/Articles/FictBrowserPatch.md`, "## 限界・不確実性", "【独立評価】第三者による確認は見つかっていない。\n\n## 限界・不確実性") },
  { name: "V2MinorCountMismatch", mode: "require", expected: "minorCount 7 does not equal", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewRoles[2].minorCount = 7)) },
  { name: "V2MinorCountMissing", mode: "require", expected: "minorCount and minorOmittedCount are required", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => delete v.reviewRoles[0].minorCount) },
  { name: "V2UnaddressedWithoutReason", mode: "require", expected: "unaddressed point needs reasonNotAddressed", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => delete v.reviewRoles[2].improvementPoints[2].reasonNotAddressed) },
  { name: "V2ComprehensionChecksMissing", mode: "require", expected: "reader role needs comprehensionChecks", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => delete v.reviewRoles[2].comprehensionChecks) },
  { name: "V2ComprehensionCheckMajorMissing", mode: "require", expected: "has no entry for major article fx-20261217-fict-infer", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewRoles[2].comprehensionChecks = [])) },
  { name: "V2ComprehensionCheckUnknownTarget", mode: "require", expected: "target does not resolve to an article of this issue", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.reviewRoles[2].comprehensionChecks[0].target = "fx-20261217-no-such-article")) },
  { name: "V2PrivateRecordNoteWithUrl", mode: "require", expected: "privateRecordNote must describe", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, REVIEW_V2, (v) => (v.privateRecordNote = "候補記録は https://private.test/log にある")) },
  { name: "V2CardPartOfCycle", mode: "require", expected: "partOf forms a cycle", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferInvestment.json`, (v) => (v.cards[1].partOf = "factory")) },
  { name: "V2CardPartOfUnknown", mode: "require", expected: "partOf does not resolve to a card id", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferInvestment.json`, (v) => (v.cards[2].partOf = "nowhere")) },
  { name: "V2CardPartOfSelf", mode: "require", expected: "partOf points to the card itself", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferInvestment.json`, (v) => (v.cards[2].partOf = "factory")) },
  { name: "V2CardDuplicateId", mode: "require", expected: "duplicate card id", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferInvestment.json`, (v) => (v.cards[1].id = "before")) },
  { name: "V2BidirectionalOnWrongType", mode: "require", expected: "schema", issue: "dailyV2", seal: true, mutate: (r) => EditJson(r, `${DAILY_V2}/Diagrams/FxInferInvestment.json`, (v) => (v.edges = [{ from: "a", to: "b", bidirectional: true }])) },
  {
    name: "V2DiagramsInV1Issue",
    mode: "require",
    expected: "unexpected file or directory in issue directory",
    issue: "daily",
    seal: true,
    mutate: (r) => {
      fs.mkdirSync(path.join(r, `${DAILY}/Diagrams`));
      fs.copyFileSync(path.join(FIXTURES, `${DAILY_V2}/Diagrams/FxInferStats.json`), path.join(r, `${DAILY}/Diagrams/FxInferStats.json`));
    },
  },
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
    const kept = c.issue === "daily" ? [DAILY] : c.issue === "weekly" ? [WEEKLY] : [DAILY, DAILY_V2];
    for (const rel of kept) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.cpSync(path.join(FIXTURES, rel), path.join(root, rel), { recursive: true });
    }
    c.mutate(root);
    if (c.seal) for (const rel of kept) SealReview(path.join(root, rel));
    fs.writeFileSync(path.join(root, "Expected.json"), `${JSON.stringify({ mode: c.mode, messageIncludes: c.expected }, null, 2)}\n`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  GenerateInvalidFixtures();
  console.log(`Generated ${CASES.length} invalid fixtures.`);
}
