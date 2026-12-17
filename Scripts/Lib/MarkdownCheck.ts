// Markdown analysis for issue content: strips code, extracts headings/citations/links/figure directives/inline claim labels and rejects raw HTML, MDX and dangerous links.
import { CLAIM_LABELS } from "./Types.ts";
import type { ClaimKind } from "./Types.ts";

/** A problem found in Markdown. */
export interface MarkdownProblem {
  line: number;
  message: string;
}

/** A link or image target found in Markdown. */
export interface MarkdownLink {
  line: number;
  url: string;
  isImage: boolean;
}

/** Sections that major and notable articles must contain. */
export const FULL_ARTICLE_SECTIONS: readonly string[] = ["概要", "何が新しいか", "仕組み", "意義", "限界・不確実性", "出典"];

/** Sections that brief articles must contain. */
export const BRIEF_ARTICLE_SECTIONS: readonly string[] = ["概要", "重要性", "出典"];

/** Sections that schema version 2 major and notable articles must contain. */
export const V2_FULL_ARTICLE_SECTIONS: readonly string[] = ["限界・不確実性", "出典"];

/** Sections that schema version 2 brief articles must contain. */
export const V2_BRIEF_ARTICLE_SECTIONS: readonly string[] = ["出典"];

/** Level-2 heading that each declared claim kind (front matter claimKinds) requires in the article body. */
export const CLAIM_KIND_HEADINGS: Readonly<Record<string, string>> = {
  "vendor-claim": "発表元の主張",
  "independent-verification": "独立した検証・反証",
  analysis: "TechScopeの考察",
};

/** An inline claim label found at the start of a paragraph or list item. */
export interface ClaimLabel {
  kind: ClaimKind;
  line: number;
}

/** Kinds of figures that can be placed inline with a directive. */
export type FigureKind = "chart" | "table" | "diagram";

/** A figure placement directive such as {{chart:my-chart}} on its own line. */
export interface FigureDirective {
  kind: FigureKind;
  id: string;
  line: number;
}

/** Options for FindMarkdownProblems. */
export interface MarkdownCheckOptions {
  /** Accept {{chart:ID}}, {{table:ID}} and {{diagram:ID}} directives (schema version 2) and check their syntax. */
  allowFigureDirectives?: boolean;
}

const FIGURE_DIRECTIVE_LINE = /^\{\{(chart|table|diagram):([a-z0-9]+(?:-[a-z0-9]+)*)\}\}$/;
const FIGURE_DIRECTIVE_INLINE = /\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*:[^}]*\}\}/;

const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Blanks out fenced code blocks and inline code spans, keeping line numbering intact.
 *
 * @param body - Markdown text.
 * @returns The same number of lines with code content removed.
 */
export function StripCode(body: string): string[] {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  let fence: string | null = null;
  return lines.map((line) => {
    const m = FENCE_PATTERN.exec(line);
    if (fence === null) {
      if (m) {
        fence = (m[1] as string)[0] as string;
        return "";
      }
      return line.replace(/(`+)[^`]*?\1/g, " ");
    }
    if (m && (m[1] as string)[0] === fence) fence = null;
    return "";
  });
}

/**
 * Extracts level-2 headings (text after "## ").
 *
 * @param body - Markdown text.
 * @returns Heading texts in order.
 */
export function ExtractSectionHeadings(body: string): string[] {
  const result: string[] = [];
  for (const line of StripCode(body)) {
    const m = /^ {0,3}##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) result.push((m[1] as string).trim());
  }
  return result;
}

/**
 * Extracts inline claim labels (【発表元の主張】, 【独立評価】, 【TechScopeの考察】) that start a paragraph or a list item. Code is ignored.
 *
 * @param body - Markdown text.
 * @returns The labels in order with their 1-based line numbers.
 */
export function ExtractClaimLabels(body: string): ClaimLabel[] {
  const result: ClaimLabel[] = [];
  const lines = StripCode(body);
  lines.forEach((line, i) => {
    const listItem = /^\s{0,6}(?:[-*+]|\d+[.)])\s+/.exec(line);
    const startsParagraph = i === 0 || (lines[i - 1] as string).trim() === "";
    if (!listItem && !startsParagraph) return;
    const text = line.slice(listItem ? listItem[0].length : 0).trimStart();
    for (const [prefix, kind] of Object.entries(CLAIM_LABELS)) if (text.startsWith(prefix)) result.push({ kind, line: i + 1 });
  });
  return result;
}

/**
 * Extracts figure placement directives and reports malformed ones. Code fences and inline code are ignored.
 *
 * @param body - Markdown text.
 * @returns The valid directives in order, plus problems for unknown, malformed or non-standalone directives.
 */
export function ExtractFigureDirectives(body: string): { directives: FigureDirective[]; problems: MarkdownProblem[] } {
  const directives: FigureDirective[] = [];
  const problems: MarkdownProblem[] = [];
  StripCode(body).forEach((line, i) => {
    const lineNo = i + 1;
    const trimmed = line.trim();
    const exact = FIGURE_DIRECTIVE_LINE.exec(trimmed);
    if (exact) {
      directives.push({ kind: exact[1] as FigureKind, id: exact[2] as string, line: lineNo });
      return;
    }
    const wholeLine = /^\{\{.*\}\}$/.test(trimmed);
    const inline = FIGURE_DIRECTIVE_INLINE.exec(line);
    if (!wholeLine && !inline) return;
    const name = (/^\{\{\s*([A-Za-z][A-Za-z0-9]*)/.exec(trimmed) ?? inline)?.[1];
    const known = name === "chart" || name === "table" || name === "diagram";
    if (wholeLine) {
      problems.push({ line: lineNo, message: known ? `malformed figure directive "${trimmed}" (write {{${name}:ID}} with a lowercase hyphenated ID and no spaces)` : `unknown directive "${trimmed}" (only {{chart:ID}}, {{table:ID}} and {{diagram:ID}} exist)` });
    } else {
      const inlineName = (inline as RegExpExecArray)[1];
      const inlineKnown = inlineName === "chart" || inlineName === "table" || inlineName === "diagram";
      problems.push({ line: lineNo, message: inlineKnown ? "figure directive must be alone on its line" : `unknown directive "{{${inlineName}:...}}" (only {{chart:ID}}, {{table:ID}} and {{diagram:ID}} exist)` });
    }
  });
  return { directives, problems };
}

/**
 * Extracts source citations such as [S1] outside code.
 *
 * @param body - Markdown text.
 * @returns Citation IDs (e.g. "S1") with the line they occur on.
 */
export function ExtractCitations(body: string): { id: string; line: number }[] {
  const result: { id: string; line: number }[] = [];
  StripCode(body).forEach((line, i) => {
    for (const m of line.matchAll(/\[(S[1-9][0-9]*)\]/g)) result.push({ id: m[1] as string, line: i + 1 });
  });
  return result;
}

/**
 * Extracts inline links, images and reference definitions outside code.
 *
 * @param body - Markdown text.
 * @returns The link targets found.
 */
export function ExtractLinks(body: string): MarkdownLink[] {
  const result: MarkdownLink[] = [];
  StripCode(body).forEach((line, i) => {
    for (const m of line.matchAll(/(!?)\[[^\]]*\]\(\s*([^)\s]*)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g)) {
      result.push({ line: i + 1, url: m[2] as string, isImage: m[1] === "!" });
    }
    const ref = /^ {0,3}\[[^\]]+\]:\s*(\S+)/.exec(line);
    if (ref) result.push({ line: i + 1, url: ref[1] as string, isImage: false });
  });
  return result;
}

/**
 * Classifies a link target against the allow list: https URLs, in-page anchors, article:/issue: references and Assets/ images.
 *
 * @param link - The link to classify.
 * @returns A rejection reason, or null when the target is allowed.
 */
export function FindLinkProblem(link: MarkdownLink): string | null {
  const url = link.url;
  if (url === "") return "empty link target";
  if (link.isImage) {
    return /^Assets\/[A-Za-z0-9][A-Za-z0-9_.-]*\.(svg|webp|png|jpg|jpeg)$/.test(url) ? null : `image target must be a file under Assets/: ${url}`;
  }
  if (url.startsWith("#")) return /^#[^\s#]*$/.test(url) ? null : `invalid anchor: ${url}`;
  if (/^article:[a-z0-9]+(-[a-z0-9]+)*$/.test(url) || /^issue:(daily|weekly)-[0-9A-Za-z-]+$/.test(url)) return null;
  if (/^https:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      if (parsed.username || parsed.password) return `credentials in URL are not allowed: ${parsed.host}`;
      return null;
    } catch {
      return `malformed URL: ${url}`;
    }
  }
  return `link scheme or target is not allowed (only https://, #anchor, article:, issue:): ${url.slice(0, 60)}`;
}

/**
 * Finds raw HTML, MDX constructs and disallowed links in Markdown.
 *
 * @param body - Markdown text (front matter already removed).
 * @param options - Whether figure directives are accepted (schema version 2).
 * @returns The problems found; empty when the Markdown is safe.
 */
export function FindMarkdownProblems(body: string, options: MarkdownCheckOptions = {}): MarkdownProblem[] {
  const problems: MarkdownProblem[] = [];
  const allowDirectives = options.allowFigureDirectives === true;
  StripCode(body).forEach((line, i) => {
    if (allowDirectives && FIGURE_DIRECTIVE_LINE.test(line.trim())) return;
    if (/<\/?[A-Za-z!?]/.test(line)) problems.push({ line: i + 1, message: "raw HTML is not allowed (use Markdown; wrap literal '<x' in a code span)" });
    if (/^\s*(import|export)\s/.test(line)) problems.push({ line: i + 1, message: "MDX import/export is not allowed" });
    if (/^\s*\{[^}]*\}\s*$/.test(line) && !/\$/.test(line)) problems.push({ line: i + 1, message: "MDX expression is not allowed" });
  });
  if (allowDirectives) problems.push(...ExtractFigureDirectives(body).problems);
  for (const link of ExtractLinks(body)) {
    const reason = FindLinkProblem(link);
    if (reason) problems.push({ line: link.line, message: reason });
  }
  return problems;
}
