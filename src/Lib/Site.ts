// Site model: loads the selected content root once, enforces the fixture/real separation and exposes issues, articles, neighbors and relations for pages.
import path from "node:path";
import { LoadContentOrThrow } from "../../Scripts/Lib/ContentLoader.ts";
import { GetIsoWeek } from "../../Scripts/Lib/DateUtil.ts";
import { CollectCorrectionNotices, type CorrectionNotice } from "../../Scripts/Lib/Corrections.ts";
import type { ArticleMetadata, ChartSpec, ClaimKind, DiagramSpec, Edition, GlossaryEntry, IssueMetadata, LoadedIssue, SourceEntry, TableSpec } from "../../Scripts/Lib/Types.ts";
import { ArticlePath, DailyPath, Href, WeeklyPath } from "./Paths.ts";
import { ExtractSectionSummary, RenderMarkdown, type RenderContext, type RenderedMarkdown } from "./Markdown.ts";
import { ToJstDate } from "./DateFormat.ts";

/** Article categories in display order. */
export const CATEGORIES = ["ai-ml", "computer-science", "software-oss", "hardware", "security", "networking", "industry", "other"] as const;

/** Category identifier. */
export type CategoryId = (typeof CATEGORIES)[number];

/** An issue prepared for rendering. */
export interface SiteIssue {
  id: string;
  edition: Edition;
  /** Daily: YYYY-MM-DD. Weekly: YYYY-Www. */
  key: string;
  /** Sort key (JST date of the period start), newer is greater. */
  sortDate: string;
  /** Site-relative page path, e.g. daily/2026-12-16/. */
  path: string;
  loaded: LoadedIssue;
  meta: IssueMetadata;
  fixture: boolean;
  articles: SiteArticle[];
  sources: SourceEntry[];
  charts: ChartSpec[];
  tables: TableSpec[];
  /** Schema version 2 diagrams (empty for version 1 issues). */
  diagrams: DiagramSpec[];
}

/** An article prepared for rendering. */
export interface SiteArticle {
  meta: ArticleMetadata;
  body: string;
  issue: SiteIssue;
  /** Site-relative permanent path, e.g. articles/<id>/. */
  path: string;
  fixture: boolean;
  /** Schema version 2 takeaway from the front matter; null for version 1 articles. */
  summary: string | null;
  /** Schema version 2 note on the assumed reader; null when absent. */
  audienceNote: string | null;
  /** Schema version 2 glossary (empty when absent). */
  glossary: GlossaryEntry[];
  /** Schema version 2 claim kinds the article separates (empty when absent). */
  claimKinds: ClaimKind[];
}

/** The whole site model. */
export interface Site {
  /** True when this build contains fictional fixture content. */
  fixtureBuild: boolean;
  /** All issues, newest first. */
  issues: SiteIssue[];
  daily: SiteIssue[];
  weekly: SiteIssue[];
  articles: SiteArticle[];
  articleById: Map<string, SiteArticle>;
  issueById: Map<string, SiteIssue>;
  /** Correction notices by the ID of the past article they point to (derived at build time). */
  correctionsByArticle: Map<string, CorrectionNotice[]>;
}

/** Error thrown when content breaks a site-level rule. */
export class SiteContentError extends Error {}

/**
 * Resolves the content directory from TECHSCOPE_CONTENT_DIR (default: Content).
 *
 * @returns Absolute path of the content root.
 */
export function ResolveContentDir(): string {
  return path.resolve(process.env.TECHSCOPE_CONTENT_DIR ?? "Content");
}

/**
 * Builds the site model from loaded issues. Pure; used by LoadSite and by tests.
 *
 * @param loaded - Issues from the content loader.
 * @param allowFixtures - Whether fixture-flagged content may be included.
 * @returns The site model.
 * @throws SiteContentError for fixture leaks, duplicate IDs or missing metadata.
 */
export function BuildSite(loaded: LoadedIssue[], allowFixtures: boolean): Site {
  const issues: SiteIssue[] = loaded.map((item) => {
    const meta = item.metadata;
    if (meta === null) throw new SiteContentError(`${item.issueId}: Metadata.json is missing`);
    const fixture = meta.fixture === true;
    if (fixture && !allowFixtures) throw new SiteContentError(`${item.issueId}: fixture content must not be built without TECHSCOPE_BUILD_FIXTURES=1 (real content never contains fixtures)`);
    if (!fixture && allowFixtures) throw new SiteContentError(`${item.issueId}: a fixture build must contain only fixture content`);
    const key = item.edition === "daily" ? item.issueId.slice("daily-".length) : item.issueId.slice("weekly-".length);
    const sortDate = ToJstDate(meta.periodStart) ?? key;
    const pagePath = item.edition === "daily" ? DailyPath(key) : WeeklyPath(key);
    const issue: SiteIssue = { id: item.issueId, edition: item.edition, key, sortDate, path: pagePath, loaded: item, meta, fixture, articles: [], sources: item.sources?.sources ?? [], charts: item.charts, tables: item.tables, diagrams: item.diagrams };
    issue.articles = item.articles.map((a) => ({ meta: a.meta, body: a.body, issue, path: ArticlePath(a.meta.id), fixture, summary: a.summary, audienceNote: a.audienceNote, glossary: a.glossary, claimKinds: a.claimKinds }));
    return issue;
  });
  issues.sort((a, b) => (a.sortDate === b.sortDate ? b.id.localeCompare(a.id) : b.sortDate.localeCompare(a.sortDate)));

  const articles = issues.flatMap((i) => i.articles);
  const articleById = new Map<string, SiteArticle>();
  for (const article of articles) {
    if (articleById.has(article.meta.id)) throw new SiteContentError(`duplicate article id: ${article.meta.id}`);
    articleById.set(article.meta.id, article);
  }
  const issueById = new Map(issues.map((i) => [i.id, i]));
  return { fixtureBuild: allowFixtures && issues.length > 0, issues, daily: issues.filter((i) => i.edition === "daily"), weekly: issues.filter((i) => i.edition === "weekly"), articles, articleById, issueById, correctionsByArticle: CollectCorrectionNotices(loaded) };
}

/**
 * Loads (once per process) the site model for the configured content directory.
 *
 * @returns The cached site model.
 */
export function LoadSite(): Site {
  const cache = globalThis as { __techscopeSite?: Site };
  cache.__techscopeSite ??= BuildSite(LoadContentOrThrow(ResolveContentDir()), process.env.TECHSCOPE_BUILD_FIXTURES === "1");
  return cache.__techscopeSite;
}

/**
 * Returns the previous (older) and next (newer) issue of the same edition.
 *
 * @param site - The site model.
 * @param issue - The reference issue.
 * @returns Neighbors, each possibly null.
 */
export function GetIssueNeighbors(site: Site, issue: SiteIssue): { prev: SiteIssue | null; next: SiteIssue | null } {
  const list = issue.edition === "daily" ? site.daily : site.weekly;
  const index = list.findIndex((i) => i.id === issue.id);
  return { prev: list[index + 1] ?? null, next: index > 0 ? (list[index - 1] ?? null) : null };
}

/**
 * Returns the previous and next articles within the same issue.
 *
 * @param article - The reference article.
 * @returns Neighbors, each possibly null.
 */
export function GetArticleNeighbors(article: SiteArticle): { prev: SiteArticle | null; next: SiteArticle | null } {
  const list = article.issue.articles;
  const index = list.findIndex((a) => a.meta.id === article.meta.id);
  return { prev: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

/**
 * Finds issues related to an issue: referenced dailies for a weekly, containing weeklies for a daily.
 *
 * @param site - The site model.
 * @param issue - The reference issue.
 * @returns Related issues (no duplicates, never the issue itself).
 */
export function GetRelatedIssues(site: Site, issue: SiteIssue): SiteIssue[] {
  const related = new Map<string, SiteIssue>();
  if (issue.edition === "weekly") {
    for (const id of issue.meta.dailyRefs ?? []) {
      const found = site.issueById.get(id);
      if (found) related.set(found.id, found);
    }
  } else {
    const { isoYear, week } = GetIsoWeek(issue.key);
    const weekly = site.issueById.get(`weekly-${String(isoYear).padStart(4, "0")}-W${String(week).padStart(2, "0")}`);
    if (weekly) related.set(weekly.id, weekly);
    for (const w of site.weekly) if (w.meta.dailyRefs?.includes(issue.id)) related.set(w.id, w);
  }
  return [...related.values()];
}

/**
 * Finds articles that list the given article as related (reverse relations).
 *
 * @param site - The site model.
 * @param articleId - The referenced article ID.
 * @returns Articles pointing at it.
 */
export function GetBacklinks(site: Site, articleId: string): SiteArticle[] {
  return site.articles.filter((a) => a.meta.relatedArticleIds.includes(articleId) || a.meta.correctionRefs.includes(articleId));
}

/**
 * Picks the major topics for the home page: major articles first, then notable, newest issues first.
 *
 * @param site - The site model.
 * @param limit - Maximum number of topics.
 * @returns Up to `limit` articles.
 */
export function PickMajorTopics(site: Site, limit = 5): SiteArticle[] {
  const major = site.articles.filter((a) => a.meta.importance === "major");
  const notable = site.articles.filter((a) => a.meta.importance === "notable");
  return [...major, ...notable].slice(0, limit);
}

/**
 * Returns the correction notices that point at an article of a past issue.
 *
 * @param site - The site model.
 * @param articleId - The corrected article's ID.
 * @returns Notices (oldest first), each with the correcting issue resolved; unknown issues are skipped.
 */
export function GetCorrectionNotices(site: Site, articleId: string): { notice: CorrectionNotice; issue: SiteIssue }[] {
  return (site.correctionsByArticle.get(articleId) ?? []).flatMap((notice) => {
    const issue = site.issueById.get(notice.issueId);
    return issue ? [{ notice, issue }] : [];
  });
}

/**
 * Picks the reader-facing summary of an article: the version 2 takeaway, else the first paragraph of the 概要 section.
 *
 * @param article - The article.
 * @returns Plain-text summary, or null when none exists.
 */
export function GetArticleSummary(article: SiteArticle): string | null {
  return article.summary ?? ExtractSectionSummary(article.body, "概要");
}

/**
 * Creates the Markdown render context for a document of an issue.
 *
 * @param site - The site model.
 * @param issue - The owning issue.
 * @param sourceIds - Source IDs that may be linked from the text.
 * @param anchorPrefix - Anchor prefix keeping ids unique on the page.
 * @param extras - Optional claim kinds and glossary of an article.
 * @returns The render context.
 */
export function CreateRenderContext(site: Site, issue: SiteIssue, sourceIds: Iterable<string>, anchorPrefix: string, extras: Pick<RenderContext, "claimKinds" | "glossary"> = {}): RenderContext {
  return {
    issueId: issue.id,
    ResolveArticle: (id) => site.articleById.get(id)?.path ?? null,
    ResolveIssue: (id) => site.issueById.get(id)?.path ?? null,
    AssetUrl: (issueId, fileName) => Href(`assets/${issueId}/${fileName}`),
    sourceIds: new Set(sourceIds),
    sourceTitles: new Map(issue.sources.map((s) => [s.id, s.title])),
    anchorPrefix,
    Href,
    ...extras,
  };
}

/**
 * Renders a Markdown document of an issue.
 *
 * @param site - The site model.
 * @param issue - The owning issue.
 * @param body - Markdown body.
 * @param anchorPrefix - Anchor prefix for ids.
 * @returns The rendered HTML and headings.
 */
export function RenderIssueMarkdown(site: Site, issue: SiteIssue, body: string, anchorPrefix: string): RenderedMarkdown {
  return RenderMarkdown(
    body,
    CreateRenderContext(
      site,
      issue,
      issue.sources.map((s) => s.id),
      anchorPrefix,
    ),
  );
}
