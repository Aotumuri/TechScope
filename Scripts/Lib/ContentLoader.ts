// Content loader: reads issue directories (Daily/YYYY/MM/DD, Weekly/YYYY/Www) of a content root into typed in-memory models without validating them.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { ArticleMetadata, ChartSpec, ClaimKind, DiagramSpec, Edition, GlossaryEntry, IssueMetadata, LoadedArticle, LoadedIssue, LoadResult, Problem, ReviewRecord, SourcesFile, TableSpec } from "./Types.ts";
import { ParseIssueRelativeDir } from "./DateUtil.ts";
import { IsPlainFile, ResolveInsideDir } from "./PathSafety.ts";

/** Error thrown by LoadContentOrThrow when loading reports problems. */
export class ContentLoadError extends Error {
  /** The loader problems. */
  public readonly problems: Problem[];

  /**
   * Creates the error.
   *
   * @param problems - Loader problems that caused the failure.
   */
  constructor(problems: Problem[]) {
    super(`Content failed to load:\n${problems.map((p) => `  ${p.file}: ${p.message}`).join("\n")}`);
    this.name = "ContentLoadError";
    this.problems = problems;
  }
}

const REJECT_ENGINE = (): never => {
  throw new Error("executable front matter is not allowed");
};

/**
 * Parses Markdown with YAML front matter; JavaScript/CoffeeScript front matter engines are disabled.
 *
 * @param text - File content.
 * @returns The front matter object and the Markdown body.
 * @throws If the front matter is malformed or uses an executable engine.
 */
export function ParseMarkdownFile(text: string): { frontmatter: Record<string, unknown>; body: string } {
  const parsed = matter(text, { engines: { js: REJECT_ENGINE, javascript: REJECT_ENGINE, coffee: REJECT_ENGINE, coffeescript: REJECT_ENGINE, cson: REJECT_ENGINE } });
  return { frontmatter: parsed.data as Record<string, unknown>, body: parsed.content };
}

function ListSubdirs(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/**
 * Finds issue directories under a content root.
 *
 * @param root - Absolute content root containing Daily/ and/or Weekly/.
 * @param problems - Receives structural problems (misnamed directories, stray files).
 * @returns Content-root-relative issue directories, sorted.
 */
export function FindIssueDirs(root: string, problems: Problem[]): string[] {
  const found: string[] = [];
  const stray = (rel: string, message: string): void => void problems.push({ level: "error", issueId: null, file: rel, message });
  for (const [top, depth] of [
    ["Daily", 3],
    ["Weekly", 2],
  ] as const) {
    const topDir = path.join(root, top);
    if (!fs.existsSync(topDir)) continue;
    const walk = (rel: string, level: number): void => {
      for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
        const child = `${rel}/${entry.name}`;
        if (entry.name === ".gitkeep" && entry.isFile()) continue;
        if (entry.isSymbolicLink()) stray(child, "symbolic links are not allowed");
        else if (!entry.isDirectory()) stray(child, "unexpected file outside an issue directory");
        else if (level + 1 === depth) {
          if (ParseIssueRelativeDir(child) === null) stray(child, "directory name is not a valid issue (expected Daily/YYYY/MM/DD or Weekly/YYYY/Www)");
          else found.push(child);
        } else walk(child, level + 1);
      }
    };
    walk(top, 0);
  }
  return found.sort();
}

function ReadJson<T>(issueDir: string, rel: string, relDir: string, issueId: string, problems: Problem[]): T | null {
  const abs = ResolveInsideDir(issueDir, rel);
  if (abs === null || !IsPlainFile(abs)) {
    problems.push({ level: "error", issueId, file: `${relDir}/${rel}`, message: "file is missing or not a regular file" });
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(abs, "utf8")) as T;
  } catch (e) {
    problems.push({ level: "error", issueId, file: `${relDir}/${rel}`, message: `invalid JSON: ${(e as Error).message}` });
    return null;
  }
}

function ReadMarkdown(issueDir: string, rel: string, relDir: string, issueId: string, problems: Problem[]): { frontmatter: Record<string, unknown>; body: string } | null {
  const abs = ResolveInsideDir(issueDir, rel);
  if (abs === null || !IsPlainFile(abs)) {
    problems.push({ level: "error", issueId, file: `${relDir}/${rel}`, message: "file is missing, unsafe, or not a regular file" });
    return null;
  }
  try {
    return ParseMarkdownFile(fs.readFileSync(abs, "utf8"));
  } catch (e) {
    problems.push({ level: "error", issueId, file: `${relDir}/${rel}`, message: `cannot parse Markdown: ${(e as Error).message}` });
    return null;
  }
}

function ReadJsonDir<T>(issueDir: string, sub: string, relDir: string, issueId: string, problems: Problem[]): T[] {
  const dir = path.join(issueDir, sub);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.name.endsWith(".json"))
    .map((e) => e.name)
    .sort()
    .flatMap((name) => {
      const value = ReadJson<T>(issueDir, `${sub}/${name}`, relDir, issueId, problems);
      return value === null ? [] : [value];
    });
}

const CLAIM_KINDS: readonly string[] = ["vendor-claim", "independent-verification", "analysis"];

/**
 * Reads the schema version 2 front matter fields leniently; invalid shapes are ignored here and reported by the validator.
 *
 * @param fm - Parsed front matter, or null.
 * @returns summary, audienceNote, glossary and claimKinds with empty defaults.
 */
export function ReadArticleExtras(fm: Record<string, unknown> | null): Pick<LoadedArticle, "summary" | "audienceNote" | "glossary" | "claimKinds"> {
  const text = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
  const glossary: GlossaryEntry[] = Array.isArray(fm?.glossary)
    ? (fm.glossary as unknown[]).flatMap((g) => {
        const r = g !== null && typeof g === "object" ? (g as Record<string, unknown>) : {};
        const term = text(r.term);
        const definition = text(r.definition);
        if (term === null || definition === null) return [];
        const entry: GlossaryEntry = { term, definition };
        const reading = text(r.reading);
        const originalTerm = text(r.originalTerm);
        if (reading !== null) entry.reading = reading;
        if (originalTerm !== null) entry.originalTerm = originalTerm;
        return [entry];
      })
    : [];
  const claimKinds = Array.isArray(fm?.claimKinds) ? (fm.claimKinds as unknown[]).filter((k): k is ClaimKind => typeof k === "string" && CLAIM_KINDS.includes(k)) : [];
  return { summary: text(fm?.summary), audienceNote: text(fm?.audienceNote), glossary, claimKinds };
}

/**
 * Loads one issue directory.
 *
 * @param root - Absolute content root.
 * @param relDir - Issue directory relative to the root, e.g. Daily/2026/12/16.
 * @param problems - Receives load problems.
 * @returns The loaded issue; unreadable parts are null or empty.
 */
export function LoadIssue(root: string, relDir: string, problems: Problem[]): LoadedIssue {
  const issueId = ParseIssueRelativeDir(relDir) as string;
  const issueDir = path.join(root, relDir);
  const edition: Edition = relDir.startsWith("Daily") ? "daily" : "weekly";
  const metadata = ReadJson<IssueMetadata>(issueDir, "Metadata.json", relDir, issueId, problems);
  const index = ReadMarkdown(issueDir, "Index.md", relDir, issueId, problems);
  const articleEntries: ArticleMetadata[] = Array.isArray(metadata?.articles) ? metadata.articles.filter((a): a is ArticleMetadata => a !== null && typeof a === "object") : [];
  const articles: LoadedArticle[] = articleEntries.map((meta) => {
    const md = typeof meta.path === "string" ? ReadMarkdown(issueDir, meta.path, relDir, issueId, problems) : null;
    const fm = md?.frontmatter ?? null;
    return { meta, body: md?.body ?? "", frontmatter: fm, ...ReadArticleExtras(fm) };
  });
  return {
    issueId,
    edition,
    dir: issueDir,
    relDir,
    metadata,
    indexFrontmatter: index?.frontmatter ?? null,
    indexBody: index?.body ?? null,
    articles,
    sources: ReadJson<SourcesFile>(issueDir, "Sources.json", relDir, issueId, problems),
    charts: ReadJsonDir<ChartSpec>(issueDir, "Charts", relDir, issueId, problems),
    tables: ReadJsonDir<TableSpec>(issueDir, "Tables", relDir, issueId, problems),
    diagrams: ReadJsonDir<DiagramSpec>(issueDir, "Diagrams", relDir, issueId, problems),
    review: ReadJson<ReviewRecord>(issueDir, "Review.json", relDir, issueId, problems),
  };
}

/**
 * Loads every issue of a content root, collecting problems instead of throwing.
 *
 * @param root - Content root directory (contains Daily/ and Weekly/).
 * @returns The loaded issues and any load problems.
 */
export function LoadContentRoot(root: string): LoadResult {
  const absoluteRoot = path.resolve(root);
  const problems: Problem[] = [];
  if (!fs.existsSync(absoluteRoot)) {
    return { issues: [], problems: [{ level: "error", issueId: null, file: root, message: "content root does not exist" }] };
  }
  const issues = FindIssueDirs(absoluteRoot, problems).map((relDir) => LoadIssue(absoluteRoot, relDir, problems));
  return { issues, problems };
}

/**
 * Loads a content root and throws if anything could not be loaded. Intended for site builds that run after validation.
 *
 * @param root - Content root directory.
 * @returns The loaded issues, newest issue ID last in lexical order.
 * @throws ContentLoadError when any file is missing or unparsable.
 */
export function LoadContentOrThrow(root: string): LoadedIssue[] {
  const result = LoadContentRoot(root);
  if (result.problems.length > 0) throw new ContentLoadError(result.problems);
  return result.issues;
}
