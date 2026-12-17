// Content validator: schema (dispatched by Metadata.schemaVersion), identifiers, references, Markdown safety, figure directives, chart/table/diagram typing, corrections, fixture isolation, review digest, size caps and weekly-to-daily references.
import fs from "node:fs";
import path from "node:path";
import { LoadContentRoot } from "./ContentLoader.ts";
import { GetIssuePeriod, GetIssueRelativeDir, ListWeekDates, ParseDayNumber, ParseIssueId, ParseOffsetDateTime } from "./DateUtil.ts";
import { ComputeIssueDigest } from "./Digest.ts";
import { BRIEF_ARTICLE_SECTIONS, CLAIM_KIND_HEADINGS, ExtractCitations, ExtractClaimLabels, ExtractFigureDirectives, ExtractLinks, ExtractSectionHeadings, FindMarkdownProblems, FULL_ARTICLE_SECTIONS, V2_BRIEF_ARTICLE_SECTIONS, V2_FULL_ARTICLE_SECTIONS } from "./MarkdownCheck.ts";
import { IsPlainFile, ListFilesRecursive, ResolveInsideDir } from "./PathSafety.ts";
import { FormatSchemaErrors, IsSchemaVersion, LoadSchemaRegistry } from "./SchemaRegistry.ts";
import type { SchemaVersion } from "./SchemaRegistry.ts";
import type { ChartSpec, DiagramSpec, FixtureMode, LoadedIssue, Problem, ReviewRecord, SourcesFile, StatCard, TableSpec, ValidationReport } from "./Types.ts";
import type { ValidateFunction } from "ajv/dist/2020.js";

/** Size caps (bytes) applied during validation. */
export const SIZE_LIMITS = {
  /** Largest Markdown file. */
  markdownFile: 64 * 1024,
  /** Largest JSON file. */
  jsonFile: 256 * 1024,
  /** Largest image asset. */
  assetFile: 1024 * 1024,
  /** Largest issue directory in total. */
  issueTotal: 2 * 1024 * 1024,
  /** Daily issue article count guidance (warning outside). */
  dailyArticleRange: [5, 15],
} as const;

const ALLOWED_ROOT_ENTRIES_V1 = new Set(["Index.md", "Metadata.json", "Sources.json", "Review.json", "Articles", "Charts", "Tables", "Assets"]);
const ALLOWED_ROOT_ENTRIES_V2 = new Set([...ALLOWED_ROOT_ENTRIES_V1, "Diagrams"]);

/** Highest editorial rules revision the validator knows; Metadata.json rulesRevision defaults to 1 and revision 2 turns on the stricter checks. */
export const CURRENT_RULES_REVISION = 2;

/** Shortest acceptable reasonNotAddressed text (characters). */
const MIN_REASON_LENGTH = 10;

/** Reviewer roles that every schema version 2 review must contain. */
const REQUIRED_REVIEW_ROLES = ["fact-source", "technical", "reader"] as const;
const ASSET_EXTENSIONS = new Set([".svg", ".webp", ".png", ".jpg", ".jpeg"]);
const PLACEHOLDER_HOST = /(^|\.)(example\.(com|org|net)|example|invalid|test|localhost)$/i;

/** Options for ValidateContentRoot. */
export interface ValidateOptions {
  /** "forbid" for real Content/, "require" for fixture trees. */
  fixtureMode: FixtureMode;
  /** True when the root holds only part of the repository content (single-issue check): unresolved correction targets then only warn. */
  partial?: boolean;
}

class Collector {
  public readonly problems: Problem[] = [];

  constructor(
    private readonly issueId: string | null,
    private readonly relDir: string,
  ) {}

  Error(file: string, message: string): void {
    this.problems.push({ level: "error", issueId: this.issueId, file: file ? `${this.relDir}/${file}` : this.relDir, message });
  }

  Warn(file: string, message: string): void {
    this.problems.push({ level: "warning", issueId: this.issueId, file: file ? `${this.relDir}/${file}` : this.relDir, message });
  }
}

function CheckSchema(c: Collector, file: string, validate: ValidateFunction, value: unknown): boolean {
  if (validate(value)) return true;
  for (const message of FormatSchemaErrors(validate)) c.Error(file, `schema: ${message}`);
  return false;
}

function CheckFixtureFlag(c: Collector, file: string, value: unknown, mode: FixtureMode): void {
  const flag = value !== null && typeof value === "object" ? (value as Record<string, unknown>).fixture : undefined;
  if (mode === "forbid" && flag !== undefined) c.Error(file, "fixture data is not allowed in real content");
  if (mode === "require" && flag !== true) c.Error(file, "fixture data must set fixture: true");
}

function CheckIdUnique(c: Collector, kind: string, ids: string[], file: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) c.Error(file, `duplicate ${kind} id: ${id}`);
    seen.add(id);
  }
}

function IsFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function IsDateOrDateTime(v: string): boolean {
  return ParseDayNumber(v) !== null || ParseOffsetDateTime(v) !== null;
}

function CheckChart(c: Collector, file: string, chart: ChartSpec, tables: TableSpec[], isFixture: boolean): void {
  const { x, y } = chart;
  if (y.min !== undefined && y.max !== undefined && y.min > y.max) c.Error(file, "y.min is greater than y.max");
  if (chart.type === "scatter" && x.kind !== "quantitative") c.Error(file, "scatter charts need a quantitative x axis");
  if (chart.type === "scatter" && !x.unit) c.Error(file, "scatter charts need x.unit");
  if (chart.type === "bar" && x.kind === "quantitative") c.Error(file, "bar charts need a category or temporal x axis");
  if (x.kind === "quantitative" && !x.unit && chart.type !== "scatter") c.Warn(file, "quantitative x axis has no unit");
  if (!isFixture && chart.sourceIds.length === 0 && chart.nature !== "illustrative") c.Error(file, "charts in real content need at least one source");
  if (chart.nature === "illustrative" && chart.valueOrigin === "reported") c.Error(file, "illustrative charts cannot have valueOrigin reported (invented values are not reported values)");

  let rows = chart.rows;
  if (chart.tableRef !== undefined) {
    const table = tables.find((t) => t.id === chart.tableRef);
    if (!table) {
      c.Error(file, `tableRef does not resolve: ${chart.tableRef}`);
      return;
    }
    for (const key of [x.key, y.key]) if (!table.columns.some((col) => col.key === key)) c.Error(file, `table ${table.id} has no column ${key}`);
    const yColumn = table.columns.find((col) => col.key === y.key);
    if (yColumn && yColumn.type !== "number" && yColumn.type !== "integer") c.Error(file, `y column ${y.key} must be number or integer in table ${table.id}`);
    if (yColumn?.unit !== undefined && yColumn.unit !== y.unit) c.Error(file, `y.unit "${y.unit}" differs from table column unit "${yColumn.unit}"`);
    rows = table.rows as Record<string, string | number | null>[];
  }
  const seen = new Set<string>();
  (rows ?? []).forEach((row, i) => {
    const where = `rows[${i}]`;
    const allowedKeys = new Set([x.key, y.key, ...(chart.seriesKey ? [chart.seriesKey] : [])]);
    if (chart.tableRef === undefined) for (const key of Object.keys(row)) if (!allowedKeys.has(key)) c.Error(file, `${where}: unexpected key "${key}"`);
    for (const key of allowedKeys) if (!(key in row) && chart.tableRef === undefined) c.Error(file, `${where}: missing key "${key}" (use null for missing values)`);
    const xv = row[x.key];
    const yv = row[y.key];
    if (x.kind === "category" && !(typeof xv === "string" && xv.length > 0)) c.Error(file, `${where}: x must be a non-empty string`);
    if (x.kind === "temporal" && !(typeof xv === "string" && IsDateOrDateTime(xv))) c.Error(file, `${where}: x must be a date or offset date-time`);
    if (x.kind === "quantitative" && !IsFiniteNumber(xv)) c.Error(file, `${where}: x must be a finite number`);
    if (yv !== null && !IsFiniteNumber(yv)) c.Error(file, `${where}: y must be a finite number or null`);
    if (IsFiniteNumber(yv)) {
      if (y.min !== undefined && yv < y.min) c.Error(file, `${where}: y ${yv} is below min ${y.min}`);
      if (y.max !== undefined && yv > y.max) c.Error(file, `${where}: y ${yv} is above max ${y.max}`);
      if (y.unit === "%" && y.min === undefined && yv < 0) c.Error(file, `${where}: percent value ${yv} is negative`);
      if (y.unit === "%" && y.max === undefined && yv > 100) c.Error(file, `${where}: percent value ${yv} exceeds 100`);
    }
    const dedupe = `${chart.seriesKey ? String(row[chart.seriesKey]) : ""}\u0000${String(xv)}`;
    if (chart.type !== "scatter") {
      if (seen.has(dedupe)) c.Error(file, `${where}: duplicate x value ${String(xv)}`);
      seen.add(dedupe);
    }
  });
}

function CheckTable(c: Collector, file: string, table: TableSpec, isFixture: boolean): void {
  CheckIdUnique(
    c,
    "column",
    table.columns.map((col) => col.key),
    file,
  );
  if (!isFixture && table.sourceIds.length === 0 && table.nature !== "illustrative") c.Error(file, "tables in real content need at least one source");
  for (const col of table.columns) {
    if (col.format === "check" && col.type !== "boolean") c.Error(file, `column ${col.key}: format "check" needs a boolean column`);
    if ((col.format === "code" || col.format === "badge") && col.type !== "string") c.Error(file, `column ${col.key}: format "${col.format}" needs a string column`);
    if ((col.type === "number" || col.type === "integer") && !col.unit) c.Error(file, `column ${col.key}: numeric columns need a unit`);
  }
  if (table.sort && !table.columns.some((col) => col.key === table.sort?.key)) c.Error(file, `sort key does not exist: ${table.sort.key}`);
  table.rows.forEach((row, i) => {
    const where = `rows[${i}]`;
    for (const key of Object.keys(row)) if (!table.columns.some((col) => col.key === key)) c.Error(file, `${where}: unknown column "${key}"`);
    for (const col of table.columns) {
      if (!(col.key in row)) {
        c.Error(file, `${where}: missing column "${col.key}" (use null for missing values)`);
        continue;
      }
      const v = row[col.key];
      if (v === null || v === undefined) continue;
      const ok = (col.type === "string" && typeof v === "string") || (col.type === "number" && IsFiniteNumber(v)) || (col.type === "integer" && IsFiniteNumber(v) && Number.isInteger(v)) || (col.type === "date" && typeof v === "string" && ParseDayNumber(v) !== null) || (col.type === "boolean" && typeof v === "boolean");
      if (!ok) c.Error(file, `${where}: value for "${col.key}" is not a valid ${col.type}`);
    }
  });
}

function CheckSources(c: Collector, issue: LoadedIssue, sources: SourcesFile, mode: FixtureMode): void {
  CheckIdUnique(
    c,
    "source",
    sources.sources.map((s) => s.id),
    "Sources.json",
  );
  if (sources.issueId !== issue.issueId) c.Error("Sources.json", `issueId ${sources.issueId} does not match ${issue.issueId}`);
  const retrievedTimes = new Set(sources.sources.map((s) => s.retrievedAt));
  if (sources.sources.length > 1 && retrievedTimes.size === 1) c.Warn("Sources.json", "every source has the same retrievedAt; record the actual retrieval time of each source");
  for (const s of sources.sources) {
    let host = "";
    try {
      host = new URL(s.url).hostname;
    } catch {
      c.Error("Sources.json", `${s.id}: malformed URL`);
    }
    if (mode === "forbid" && host && PLACEHOLDER_HOST.test(host)) c.Error("Sources.json", `${s.id}: placeholder host "${host}" is not allowed in real content`);
    if (ParseOffsetDateTime(s.retrievedAt) === null) c.Error("Sources.json", `${s.id}: retrievedAt is not a valid offset date-time`);
    if (s.announcedAt !== null && !IsDateOrDateTime(s.announcedAt)) c.Error("Sources.json", `${s.id}: announcedAt is not a valid date`);
  }
}

function CheckFiles(c: Collector, issue: LoadedIssue, version: SchemaVersion): void {
  const allowedRoots = version === 2 ? ALLOWED_ROOT_ENTRIES_V2 : ALLOWED_ROOT_ENTRIES_V1;
  const fsProblems: string[] = [];
  const files = ListFilesRecursive(issue.dir, fsProblems);
  for (const p of fsProblems) c.Error("", p);
  let total = 0;
  const assetFiles: string[] = [];
  for (const rel of files) {
    const size = fs.statSync(path.join(issue.dir, rel)).size;
    total += size;
    const top = rel.split("/")[0] as string;
    const ext = path.extname(rel).toLowerCase();
    if (!allowedRoots.has(top)) c.Error(rel, "unexpected file or directory in issue directory");
    else if (top === "Articles" && !(rel.split("/").length === 2 && ext === ".md")) c.Error(rel, "only Markdown files are allowed in Articles/");
    else if ((top === "Charts" || top === "Tables" || top === "Diagrams") && !(rel.split("/").length === 2 && ext === ".json")) c.Error(rel, `only JSON files are allowed in ${top}/`);
    else if (top === "Assets") {
      if (rel === "Assets/Rights.json") continue;
      if (!ASSET_EXTENSIONS.has(ext)) c.Error(rel, "unsupported asset type");
      else assetFiles.push(rel);
      if (size > SIZE_LIMITS.assetFile) c.Error(rel, `asset exceeds ${SIZE_LIMITS.assetFile} bytes`);
      if (ext === ".svg") {
        const svg = fs.readFileSync(path.join(issue.dir, rel), "utf8");
        if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:|<iframe|<!ENTITY/i.test(svg) || /(?:href|src)\s*=\s*["'](?!#)/i.test(svg) || /url\(\s*["']?(?!#)/i.test(svg)) c.Error(rel, "SVG contains scripts, event handlers or external references");
      }
    }
    if (ext === ".md" && size > SIZE_LIMITS.markdownFile) c.Error(rel, `Markdown file exceeds ${SIZE_LIMITS.markdownFile} bytes`);
    if (ext === ".json" && size > SIZE_LIMITS.jsonFile) c.Error(rel, `JSON file exceeds ${SIZE_LIMITS.jsonFile} bytes`);
  }
  if (total > SIZE_LIMITS.issueTotal) c.Error("", `issue directory is ${total} bytes, over the cap of ${SIZE_LIMITS.issueTotal}`);
  if (assetFiles.length > 0) {
    const rightsPath = path.join(issue.dir, "Assets", "Rights.json");
    if (!IsPlainFile(rightsPath)) c.Error("Assets/Rights.json", "assets need a Rights.json listing license, holder and source for every file");
    else {
      try {
        const rights = JSON.parse(fs.readFileSync(rightsPath, "utf8")) as { files?: { file?: string; license?: string; holder?: string; sourceUrl?: string }[] };
        for (const a of assetFiles) {
          const entry = rights.files?.find((f) => `Assets/${f.file}` === a);
          if (!entry?.license || !entry.holder || !entry.sourceUrl) c.Error("Assets/Rights.json", `missing license/holder/sourceUrl for ${a}`);
        }
      } catch {
        c.Error("Assets/Rights.json", "invalid JSON");
      }
    }
  }
}

function CheckMarkdownBody(c: Collector, file: string, issue: LoadedIssue, body: string, validSourceIds: Set<string>, allowedCitations: Set<string> | null, accessMap: Map<string, string>, allArticleIds: Set<string>, allowDirectives = false): Set<string> {
  for (const p of FindMarkdownProblems(body, { allowFigureDirectives: allowDirectives })) c.Error(file, `line ${p.line}: ${p.message}`);
  for (const link of ExtractLinks(body)) {
    if (link.isImage && /^Assets\//.test(link.url)) {
      const abs = ResolveInsideDir(issue.dir, link.url);
      if (abs === null || !IsPlainFile(abs)) c.Error(file, `line ${link.line}: image file does not exist: ${link.url}`);
    }
    const art = /^article:(.+)$/.exec(link.url);
    if (art && !allArticleIds.has(art[1] as string)) c.Error(file, `line ${link.line}: article link does not resolve: ${link.url}`);
  }
  const cited = new Set<string>();
  for (const cite of ExtractCitations(body)) {
    cited.add(cite.id);
    if (!validSourceIds.has(cite.id)) c.Error(file, `line ${cite.line}: citation [${cite.id}] does not resolve in Sources.json`);
    else if (allowedCitations && !allowedCitations.has(cite.id)) c.Error(file, `line ${cite.line}: citation [${cite.id}] is not listed in this article's sourceIds`);
    else if (accessMap.get(cite.id) === "not-accessible") c.Error(file, `line ${cite.line}: citation [${cite.id}] points to a source marked not-accessible`);
  }
  return cited;
}

/** Figure IDs grouped by kind. */
interface FigureIdSets {
  charts: Set<string>;
  tables: Set<string>;
  diagrams: Set<string>;
}

function CheckArticleV2(c: Collector, file: string, article: LoadedIssue["articles"][number], headings: Set<string>, existing: FigureIdSets, listed: FigureIdSets, rev: number): void {
  const a = article.meta;
  if (a.importance !== "brief" && article.summary === null) c.Error(file, "missing summary: major and notable articles need a front matter takeaway summary in schema version 2");
  CheckIdUnique(
    c,
    "glossary term",
    article.glossary.map((g) => g.term),
    file,
  );
  for (const g of article.glossary) if (!article.body.includes(g.term)) c.Warn(file, `glossary term "${g.term}" does not appear in the article body`);
  const labels = ExtractClaimLabels(article.body);
  for (const kind of article.claimKinds) {
    const heading = CLAIM_KIND_HEADINGS[kind] as string;
    if (!headings.has(heading) && !labels.some((l) => l.kind === kind)) c.Error(file, `claimKinds declares ${kind} but the section "## ${heading}" is missing (an inline label at the start of a paragraph also satisfies it)`);
  }
  if (rev >= 2) for (const l of labels) if (!article.claimKinds.includes(l.kind)) c.Error(file, `line ${l.line}: inline claim label of kind ${l.kind} is not declared in claimKinds`);
  const basis = a.timeBasis;
  if (rev >= 2 && a.importance !== "brief" && basis === undefined) c.Error(file, "missing timeBasis: major and notable articles must state how the event time was established (rules revision 2)");
  if (basis !== undefined && (basis.kind === "date-only-inference" || basis.kind === "unknown")) {
    if (a.datePrecision === "datetime") c.Error(file, `timeBasis ${basis.kind} cannot support datePrecision datetime (use date or unknown)`);
    if (basis.note === undefined || basis.note.trim().length === 0) c.Error(file, `timeBasis ${basis.kind} needs a note that states the limitation and the uncertainty of the date`);
  }
  if (a.importance === "major") {
    if (!article.claimKinds.includes("analysis")) c.Error(file, "major articles must declare claimKinds including analysis (keep vendor claims, independent verification and TechScope analysis apart)");
    if (!article.claimKinds.includes("independent-verification")) c.Warn(file, "major article declares no independent-verification section; research beyond the announcement is expected");
  }
  const { directives } = ExtractFigureDirectives(article.body);
  const sets: Record<string, [string, Set<string>, Set<string>]> = { chart: ["chartRefs", existing.charts, listed.charts], table: ["tableRefs", existing.tables, listed.tables], diagram: ["diagramRefs", existing.diagrams, listed.diagrams] };
  const placed = new Set<string>();
  for (const d of directives) {
    const [refsName, ids, refs] = sets[d.kind] as [string, Set<string>, Set<string>];
    const key = `${d.kind}:${d.id}`;
    if (!ids.has(d.id)) c.Error(file, `line ${d.line}: directive {{${key}}} does not resolve to a ${d.kind} of this issue`);
    else if (!refs.has(d.id)) c.Error(file, `line ${d.line}: directive {{${key}}} is placed but not listed in ${refsName}`);
    if (placed.has(key)) c.Error(file, `line ${d.line}: figure {{${key}}} is placed more than once`);
    placed.add(key);
  }
}

function CollectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) CollectStrings(v, out);
  else if (value !== null && typeof value === "object") for (const v of Object.values(value as Record<string, unknown>)) CollectStrings(v, out);
}

function CheckCardContainment(c: Collector, file: string, cards: StatCard[]): void {
  CheckIdUnique(
    c,
    "card",
    cards.flatMap((card) => (card.id === undefined ? [] : [card.id])),
    file,
  );
  const parentOf = new Map<string, string>();
  cards.forEach((card, i) => {
    if (card.partOf === undefined) return;
    if (card.id !== undefined && card.partOf === card.id) c.Error(file, `cards[${i}]: partOf points to the card itself (${card.id})`);
    else if (!cards.some((other) => other.id === card.partOf)) c.Error(file, `cards[${i}]: partOf does not resolve to a card id: ${card.partOf}`);
    else if (card.id !== undefined) parentOf.set(card.id, card.partOf);
  });
  for (const start of parentOf.keys()) {
    const seen = new Set<string>([start]);
    for (let at = parentOf.get(start); at !== undefined; at = parentOf.get(at)) {
      if (at === start) {
        c.Error(file, `cards: partOf forms a cycle through ${start}`);
        break;
      }
      if (seen.has(at)) break;
      seen.add(at);
    }
  }
}

function CheckDiagram(c: Collector, file: string, d: DiagramSpec, sourceIds: Set<string>, isFixture: boolean): void {
  for (const sid of d.sourceIds) if (!sourceIds.has(sid)) c.Error(file, `sourceId ${sid} does not resolve in Sources.json`);
  if (d.type === "statCards") for (const card of d.cards) for (const sid of card.sourceIds ?? []) if (!sourceIds.has(sid)) c.Error(file, `sourceId ${sid} does not resolve in Sources.json`);
  const sourced = d.nature === "measured" || d.nature === "reported";
  if (!isFixture && sourced && d.sourceIds.length === 0) c.Error(file, `${d.nature} diagrams in real content need at least one source`);
  if (d.type === "statCards" && !sourced) c.Error(file, `statCards must be measured or reported (found ${d.nature}): invented numbers are forbidden`);
  const strings: string[] = [];
  CollectStrings({ ...d, id: undefined, type: undefined, nature: undefined }, strings);
  if (strings.some((t) => /:\/\/|javascript:|data:|[<>]/i.test(t))) c.Error(file, "diagram text must not contain URLs, HTML or code");
  if (d.type === "flowchart" || d.type === "architecture") {
    CheckIdUnique(
      c,
      "node",
      d.nodes.map((n) => n.id),
      file,
    );
    const nodeIds = new Set(d.nodes.map((n) => n.id));
    d.edges.forEach((e, i) => {
      if (!nodeIds.has(e.from)) c.Error(file, `edges[${i}]: edge source does not resolve to a node: ${e.from}`);
      if (!nodeIds.has(e.to)) c.Error(file, `edges[${i}]: edge target does not resolve to a node: ${e.to}`);
    });
    if (d.type === "architecture") {
      CheckIdUnique(
        c,
        "group",
        d.groups.map((g) => g.id),
        file,
      );
      const groupIds = new Set(d.groups.map((g) => g.id));
      for (const n of d.nodes) if (n.group !== undefined && !groupIds.has(n.group)) c.Error(file, `node ${n.id}: group does not resolve: ${n.group}`);
    } else if (d.nodes.some((n) => n.group !== undefined)) c.Error(file, "flowchart nodes cannot have a group (use an architecture diagram)");
  }
  if (d.type === "statCards") CheckCardContainment(c, file, d.cards);
  if (d.type === "timeline") d.events.forEach((e, i) => !IsDateOrDateTime(e.date) && c.Error(file, `events[${i}]: date is not a valid date or offset date-time`));
}

function CheckCorrections(c: Collector, issue: LoadedIssue, sourceIds: Set<string>, ctx: ValidationContext): void {
  const corrections = issue.metadata?.corrections ?? [];
  const ownScheduled = ParseOffsetDateTime(issue.metadata?.scheduledAt ?? "");
  corrections.forEach((corr, i) => {
    const where = `corrections[${i}]`;
    for (const sid of corr.sourceIds) if (!sourceIds.has(sid)) c.Error("Metadata.json", `${where}: sourceId ${sid} does not resolve in Sources.json`);
    if (!IsDateOrDateTime(corr.date)) c.Error("Metadata.json", `${where}: date is not a valid date or offset date-time`);
    const targetIssueId = ctx.articleOwner.get(corr.targetArticleId);
    if (targetIssueId === undefined) {
      const message = `${where}: correction targetArticleId ${corr.targetArticleId} does not resolve to any known article`;
      if (ctx.partial) c.Warn("Metadata.json", `${message} (partial validation: checked against the whole repository on CI)`);
      else c.Error("Metadata.json", message);
      return;
    }
    if (targetIssueId === issue.issueId) {
      c.Error("Metadata.json", `${where}: corrections must point to articles of past issues, not of this issue (${corr.targetArticleId})`);
      return;
    }
    const target = ctx.all.find((x) => x.issueId === targetIssueId);
    const targetScheduled = target?.metadata ? ParseOffsetDateTime(target.metadata.scheduledAt) : null;
    if (ownScheduled !== null && targetScheduled !== null && targetScheduled > ownScheduled) c.Error("Metadata.json", `${where}: target article ${corr.targetArticleId} belongs to a later issue (${targetIssueId})`);
  });
}

/** True when a string looks like a URL or a file system path (not allowed in privateRecordNote). */
function LooksLikeUrlOrPath(text: string): boolean {
  return /:\/\/|\bwww\.|(^|\s)(~|\.{1,2})?\/[\w.-]|[A-Za-z]:\\|\\\\/.test(text);
}

function CheckReviewV2(c: Collector, r: ReviewRecord, rev: number, majorArticleIds: string[], allArticleIds: Set<string>): void {
  if (r.reviewerCount < 3) c.Error("Review.json", `reviewerCount is ${r.reviewerCount}; at least 3 independent review runs are required (fact-source, technical, reader)`);
  const roles = r.reviewRoles ?? [];
  for (const required of REQUIRED_REVIEW_ROLES) if (!roles.some((x) => x.role === required)) c.Error("Review.json", `missing required review role: ${required}`);
  CheckIdUnique(
    c,
    "review role",
    roles.map((x) => x.role),
    "Review.json",
  );
  const runIds = roles.flatMap((x) => (x.reviewerRunId === undefined ? [] : [x.reviewerRunId]));
  if (new Set(runIds).size !== runIds.length) c.Error("Review.json", "reviewerRunId is shared by several roles; each role needs its own independent run");
  let unaddressed = 0;
  for (const role of roles) {
    if (role.decision !== "pass") c.Error("Review.json", `review role ${role.role} did not pass`);
    const majors = role.improvementPoints.filter((p) => p.severity === "major");
    const listedMinors = role.improvementPoints.length - majors.length;
    if (role.majorCount !== majors.length) c.Error("Review.json", `review role ${role.role}: majorCount ${role.majorCount} does not match ${majors.length} major improvement point(s)`);
    for (const point of majors) {
      if (!point.addressed) {
        unaddressed++;
        c.Error("Review.json", `review role ${role.role}: major improvement point is not addressed (${point.target})`);
      }
    }
    // minor counts: mandatory from rules revision 2, always consistent when given
    if (rev >= 2 && (role.minorCount === undefined || role.minorOmittedCount === undefined)) c.Error("Review.json", `review role ${role.role}: minorCount and minorOmittedCount are required (rules revision 2)`);
    if (role.minorCount !== undefined || role.minorOmittedCount !== undefined) {
      const total = listedMinors + (role.minorOmittedCount ?? 0);
      if (role.minorCount !== undefined && role.minorCount !== total) c.Error("Review.json", `review role ${role.role}: minorCount ${role.minorCount} does not equal ${listedMinors} listed minor point(s) plus minorOmittedCount ${role.minorOmittedCount ?? 0}`);
      if (role.minorCount === undefined) c.Error("Review.json", `review role ${role.role}: minorOmittedCount needs minorCount`);
    }
    if (rev >= 2) {
      for (const point of role.improvementPoints) {
        if (!point.addressed && (point.reasonNotAddressed === undefined || point.reasonNotAddressed.trim().length < MIN_REASON_LENGTH)) c.Error("Review.json", `review role ${role.role}: unaddressed point needs reasonNotAddressed of at least ${MIN_REASON_LENGTH} characters (${point.target})`);
      }
    }
    // comprehension checks (reader role)
    if (role.comprehensionChecks !== undefined && role.role !== "reader") c.Error("Review.json", `review role ${role.role}: comprehensionChecks belong to the reader role only`);
    if (role.role === "reader") {
      const checks = role.comprehensionChecks ?? [];
      if (rev >= 2 && majorArticleIds.length > 0 && role.comprehensionChecks === undefined) c.Error("Review.json", "reader role needs comprehensionChecks with one entry per major article (rules revision 2)");
      CheckIdUnique(
        c,
        "comprehension check target",
        checks.map((x) => x.target),
        "Review.json",
      );
      for (const check of checks) {
        if (!allArticleIds.has(check.target)) c.Error("Review.json", `comprehensionChecks target does not resolve to an article of this issue: ${check.target}`);
        for (const key of ["whatIsNew", "differenceFromBefore", "uses"] as const) if (check[key].trim().length === 0) c.Error("Review.json", `comprehensionChecks ${check.target}: ${key} is blank`);
      }
      if (rev >= 2 && role.comprehensionChecks !== undefined) for (const id of majorArticleIds) if (!checks.some((x) => x.target === id)) c.Error("Review.json", `comprehensionChecks has no entry for major article ${id}`);
    }
  }
  if (r.privateRecordNote !== undefined && LooksLikeUrlOrPath(r.privateRecordNote)) c.Error("Review.json", "privateRecordNote must describe the private records in words, without paths or URLs");
  if (r.unresolvedMajorCount !== unaddressed) c.Error("Review.json", `unresolvedMajorCount ${r.unresolvedMajorCount} does not match ${unaddressed} unaddressed major point(s)`);
}

/** Cross-issue lookup data shared by the per-issue checks. */
interface ValidationContext {
  all: LoadedIssue[];
  globalArticleIds: Set<string>;
  /** Maps an article ID to the issue ID that owns it. */
  articleOwner: Map<string, string>;
  partial: boolean;
}

function ValidateIssue(issue: LoadedIssue, mode: FixtureMode, ctx: ValidationContext): Problem[] {
  const { all, globalArticleIds } = ctx;
  const c = new Collector(issue.issueId, issue.relDir);
  const meta = issue.metadata;
  const declaredVersion = (meta as { schemaVersion?: unknown } | null)?.schemaVersion;
  const version: SchemaVersion = IsSchemaVersion(declaredVersion) ? declaredVersion : 1;
  const registry = LoadSchemaRegistry(version);
  CheckFiles(c, issue, version);

  if (meta === null) return c.problems;
  if (!IsSchemaVersion(declaredVersion)) {
    c.Error("Metadata.json", `unsupported schemaVersion ${JSON.stringify(declaredVersion)} (supported: 1, 2)`);
    return c.problems;
  }
  const metaOk = CheckSchema(c, "Metadata.json", registry.issue, meta);
  CheckFixtureFlag(c, "Metadata.json", meta, mode);
  if (!metaOk) return c.problems;

  if (meta.issueId !== issue.issueId) c.Error("Metadata.json", `issueId ${meta.issueId} does not match directory ${issue.relDir} (expected ${GetIssueRelativeDir(meta.issueId)})`);
  if (meta.edition !== issue.edition) c.Error("Metadata.json", `edition ${meta.edition} does not match directory`);
  const period = GetIssuePeriod(issue.issueId);
  if (meta.periodStart !== period.periodStart) c.Error("Metadata.json", `periodStart must be ${period.periodStart}`);
  if (meta.periodEndExclusive !== period.periodEndExclusive) c.Error("Metadata.json", `periodEndExclusive must be ${period.periodEndExclusive}`);
  for (const key of ["scheduledAt", "preparedAt", "publishedAt"] as const) {
    const v = meta[key];
    if (v !== undefined && ParseOffsetDateTime(v) === null) c.Error("Metadata.json", `${key} is not a valid offset date-time`);
  }
  const rev = meta.rulesRevision ?? 1;
  const preparedMs = ParseOffsetDateTime(meta.preparedAt);
  if (rev >= 2 && meta.finalCheckedAt === undefined) c.Error("Metadata.json", "finalCheckedAt is required (rules revision 2): record the last re-check of the sources after the period ended");
  if (meta.finalCheckedAt !== undefined) {
    const finalMs = ParseOffsetDateTime(meta.finalCheckedAt);
    if (finalMs === null) c.Error("Metadata.json", "finalCheckedAt is not a valid offset date-time");
    else {
      if (finalMs < period.endMs) c.Error("Metadata.json", "finalCheckedAt is before the end of the period (the final re-check must happen after the period ended)");
      if (preparedMs !== null && finalMs > preparedMs) c.Error("Metadata.json", "finalCheckedAt is later than preparedAt");
    }
  }
  if (preparedMs !== null && preparedMs < period.endMs) c.Error("Metadata.json", "preparedAt is before the end of the period (the issue cannot be prepared before its period ends)");
  const scheduledMs = ParseOffsetDateTime(meta.scheduledAt);
  if (mode === "forbid" && preparedMs !== null && scheduledMs !== null && preparedMs > scheduledMs) c.Warn("Metadata.json", "preparedAt is later than scheduledAt (the issue missed its publication target)");

  // sources
  let sourceIds = new Set<string>();
  const accessMap = new Map<string, string>();
  if (issue.sources !== null) {
    if (CheckSchema(c, "Sources.json", registry.sources, issue.sources)) {
      CheckSources(c, issue, issue.sources, mode);
      sourceIds = new Set(issue.sources.sources.map((s) => s.id));
      for (const s of issue.sources.sources) accessMap.set(s.id, s.accessStatus);
    }
    CheckFixtureFlag(c, "Sources.json", issue.sources, mode);
  }

  // articles
  const articleIds = meta.articles.map((a) => a.id);
  CheckIdUnique(c, "article", articleIds, "Metadata.json");
  const chartIds = new Set(issue.charts.map((x) => x.id));
  const tableIds = new Set(issue.tables.map((x) => x.id));
  const listedPaths = new Set(meta.articles.map((a) => a.path));
  const onDisk = fs.existsSync(path.join(issue.dir, "Articles")) ? fs.readdirSync(path.join(issue.dir, "Articles")).filter((n) => n.endsWith(".md")) : [];
  for (const name of onDisk) if (!listedPaths.has(`Articles/${name}`)) c.Error(`Articles/${name}`, "article file is not listed in Metadata.json");
  CheckIdUnique(
    c,
    "article path",
    meta.articles.map((a) => a.path),
    "Metadata.json",
  );
  if (version === 1 && issue.edition === "daily") {
    const [lo, hi] = SIZE_LIMITS.dailyArticleRange;
    if (meta.articles.length < lo || meta.articles.length > hi) c.Warn("Metadata.json", `daily issue has ${meta.articles.length} articles; guidance is ${lo}-${hi} (do not pad)`);
  }

  const usedCharts = new Set<string>();
  const usedTables = new Set<string>();
  const usedDiagrams = new Set<string>();
  const diagramIds = new Set(issue.diagrams.map((x) => x.id));
  for (const article of issue.articles) {
    const a = article.meta;
    const file = a.path;
    if (ResolveInsideDir(issue.dir, a.path) === null) c.Error(file, "unsafe article path");
    if (article.frontmatter === null) continue;
    if (CheckSchema(c, file, registry.frontmatter, article.frontmatter)) {
      if (article.frontmatter.id !== a.id) c.Error(file, `front matter id "${String(article.frontmatter.id)}" does not match Metadata.json id "${a.id}"`);
    }
    CheckFixtureFlag(c, file, article.frontmatter, mode);
    for (const sid of a.sourceIds) if (!sourceIds.has(sid)) c.Error(file, `sourceId ${sid} does not resolve in Sources.json`);
    for (const rid of a.relatedArticleIds) {
      if (rid === a.id) c.Error(file, "article lists itself in relatedArticleIds");
      else if (!globalArticleIds.has(rid)) (ctx.partial ? c.Warn : c.Error).call(c, file, `relatedArticleId ${rid} does not resolve to any known article${ctx.partial ? " (partial validation)" : ""}`);
    }
    for (const id of a.chartRefs) {
      usedCharts.add(id);
      if (!chartIds.has(id)) c.Error(file, `chartRef ${id} does not resolve`);
    }
    for (const id of a.tableRefs) {
      usedTables.add(id);
      if (!tableIds.has(id)) c.Error(file, `tableRef ${id} does not resolve`);
    }
    if (version === 2) {
      for (const id of a.diagramRefs ?? []) {
        usedDiagrams.add(id);
        if (!diagramIds.has(id)) c.Error(file, `diagramRef ${id} does not resolve`);
      }
    } else if (a.diagramRefs !== undefined) c.Error(file, "diagramRefs requires schema version 2");
    // date precision
    if (a.datePrecision === "unknown" && a.eventAt !== null) c.Error(file, "datePrecision unknown requires eventAt null");
    if (a.datePrecision === "datetime" && !(a.eventAt !== null && ParseOffsetDateTime(a.eventAt) !== null)) c.Error(file, "datePrecision datetime requires an offset date-time eventAt");
    if (a.datePrecision === "date" && !(a.eventAt !== null && ParseDayNumber(a.eventAt) !== null)) c.Error(file, "datePrecision date requires a date-only eventAt");
    for (const key of ["eventAt", "announcedAt"] as const) {
      const v = a[key];
      if (v !== null && !IsDateOrDateTime(v)) c.Error(file, `${key} is not a valid date`);
    }
    // sections
    const headings = new Set(ExtractSectionHeadings(article.body));
    const required = version === 2 ? (a.importance === "brief" ? V2_BRIEF_ARTICLE_SECTIONS : V2_FULL_ARTICLE_SECTIONS) : a.importance === "brief" ? BRIEF_ARTICLE_SECTIONS : FULL_ARTICLE_SECTIONS;
    for (const section of required) if (!headings.has(section)) c.Error(file, `missing required section "## ${section}"`);
    if (version === 2) CheckArticleV2(c, file, article, headings, { charts: chartIds, tables: tableIds, diagrams: diagramIds }, { charts: new Set(a.chartRefs), tables: new Set(a.tableRefs), diagrams: new Set(a.diagramRefs ?? []) }, rev);
    const cited = CheckMarkdownBody(c, file, issue, article.body, sourceIds, new Set(a.sourceIds), accessMap, globalArticleIds, version === 2);
    if (cited.size === 0) c.Error(file, "article has no [S1]-style citations");
    for (const sid of a.sourceIds) if (!cited.has(sid)) c.Warn(file, `sourceId ${sid} is listed but never cited in the body`);
  }

  // index
  if (issue.indexBody === null || issue.indexFrontmatter === null) {
    // loader already reported
  } else {
    if (CheckSchema(c, "Index.md", registry.frontmatter, issue.indexFrontmatter) && issue.indexFrontmatter.id !== issue.issueId) c.Error("Index.md", `front matter id must be ${issue.issueId}`);
    CheckFixtureFlag(c, "Index.md", issue.indexFrontmatter, mode);
    if (issue.indexBody.trim().length === 0) c.Error("Index.md", "Index.md has no content");
    CheckMarkdownBody(c, "Index.md", issue, issue.indexBody, sourceIds, null, accessMap, globalArticleIds);
  }

  // charts / tables
  CheckIdUnique(
    c,
    "chart",
    issue.charts.map((x) => x.id),
    "Charts/",
  );
  CheckIdUnique(
    c,
    "table",
    issue.tables.map((x) => x.id),
    "Tables/",
  );
  for (const chart of issue.charts) {
    const file = `Charts/${chart.id}.json`;
    if (!CheckSchema(c, file, registry.chart, chart)) continue;
    CheckFixtureFlag(c, file, chart, mode);
    for (const sid of chart.sourceIds) if (!sourceIds.has(sid)) c.Error(file, `sourceId ${sid} does not resolve in Sources.json`);
    CheckChart(c, file, chart, issue.tables, chart.fixture === true);
    if (!usedCharts.has(chart.id)) c.Warn(file, "chart is not referenced by any article");
  }
  for (const table of issue.tables) {
    const file = `Tables/${table.id}.json`;
    if (!CheckSchema(c, file, registry.table, table)) continue;
    CheckFixtureFlag(c, file, table, mode);
    for (const sid of table.sourceIds) if (!sourceIds.has(sid)) c.Error(file, `sourceId ${sid} does not resolve in Sources.json`);
    CheckTable(c, file, table, table.fixture === true);
    if (!usedTables.has(table.id) && !issue.charts.some((x) => x.tableRef === table.id)) c.Warn(file, "table is not referenced by any article or chart");
  }

  if (version === 2) {
    CheckIdUnique(
      c,
      "diagram",
      issue.diagrams.map((x) => x.id),
      "Diagrams/",
    );
    for (const d of issue.diagrams) {
      const file = `Diagrams/${d.id}.json`;
      if (!CheckSchema(c, file, registry.diagram as ValidateFunction, d)) continue;
      CheckFixtureFlag(c, file, d, mode);
      CheckDiagram(c, file, d, sourceIds, d.fixture === true);
      if (!usedDiagrams.has(d.id)) c.Warn(file, "diagram is not referenced by any article");
    }
    CheckCorrections(c, issue, sourceIds, ctx);
  }

  // weekly -> daily references
  if (issue.edition === "weekly") {
    const parsed = ParseIssueId(issue.issueId);
    if (parsed && parsed.edition === "weekly") {
      const weekDates = ListWeekDates(parsed.isoYear, parsed.week);
      const existing = new Set(all.filter((i) => i.edition === "daily").map((i) => i.issueId));
      for (const ref of meta.dailyRefs ?? []) {
        const date = ref.slice("daily-".length);
        if (!weekDates.includes(date)) c.Error("Metadata.json", `dailyRef ${ref} is outside ${issue.issueId}`);
        else if (!existing.has(ref)) c.Error("Metadata.json", `dailyRef ${ref} does not exist`);
      }
      for (const date of meta.missingDailyDates ?? []) {
        if (!weekDates.includes(date)) c.Error("Metadata.json", `missingDailyDates entry ${date} is outside ${issue.issueId}`);
        else if (existing.has(`daily-${date}`)) c.Error("Metadata.json", `daily-${date} exists but is declared missing`);
        if ((meta.dailyRefs ?? []).includes(`daily-${date}`)) c.Error("Metadata.json", `daily-${date} is both referenced and declared missing`);
      }
    }
  }

  // review
  if (issue.review === null) {
    c.Error("Review.json", "review record is required");
  } else {
    const r = issue.review;
    if (CheckSchema(c, "Review.json", registry.review, r)) {
      CheckFixtureFlag(c, "Review.json", r, mode);
      if (r.issueId !== issue.issueId) c.Error("Review.json", `issueId ${r.issueId} does not match ${issue.issueId}`);
      if (r.decision !== "pass") c.Error("Review.json", "review decision is not pass");
      if (r.unresolvedMajorCount !== 0) c.Error("Review.json", `unresolvedMajorCount is ${r.unresolvedMajorCount}, must be 0`);
      if (version === 1 && r.reviewerCount < 2) c.Error("Review.json", `reviewerCount is ${r.reviewerCount}; at least 2 independent review runs are required`);
      if (version === 2)
        CheckReviewV2(
          c,
          r,
          rev,
          meta.articles.filter((a) => a.importance === "major").map((a) => a.id),
          new Set(articleIds),
        );
      for (const check of r.checks) if (check.result !== "pass") c.Error("Review.json", `check failed: ${check.name}`);
      const reviewedMs = ParseOffsetDateTime(r.reviewedAt);
      if (reviewedMs === null) c.Error("Review.json", "reviewedAt is not a valid offset date-time");
      else if (preparedMs !== null && reviewedMs < preparedMs) c.Error("Review.json", "reviewedAt is before preparedAt");
      try {
        const actual = ComputeIssueDigest(issue.dir);
        if (actual !== r.draftDigest) c.Error("Review.json", `draftDigest mismatch: content changed after review (review ${r.draftDigest}, actual ${actual})`);
      } catch (e) {
        c.Error("Review.json", (e as Error).message);
      }
    }
  }
  return c.problems;
}

/**
 * Validates every issue under a content root, plus cross-issue rules.
 *
 * @param root - Content root directory (contains Daily/ and/or Weekly/).
 * @param options - Validation options (fixture mode).
 * @returns The report; ok is true only when there are no errors.
 */
export function ValidateContentRoot(root: string, options: ValidateOptions): ValidationReport {
  const loaded = LoadContentRoot(root);
  const errors: Problem[] = loaded.problems.filter((p) => p.level === "error");
  const warnings: Problem[] = loaded.problems.filter((p) => p.level === "warning");

  // Article ids are global: known ids come from every loaded issue.
  const globalArticleIds = new Set<string>();
  const owner = new Map<string, string>();
  const partial = options.partial === true;
  for (const issue of loaded.issues) {
    for (const a of Array.isArray(issue.metadata?.articles) ? issue.metadata.articles : []) {
      if (typeof a?.id !== "string") continue;
      const previous = owner.get(a.id);
      if (previous !== undefined && previous !== issue.issueId) errors.push({ level: "error", issueId: issue.issueId, file: `${issue.relDir}/Metadata.json`, message: `article id ${a.id} is already used by ${previous}` });
      owner.set(a.id, issue.issueId);
      globalArticleIds.add(a.id);
    }
  }
  for (const issue of loaded.issues) {
    for (const p of ValidateIssue(issue, options.fixtureMode, { all: loaded.issues, globalArticleIds, articleOwner: owner, partial })) (p.level === "error" ? errors : warnings).push(p);
  }
  return { ok: errors.length === 0, errors, warnings, issues: loaded.issues };
}

/**
 * Validates a single issue of a content root, still using the whole root for cross references.
 *
 * @param root - Content root directory.
 * @param issueId - Issue to report on.
 * @param options - Validation options.
 * @returns A report restricted to that issue (and load problems); errors in other issues are excluded.
 */
export function ValidateIssueInRoot(root: string, issueId: string, options: ValidateOptions): ValidationReport {
  const full = ValidateContentRoot(root, options);
  const keep = (p: Problem): boolean => p.issueId === issueId;
  const errors = full.errors.filter(keep);
  if (!full.issues.some((i) => i.issueId === issueId)) errors.push({ level: "error", issueId, file: GetIssueRelativeDir(issueId), message: "issue directory not found" });
  return { ok: errors.length === 0, errors, warnings: full.warnings.filter(keep), issues: full.issues.filter((i) => i.issueId === issueId) };
}
