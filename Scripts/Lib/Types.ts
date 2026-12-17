// Shared TypeScript types for TechScope content: issue metadata, sources, charts, tables, review records and the loaded in-memory model.

/** Edition kind of an issue. */
export type Edition = "daily" | "weekly";

/** Article importance level. */
export type Importance = "major" | "notable" | "brief";

/** Precision of an article's eventAt value. */
export type DatePrecision = "datetime" | "date" | "unknown";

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
}

/** Contents of Metadata.json. */
export interface IssueMetadata {
  schemaVersion: 1;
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
  reviewRef: "Review.json";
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
  schemaVersion: 1;
  issueId: string;
  fixture?: true;
  sources: SourceEntry[];
}

/** A scalar cell value in chart rows. */
export type ChartValue = string | number | null;

/** Contents of a Charts/*.json file. */
export interface ChartSpec {
  schemaVersion: 1;
  id: string;
  fixture?: true;
  type: "bar" | "line" | "scatter";
  title: string;
  description: string;
  altText: string;
  conditions: string;
  valueOrigin: "reported" | "computed" | "mixed";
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
}

/** Contents of a Tables/*.json file. */
export interface TableSpec {
  schemaVersion: 1;
  id: string;
  fixture?: true;
  title: string;
  description: string;
  columns: TableColumn[];
  rows: Record<string, string | number | boolean | null>[];
  sort?: { key: string; direction: "asc" | "desc" };
  sourceIds: string[];
}

/** Contents of Review.json. */
export interface ReviewRecord {
  schemaVersion: 1;
  issueId: string;
  fixture?: true;
  reviewedAt: string;
  draftDigest: string;
  reviewMethod: string;
  checks: { name: string; result: "pass" | "fail"; note?: string }[];
  decision: "pass" | "fail";
  unresolvedMajorCount: number;
  reviewerCount: number;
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
