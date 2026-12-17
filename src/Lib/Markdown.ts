// Markdown rendering with raw HTML disabled: resolves article:/issue: links and Assets/ images, links [S1] citations, adds heading ids and wraps tables.
import MarkdownIt, { type MarkdownIt as MarkdownItInstance, type StateCore, type Token } from "markdown-it";
import { FindMarkdownProblems, StripCode } from "../../Scripts/Lib/MarkdownCheck.ts";
import { CLAIM_LABELS, type ClaimKind } from "../../Scripts/Lib/Types.ts";
import { T, type MessageKey } from "../I18n/Index.ts";

/** Resolves references while rendering one document. */
export interface RenderContext {
  /** Issue ID owning the document (for Assets/ URLs and error messages). */
  issueId: string;
  /** Maps an article ID to its root-relative URL, or null if unknown. */
  ResolveArticle(id: string): string | null;
  /** Maps an issue ID to its root-relative URL, or null if unknown. */
  ResolveIssue(id: string): string | null;
  /** Builds the root-relative URL of an issue asset file name. */
  AssetUrl(issueId: string, fileName: string): string;
  /** Source IDs that exist for the document; only these [Sn] markers become links. */
  sourceIds: ReadonlySet<string>;
  /** Titles of sources by ID, for the link title attribute. */
  sourceTitles: ReadonlyMap<string, string>;
  /** Prefix for heading and citation anchors (keeps ids unique within a page). */
  anchorPrefix: string;
  /** Root-relative URL builder for in-site paths. */
  Href(path: string): string;
  /** Claim kinds declared by the article; matching level-2 headings get a labeled badge. */
  claimKinds?: readonly ClaimKind[];
  /** Glossary terms: the first use of each in running text becomes a link to its definition. */
  glossary?: readonly { term: string; definition: string }[];
}

/** Headings of the claim sections defined by the editorial rules. */
export const CLAIM_HEADINGS: Readonly<Record<string, ClaimKind>> = {
  発表元の主張: "vendor-claim",
  独立した検証・反証: "independent-verification",
  TechScopeの考察: "analysis",
};

/** Fragment id of a glossary definition on the page (shared by the term links and the glossary block). */
export function GlossaryAnchor(prefix: string, index: number): string {
  return `${prefix}glossary-${index}`;
}

/** A heading found while rendering. */
export interface RenderedHeading {
  id: string;
  text: string;
  level: number;
}

/** Result of rendering Markdown. */
export interface RenderedMarkdown {
  html: string;
  headings: RenderedHeading[];
}

/** Error raised for content that cannot be rendered safely. */
export class MarkdownRenderError extends Error {}

const CITATION = /\[(S[1-9][0-9]*)\]/g;

function NewMarkdown(): MarkdownItInstance {
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false, breaks: false });
  md.disable(["html_block", "html_inline"]);
  return md;
}

function SplitCitations(state: StateCore, ctx: RenderContext): void {
  for (const block of state.tokens) {
    if (block.type !== "inline" || !block.children) continue;
    const out: Token[] = [];
    let linkDepth = 0;
    for (const child of block.children) {
      if (child.type === "link_open") linkDepth++;
      if (child.type === "link_close") linkDepth--;
      if (child.type !== "text" || linkDepth > 0 || !/\[S[1-9][0-9]*\]/.test(child.content)) {
        out.push(child);
        continue;
      }
      let last = 0;
      for (const m of child.content.matchAll(CITATION)) {
        const id = m[1] as string;
        const start = m.index ?? 0;
        if (!ctx.sourceIds.has(id)) continue;
        if (start > last) out.push(Object.assign(new state.Token("text", "", 0), { content: child.content.slice(last, start) }));
        const open = new state.Token("link_open", "a", 1);
        open.attrs = [
          ["href", `#${ctx.anchorPrefix}src-${id}`],
          ["class", "citation"],
          ["title", T("source.citationTitle", { id, title: ctx.sourceTitles.get(id) ?? id })],
        ];
        const text = Object.assign(new state.Token("text", "", 0), { content: `[${id}]` });
        out.push(open, text, new state.Token("link_close", "a", -1));
        last = start + m[0].length;
      }
      if (last < child.content.length) out.push(Object.assign(new state.Token("text", "", 0), { content: child.content.slice(last) }));
    }
    block.children = out;
  }
}

/** Turns an inline claim label at the start of a paragraph or list item into a badge token (the label text stays readable and searchable). */
function BadgeClaimLabels(state: StateCore): void {
  state.tokens.forEach((block, i) => {
    if (block.type !== "inline" || !block.children || state.tokens[i - 1]?.type !== "paragraph_open") return;
    const first = block.children[0];
    if (!first || first.type !== "text") return;
    const prefix = Object.keys(CLAIM_LABELS).find((label) => first.content.startsWith(label));
    if (prefix === undefined) return;
    const badge = new state.Token("claim_label", "span", 0);
    badge.meta = { kind: CLAIM_LABELS[prefix] as ClaimKind, text: prefix.slice(1, -1) };
    const rest = first.content.slice(prefix.length);
    block.children.splice(0, 1, badge, ...(rest === "" ? [] : [Object.assign(new state.Token("text", "", 0), { content: rest })]));
  });
}

function LinkGlossaryTerms(state: StateCore, ctx: RenderContext): void {
  const glossary = ctx.glossary ?? [];
  const used = new Set<number>();
  state.tokens.forEach((block, blockIndex) => {
    if (block.type !== "inline" || !block.children || state.tokens[blockIndex - 1]?.type === "heading_open") return;
    const out: Token[] = [];
    let linkDepth = 0;
    for (const child of block.children) {
      if (child.type === "link_open") linkDepth++;
      if (child.type === "link_close") linkDepth--;
      const index = child.type === "text" && linkDepth === 0 ? glossary.findIndex((g, i) => !used.has(i) && child.content.includes(g.term)) : -1;
      if (index < 0) {
        out.push(child);
        continue;
      }
      const entry = glossary[index] as { term: string; definition: string };
      used.add(index);
      const at = child.content.indexOf(entry.term);
      const text = (content: string): Token => Object.assign(new state.Token("text", "", 0), { content });
      if (at > 0) out.push(text(child.content.slice(0, at)));
      const open = new state.Token("link_open", "a", 1);
      open.attrs = [
        ["href", `#${GlossaryAnchor(ctx.anchorPrefix, index)}`],
        ["class", "term"],
        ["title", entry.definition],
        ["aria-describedby", `${GlossaryAnchor(ctx.anchorPrefix, index)}-def`],
      ];
      out.push(open, text(entry.term), new state.Token("link_close", "a", -1));
      const rest = child.content.slice(at + entry.term.length);
      if (rest) out.push(text(rest));
    }
    block.children = out;
  });
}

/**
 * Renders Markdown to sanitized HTML.
 *
 * @param body - Markdown without front matter.
 * @param ctx - Reference resolution context.
 * @returns The HTML and the headings found.
 * @throws MarkdownRenderError when the Markdown contains raw HTML, disallowed links or unresolved internal references.
 */
export function RenderMarkdown(body: string, ctx: RenderContext): RenderedMarkdown {
  const problems = FindMarkdownProblems(body);
  if (problems.length > 0) throw new MarkdownRenderError(`${ctx.issueId}: unsafe Markdown: ${problems.map((p) => `line ${p.line}: ${p.message}`).join("; ")}`);

  const md = NewMarkdown();
  const headings: RenderedHeading[] = [];
  md.core.ruler.push("techscope_citations", (state) => SplitCitations(state, ctx));
  md.core.ruler.push("techscope_claim_labels", (state) => BadgeClaimLabels(state));
  if (ctx.glossary && ctx.glossary.length > 0) md.core.ruler.push("techscope_glossary", (state) => LinkGlossaryTerms(state, ctx));
  md.core.ruler.push("techscope_headings", (state) => {
    state.tokens.forEach((token, i) => {
      if (token.type !== "heading_open") return;
      const level = Math.max(2, Number(token.tag.slice(1)));
      token.tag = `h${level}`;
      const inline = state.tokens[i + 1];
      const close = state.tokens[i + 2];
      if (close) close.tag = `h${level}`;
      const text =
        inline?.children
          ?.filter((c) => c.type === "text" || c.type === "code_inline")
          .map((c) => c.content)
          .join("") ?? "";
      const id = `${ctx.anchorPrefix}sec-${headings.length + 1}`;
      token.attrSet("id", id);
      const claim = level === 2 ? CLAIM_HEADINGS[text] : undefined;
      if (claim && ctx.claimKinds?.includes(claim)) {
        token.attrJoin("class", "claim-heading");
        token.attrSet("data-claim", claim);
        const badge = new state.Token("claim_badge", "span", 0);
        badge.meta = { kind: claim };
        inline?.children?.push(badge);
      }
      headings.push({ id, text, level });
    });
  });

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx] as Token;
    const href = String(token.attrGet("href") ?? "");
    if (token.attrGet("class") === "citation") return self.renderToken(tokens, idx, options);
    if (href.startsWith("article:")) {
      const url = ctx.ResolveArticle(href.slice("article:".length));
      if (url === null) throw new MarkdownRenderError(`${ctx.issueId}: unresolved article link ${href}`);
      token.attrSet("href", ctx.Href(url));
    } else if (href.startsWith("issue:")) {
      const url = ctx.ResolveIssue(href.slice("issue:".length));
      if (url === null) throw new MarkdownRenderError(`${ctx.issueId}: unresolved issue link ${href}`);
      token.attrSet("href", ctx.Href(url));
    } else if (/^https:\/\//i.test(href)) {
      token.attrSet("rel", "noopener noreferrer nofollow");
      token.attrJoin("class", "external");
    } else if (href.startsWith("#")) {
      token.attrSet("href", `#${ctx.anchorPrefix}${href.slice(1)}`);
    } else {
      throw new MarkdownRenderError(`${ctx.issueId}: link target not allowed: ${href}`);
    }
    return self.renderToken(tokens, idx, options);
  };

  md.renderer.rules.image = (tokens, idx, _options, _env, self) => {
    const token = tokens[idx] as Token;
    const src = String(token.attrGet("src") ?? "");
    const match = /^Assets\/([A-Za-z0-9][A-Za-z0-9_.-]*)$/.exec(src);
    if (!match) throw new MarkdownRenderError(`${ctx.issueId}: image target not allowed: ${src}`);
    token.attrSet("src", ctx.AssetUrl(ctx.issueId, match[1] as string));
    token.attrSet("alt", self.renderInlineAsText(token.children ?? [], _options, _env));
    token.attrSet("loading", "lazy");
    token.attrSet("decoding", "async");
    return self.renderToken(tokens, idx, _options);
  };

  md.renderer.rules.claim_badge = (tokens, idx) => {
    const kind = ((tokens[idx] as Token).meta as { kind: ClaimKind }).kind;
    return ` <span class="claim-badge" aria-hidden="true">${md.utils.escapeHtml(T(`claim.${kind}.badge` as MessageKey))}</span>`;
  };

  md.renderer.rules.claim_label = (tokens, idx) => {
    const meta = (tokens[idx] as Token).meta as { kind: ClaimKind; text: string };
    return `<span class="claim-label" data-claim="${meta.kind}">${md.utils.escapeHtml(meta.text)}</span>`;
  };

  md.renderer.rules.table_open = () => `<div class="table-scroll" role="region" tabindex="0" aria-label="${T("md.tableRegion")}"><table>`;
  md.renderer.rules.table_close = () => "</table></div>";

  const html = md.render(body);
  return { html, headings };
}

/**
 * Extracts a level-2 section of Markdown as plain text paragraphs.
 *
 * @param body - Markdown text.
 * @param heading - The section heading text, e.g. 概要.
 * @returns Plain text of the first paragraph of the section, or null when the section is missing.
 */
export function ExtractSectionSummary(body: string, heading: string): string | null {
  const lines = StripCode(body);
  const start = lines.findIndex((line) => new RegExp(`^ {0,3}##\\s+${heading}\\s*#*\\s*$`).test(line));
  if (start < 0) return null;
  const paragraph: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {0,3}#{1,6}\s/.test(line)) break;
    if (line.trim() === "") {
      if (paragraph.length > 0) break;
      continue;
    }
    paragraph.push(line.trim());
  }
  return paragraph.length > 0 ? ToPlainText(paragraph.join(" ")) : null;
}

/**
 * Reduces inline Markdown to plain text (links keep their label, citation markers are removed).
 *
 * @param text - Inline Markdown.
 * @returns Plain text.
 */
export function ToPlainText(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\((?:[^)]*)\)/g, "$1")
    .replace(/\s*\[S[1-9][0-9]*\]/g, "")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
