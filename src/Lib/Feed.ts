// RSS 2.0 feed generation: GUID is the immutable issue ID, links are absolute and items carry summary plus link.
import type { SiteIssue } from "./Site.ts";
import { ToRfc822 } from "./DateFormat.ts";
import { AbsoluteUrl, Href } from "./Paths.ts";
import { CURRENT_LOCALE, T } from "../I18n/Index.ts";
import { ExtractSectionSummary } from "./Markdown.ts";

/**
 * Escapes text for XML element content and attributes.
 *
 * @param text - Raw text.
 * @returns XML-safe text.
 */
export function EscapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] as string).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

/** Feed variants. */
export type FeedKind = "all" | "daily" | "weekly";

/**
 * Chooses the publication timestamp of an issue: the recorded publishedAt, else the scheduled target.
 *
 * @param issue - The issue.
 * @returns An offset ISO date-time.
 */
export function GetFeedDate(issue: SiteIssue): string {
  return issue.meta.publishedAt ?? issue.meta.scheduledAt;
}

/**
 * Builds the plain-text description of one feed item: the summary and the article list.
 *
 * @param issue - The issue.
 * @returns Plain text.
 */
export function BuildItemDescription(issue: SiteIssue): string {
  const summary = issue.meta.summary ?? (issue.loaded.indexBody ? ExtractSectionSummary(issue.loaded.indexBody, issue.edition === "daily" ? "本日のまとめ" : "今週のまとめ") : null) ?? issue.meta.title;
  const titles = issue.articles.map((a) => `- ${a.meta.titleJa}`).join("\n");
  const parts = [summary];
  if (titles) parts.push(`${T("feed.articles")}:\n${titles}`);
  parts.push(T("feed.readMore", { url: AbsoluteUrl(issue.path) }));
  return parts.join("\n\n");
}

/**
 * Renders an RSS 2.0 document.
 *
 * @param kind - Which issues the feed carries (used for title, self link and description).
 * @param issues - Issues to include, newest first.
 * @returns The XML text.
 */
export function RenderFeed(kind: FeedKind, issues: SiteIssue[]): string {
  const selfPath = kind === "all" ? "rss.xml" : `${kind}/rss.xml`;
  const titleSuffix = kind === "all" ? "" : ` ${T(kind === "daily" ? "feeds.daily" : "feeds.weekly")}`;
  const description = T(kind === "all" ? "feed.description" : kind === "daily" ? "feed.descriptionDaily" : "feed.descriptionWeekly");
  const dates = issues.map((i) => ToRfc822(GetFeedDate(i))).filter((d): d is string => d !== null);
  const items = issues
    .map((issue) => {
      const link = AbsoluteUrl(issue.path);
      const pubDate = ToRfc822(GetFeedDate(issue));
      return ["    <item>", `      <title>${EscapeXml(issue.meta.title)}</title>`, `      <link>${EscapeXml(link)}</link>`, `      <guid isPermaLink="false">${EscapeXml(issue.id)}</guid>`, ...(pubDate ? [`      <pubDate>${pubDate}</pubDate>`] : []), `      <description>${EscapeXml(BuildItemDescription(issue))}</description>`, "    </item>"].join("\n");
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${EscapeXml(T("site.name") + titleSuffix)}</title>
    <link>${EscapeXml(AbsoluteUrl(""))}</link>
    <description>${EscapeXml(description)}</description>
    <language>${CURRENT_LOCALE}</language>
${dates[0] ? `    <lastBuildDate>${dates[0]}</lastBuildDate>\n` : ""}    <atom:link href="${EscapeXml(AbsoluteUrl(selfPath))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

/**
 * Returns the root-relative URL of a feed (for autodiscovery links).
 *
 * @param kind - The feed kind.
 * @returns A URL under the base path.
 */
export function FeedHref(kind: FeedKind): string {
  return Href(kind === "all" ? "rss.xml" : `${kind}/rss.xml`);
}
