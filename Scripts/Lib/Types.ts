// Shared TypeScript types for TechScope content (schema versions 1 and 2): issue metadata, sources, charts, tables, diagrams, review records and the loaded in-memory model.

/** Edition kind of an issue. */
export type Edition = "daily" | "weekly";

/** Article importance level. */
export type Importance = "major" | "notable" | "brief";

/** Precision of an article's eventAt value. */
export type DatePrecision = "datetime" | "date" | "unknown";

/** Basis of an article's event time (schema version 2): how the date or time was established. */
export type TimeBasisKind = "official-api" | "page-metadata" | "timestamped-publication" | "secondary-report" | "date-only-inference" | "unknown";

/** How the event time of an article was established, with an optional note on limits and uncertainty (schema version 2). */
export interface TimeBasis {
  kind: TimeBasisKind;
  /** Required (non-empty) when kind is date-only-inference or unknown at rules revision 2: states the limitation. */
  note?: string;
}

/** Metadata of one article, as listed in Metadata.json. */
export interface ArticleMetadata {
  id: string;
  path: string;
  titleJa: string;
  originalTitle?: string;
  category: string;
  tags: string[];
  importance: Importance;
  eventAt: string | null;
  announcedAt: string | null;
  datePrecision: DatePrecision;
  firstReportedLate?: boolean;
  sourceIds: string[];
  relatedArticleIds: string[];
  chartRefs: string[];
  tableRefs: string[];
  correctionRefs: string[];
  /** Schema version 2: diagrams of the issue that this article uses. Absent in version 1. */
  diagramRefs?: string[];
  /** Schema version 2: how eventAt was established; required for major and notable articles from rules revision 2. */
  timeBasis?: TimeBasis;
}

/** Schema version of an issue; every file of the issue carries the same value. */
export type ContentSchemaVersion = 1 | 2;

/** Kind of a correction entry in Metadata.json (schema version 2). */
export type CorrectionKind = "minor" | "supplement";

/** A minor correction or supplement that points to an article of a past issue (schema version 2). */
export interface CorrectionEntry {
  targetArticleId: string;
  kind: CorrectionKind;
  /** Date or offset date-time of the correction. */
  date: string;
  summary: string;
  reason: string;
  sourceIds: string[];
}

/** Kinds of claims an article may separate into labeled sections (schema version 2). */
export type ClaimKind = "vendor-claim" | "independent-verification" | "analysis";

/** Inline claim label prefixes: the exact text at the start of a paragraph or list item and the claim kind each maps to. */
export const CLAIM_LABELS: Readonly<Record<string, ClaimKind>> = {
  "【発表元の主張】": "vendor-claim",
  "【独立評価】": "independent-verification",
  "【TechScopeの考察】": "analysis",
};

/** A term explained at its first use (schema version 2 front matter). */
export interface GlossaryEntry {
  term: string;
  reading?: string;
  originalTerm?: string;
  definition: string;
}

/** How trustworthy the data of a figure is: measured or reported are sourced; illustrative is invented for explanation; conceptual is a schematic. */
export type FigureNature = "measured" | "reported" | "illustrative" | "conceptual";

/** Contents of Metadata.json. */
export interface IssueMetadata {
  schemaVersion: ContentSchemaVersion;
  issueId: string;
  edition: Edition;
  fixture?: true;
  periodStart: string;
  periodEndExclusive: string;
  scheduledAt: string;
  preparedAt: string;
  publishedAt?: string;
  title: string;
  summary?: string;
  articles: ArticleMetadata[];
  dailyRefs?: string[];
  missingDailyDates?: string[];
  /** Schema version 2: corrections pointing to past articles; the past issue files stay untouched. */
  corrections?: CorrectionEntry[];
  reviewRef: "Review.json";
  /** Schema version 2: editorial rules revision the issue was written under (default 1 when absent); revision 2 enables the stricter checks. */
  rulesRevision?: number;
  /** Schema version 2, required from rules revision 2: last re-check of the sources after the period ended (offset date-time, between periodEndExclusive and preparedAt). */
  finalCheckedAt?: string;
}

/** One source entry of Sources.json. */
export interface SourceEntry {
  id: string;
  url: string;
  title: string;
  publisher: string;
  kind: "primary" | "secondary";
  announcedAt: string | null;
  retrievedAt: string;
  locator: string;
  license?: string;
  accessStatus: "read-full" | "read-partial" | "not-accessible";
}

/** Contents of Sources.json. */
export interface SourcesFile {
  schemaVersion: ContentSchemaVersion;
  issueId: string;
  fixture?: true;
  sources: SourceEntry[];
}

/** A scalar cell value in chart rows. */
export type ChartValue = string | number | null;

/** Contents of a Charts/*.json file. */
export interface ChartSpec {
  schemaVersion: ContentSchemaVersion;
  id: string;
  fixture?: true;
  type: "bar" | "line" | "scatter";
  title: string;
  description: string;
  altText: string;
  conditions: string;
  valueOrigin: "reported" | "computed" | "mixed";
  /** Schema version 2: measured, reported or illustrative (invented for explanation). */
  nature?: "measured" | "reported" | "illustrative";
  x: { key: string; label: string; kind: "category" | "temporal" | "quantitative"; unit?: string };
  y: { key: string; label: string; unit: string; min?: number; max?: number };
  seriesKey?: string;
  rows?: Record<string, ChartValue>[];
  tableRef?: string;
  sourceIds: string[];
}

/** A typed table column. */
export interface TableColumn {
  key: string;
  label: string;
  type: "string" | "number" | "integer" | "date" | "boolean";
  unit?: string;
  /** Schema version 2: optional display kind. */
  format?: "plain" | "code" | "badge" | "check";
}

/** Contents of a Tables/*.json file. */
export interface TableSpec {
  schemaVersion: ContentSchemaVersion;
  id: string;
  fixture?: true;
  title: string;
  description: string;
  /** Schema version 2: measured, reported or illustrative (invented for explanation). */
  nature?: "measured" | "reported" | "illustrative";
  columns: TableColumn[];
  rows: Record<string, string | number | boolean | null>[];
  sort?: { key: string; direction: "asc" | "desc" };
  sourceIds: string[];
}

/** Reviewer role of a schema version 2 review. */
export type ReviewRole = "fact-source" | "technical" | "reader";

/** One grounded improvement point raised by a reviewer (schema version 2). */
export interface ImprovementPoint {
  target: string;
  severity: "major" | "minor";
  finding: string;
  suggestion: string;
  findingJa?: string;
  suggestionJa?: string;
  addressed: boolean;
  /** Why the point was not addressed; required when addressed is false from rules revision 2. */
  reasonNotAddressed?: string;
}

/** The reader reviewer's own-words check that one major article can be understood (schema version 2, rules revision 2). */
export interface ComprehensionCheck {
  /** Article id of a major article. */
  target: string;
  whatIsNew: string;
  differenceFromBefore: string;
  uses: string;
}

/** Result of one reviewer role (schema version 2). */
export interface ReviewRoleResult {
  role: ReviewRole;
  reviewerRunId?: string;
  decision: "pass" | "fail";
  majorCount: number;
  /** Total number of minor findings raised, listed or not; required from rules revision 2. */
  minorCount?: number;
  /** Minor findings that are not listed in improvementPoints (kept in the private operations record); required from rules revision 2. */
  minorOmittedCount?: number;
  summaryJa?: string;
  improvementPoints: ImprovementPoint[];
  /** Reader role only: one entry per major article, required from rules revision 2. */
  comprehensionChecks?: ComprehensionCheck[];
}

/** Node of a flowchart or architecture diagram. */
export interface DiagramNode {
  id: string;
  label: string;
  kind?: "start" | "end" | "process" | "decision" | "data" | "component" | "external";
  /** Architecture only: id of the group the node belongs to. */
  group?: string;
  note?: string;
}

/** Directed edge between two nodes. */
export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  /** True for a two-way exchange: drawn double-headed. Flowchart and architecture only. */
  bidirectional?: boolean;
}

/** One side of a before/after diagram. */
export interface DiagramSide {
  label: string;
  items: string[];
}

/** One card of a statCards diagram; value is a string so no number formatting is implied. */
export interface StatCard {
  /** Identifier unique within the diagram; lets other cards point to this one with partOf. */
  id?: string;
  /** Id of the card whose quantity contains this one (this value is included in that value, not an independent number). */
  partOf?: string;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  sourceIds?: string[];
}

/** Fields shared by every diagram type (schema version 2). */
export interface DiagramBase {
  schemaVersion: 2;
  id: string;
  fixture?: true;
  title: string;
  description: string;
  altText: string;
  nature: FigureNature;
  sourceIds: string[];
}

/** Flowchart: a process with steps and decisions. */
export interface FlowchartDiagram extends DiagramBase {
  type: "flowchart";
  direction: "TB" | "LR";
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

/** Architecture diagram: components grouped into layers or domains. */
export interface ArchitectureDiagram extends DiagramBase {
  type: "architecture";
  direction?: "TB" | "LR";
  groups: { id: string; label: string }[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

/** Before/after comparison of two lists. */
export interface BeforeAfterDiagram extends DiagramBase {
  type: "beforeAfter";
  before: DiagramSide;
  after: DiagramSide;
}

/** Timeline of dated events. */
export interface TimelineDiagram extends DiagramBase {
  type: "timeline";
  events: { date: string; label: string; description?: string }[];
}

/** Number cards. */
export interface StatCardsDiagram extends DiagramBase {
  type: "statCards";
  cards: StatCard[];
}

/** Contents of a Diagrams/*.json file. */
export type DiagramSpec = FlowchartDiagram | ArchitectureDiagram | BeforeAfterDiagram | TimelineDiagram | StatCardsDiagram;

/** Contents of Review.json. */
export interface ReviewRecord {
  schemaVersion: ContentSchemaVersion;
  issueId: string;
  fixture?: true;
  reviewedAt: string;
  draftDigest: string;
  reviewMethod: string;
  checks: { name: string; result: "pass" | "fail"; note?: string }[];
  decision: "pass" | "fail";
  unresolvedMajorCount: number;
  reviewerCount: number;
  /** Schema version 2: Japanese summary for display. */
  summaryJa?: string;
  /** Schema version 2: the three mandatory reviewer roles. */
  reviewRoles?: ReviewRoleResult[];
  /** Schema version 2: short description of the private records that exist (candidate log, omitted minor findings); no paths or URLs. */
  privateRecordNote?: string;
}

/** A single validation or loading problem. */
export interface Problem {
  /** Severity: errors block publication, warnings do not. */
  level: "error" | "warning";
  /** Issue ID, or null when the problem is not tied to one issue. */
  issueId: string | null;
  /** Path relative to the content root (posix separators). */
  file: string;
  /** Human-readable message. */
  message: string;
}

/** A loaded article: metadata plus its Markdown body. */
export interface LoadedArticle {
  meta: ArticleMetadata;
  /** Markdown body without front matter. */
  body: string;
  /** Parsed front matter, or null when the file is missing. */
  frontmatter: Record<string, unknown> | null;
  /** Schema version 2 takeaway from the front matter; null when absent. */
  summary: string | null;
  /** Schema version 2 audience note; null when absent. */
  audienceNote: string | null;
  /** Schema version 2 glossary; empty when absent. */
  glossary: GlossaryEntry[];
  /** Schema version 2 claim kinds declared by the article; empty when absent. */
  claimKinds: ClaimKind[];
}

/** A fully loaded issue. Fields that failed to load are null (see problems from the loader). */
export interface LoadedIssue {
  issueId: string;
  edition: Edition;
  /** Absolute directory of the issue. */
  dir: string;
  /** Directory relative to the content root (posix), e.g. Daily/2026/12/16. */
  relDir: string;
  metadata: IssueMetadata | null;
  indexFrontmatter: Record<string, unknown> | null;
  indexBody: string | null;
  articles: LoadedArticle[];
  sources: SourcesFile | null;
  charts: ChartSpec[];
  tables: TableSpec[];
  /** Schema version 2 diagrams; always empty for version 1 issues. */
  diagrams: DiagramSpec[];
  review: ReviewRecord | null;
}

/** Result of loading a content root. */
export interface LoadResult {
  issues: LoadedIssue[];
  problems: Problem[];
}

/** Result of validating a content root. */
export interface ValidationReport {
  ok: boolean;
  errors: Problem[];
  warnings: Problem[];
  issues: LoadedIssue[];
}

/** How the fixture flag is treated: real content forbids it, fixture trees require it. */
export type FixtureMode = "forbid" | "require";
