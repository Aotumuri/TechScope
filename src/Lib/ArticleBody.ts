// Article body rendering with inline figures: directive lines ({{chart:ID}}, {{table:ID}}, {{diagram:ID}}) become figure parts placed in reading order; Markdown around them is rendered once so heading ids stay unique.
import { ExtractFigureDirectives, type FigureKind } from "../../Scripts/Lib/MarkdownCheck.ts";
import { CreateRenderContext, type Site, type SiteArticle } from "./Site.ts";
import { RenderMarkdown, type RenderedHeading } from "./Markdown.ts";

/** One piece of an article body in reading order: rendered HTML or a figure to place. */
export type ArticlePart = { kind: "html"; html: string } | { kind: "figure"; figure: FigureKind; id: string };

/** The rendered article body. */
export interface RenderedArticleBody {
  /** HTML and figure parts in reading order. */
  parts: ArticlePart[];
  /** Headings of the whole body. */
  headings: RenderedHeading[];
  /** Keys (`chart:ID`, `table:ID`, `diagram:ID`) of figures placed by a directive. */
  placed: Set<string>;
}

const PLACEHOLDER = /<p>@@TSFIGURE(\d+)@@<\/p>\n?/;

/**
 * Builds the key that identifies a figure of an article.
 *
 * @param figure - Figure kind.
 * @param id - Figure ID.
 * @returns Key such as `diagram:fx-infer-pipeline`.
 */
export function FigureKey(figure: FigureKind, id: string): string {
  return `${figure}:${id}`;
}

/**
 * Renders an article body, replacing every directive line by a figure part (a directive is never printed as text).
 *
 * @param site - The site model.
 * @param article - The article to render.
 * @returns The ordered parts, the headings and the set of placed figures.
 * @throws MarkdownRenderError for unsafe Markdown or unresolved links.
 */
export function RenderArticleBody(site: Site, article: SiteArticle): RenderedArticleBody {
  const { issue } = article;
  const { directives } = ExtractFigureDirectives(article.body);
  const lines = article.body.replace(/\r\n?/g, "\n").split("\n");
  const placed = new Set<string>();
  const figures: { figure: FigureKind; id: string }[] = [];
  for (const d of directives) {
    const key = FigureKey(d.kind, d.id);
    if (placed.has(key)) {
      lines[d.line - 1] = "";
      continue;
    }
    placed.add(key);
    lines[d.line - 1] = `\n@@TSFIGURE${figures.length}@@\n`;
    figures.push({ figure: d.kind, id: d.id });
  }
  const context = CreateRenderContext(
    site,
    issue,
    issue.sources.map((s) => s.id),
    "",
    { claimKinds: article.claimKinds, glossary: article.glossary },
  );
  const rendered = RenderMarkdown(lines.join("\n"), context);
  const parts: ArticlePart[] = [];
  let rest = rendered.html;
  for (;;) {
    const match = PLACEHOLDER.exec(rest);
    if (!match) break;
    const before = rest.slice(0, match.index);
    if (before.trim() !== "") parts.push({ kind: "html", html: before });
    const figure = figures[Number(match[1])] as { figure: FigureKind; id: string };
    parts.push({ kind: "figure", ...figure });
    rest = rest.slice(match.index + match[0].length);
  }
  if (rest.trim() !== "") parts.push({ kind: "html", html: rest });
  return { parts, headings: rendered.headings, placed };
}
