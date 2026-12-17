// Unit tests for Markdown analysis: citations, headings, link allow list, raw HTML and MDX rejection.
import { describe, expect, it } from "vitest";
import { ExtractCitations, ExtractClaimLabels, ExtractFigureDirectives, ExtractLinks, ExtractSectionHeadings, FindMarkdownProblems, StripCode } from "../../Scripts/Lib/MarkdownCheck.ts";

describe("Markdown extraction", () => {
  it("ignores code when extracting citations and headings", () => {
    const body = "## 概要\n本文 [S1] と [S12]。\n```\n[S99]\n## 偽見出し\n```\n`[S98]`\n";
    expect(ExtractCitations(body).map((c) => c.id)).toEqual(["S1", "S12"]);
    expect(ExtractSectionHeadings(body)).toEqual(["概要"]);
    expect(StripCode(body)).toHaveLength(body.split("\n").length);
  });

  it("extracts inline links, images and reference definitions", () => {
    const links = ExtractLinks("[a](https://x.test/a) ![b](Assets/b.svg)\n[ref]: https://y.test/");
    expect(links.map((l) => [l.url, l.isImage])).toEqual([
      ["https://x.test/a", false],
      ["Assets/b.svg", true],
      ["https://y.test/", false],
    ]);
  });
});

describe("Markdown safety", () => {
  it("accepts plain Markdown with https links, anchors, article links and code", () => {
    const body = "## 概要\n[公式](https://example.com/a) [内部](#top) [記事](article:fx-1)\n```html\n<script>alert(1)</script>\n```\n`<b>`";
    expect(FindMarkdownProblems(body)).toEqual([]);
  });

  it.each([
    ["script tag", "<script>alert(1)</script>"],
    ["iframe", '<iframe src="https://example.com"></iframe>'],
    ["html comment", "<!-- hidden -->"],
    ["inline html", "text <b>bold</b>"],
    ["mdx import", "import X from './x.jsx'"],
    ["mdx export", "export const a = 1"],
    ["mdx expression", "{props.value}"],
    ["javascript link", "[x](javascript:alert(1))"],
    ["data link", "[x](data:text/html;base64,AAAA)"],
    ["http link", "[x](http://example.com)"],
    ["protocol relative", "[x](//evil.example/x)"],
    ["relative traversal", "[x](../Secret.md)"],
    ["credentials", "[x](https://user:pw@example.com/)"],
    ["image outside Assets", "![x](https://example.com/x.png)"],
    ["reference javascript", "[r]: javascript:alert(1)"],
  ])("rejects %s", (_name, body) => {
    expect(FindMarkdownProblems(body).length).toBeGreaterThan(0);
  });
});

describe("figure directives (schema version 2)", () => {
  it("extracts well-formed directives alone on their lines", () => {
    const body = "text\n\n{{chart:my-chart}}\n  {{table:t1}}  \n{{diagram:flow-a}}\n";
    const { directives, problems } = ExtractFigureDirectives(body);
    expect(problems).toEqual([]);
    expect(directives).toEqual([
      { kind: "chart", id: "my-chart", line: 3 },
      { kind: "table", id: "t1", line: 4 },
      { kind: "diagram", id: "flow-a", line: 5 },
    ]);
  });

  it("ignores directives inside code fences and inline code", () => {
    const body = "```\n{{chart:in-fence}}\n```\n\nUse `{{chart:inline}}` to place a chart.\n";
    expect(ExtractFigureDirectives(body)).toEqual({ directives: [], problems: [] });
  });

  it("reports unknown, malformed and non-standalone directives", () => {
    const messages = ExtractFigureDirectives("{{figure:a}}\n{{chart: spaced}}\n{{chart:Upper}}\nsee {{chart:a}} here\n> {{table:b}}\nsee {{video:x}} too\n").problems.map((p) => p.message);
    expect(messages).toHaveLength(6);
    expect(messages[0]).toContain("unknown directive");
    expect(messages[1]).toContain("malformed figure directive");
    expect(messages[2]).toContain("malformed figure directive");
    expect(messages[3]).toContain("alone on its line");
    expect(messages[4]).toContain("alone on its line");
    expect(messages[5]).toContain("unknown directive");
  });

  it("is only enabled through the option", () => {
    expect(FindMarkdownProblems("{{chart:a}}\n", { allowFigureDirectives: true })).toEqual([]);
    expect(FindMarkdownProblems("{{figure:a}}\n", { allowFigureDirectives: true })).toHaveLength(1);
    expect(FindMarkdownProblems("<b>x</b>\n", { allowFigureDirectives: true })).toHaveLength(1);
  });
});

describe("inline claim labels (schema version 2)", () => {
  it("finds labels at the start of paragraphs and list items only", () => {
    const body = ["【発表元の主張】速くなったと述べる [S1]。", "", "文中の【独立評価】は数えない。", "", "- 【独立評価】第三者が測定した [S2]。", "1. 【TechScopeの考察】条件が違う。", "", "続きの行", "【発表元の主張】段落途中は数えない。", "", "```", "【独立評価】コード内", "```"].join("\n");
    expect(ExtractClaimLabels(body)).toEqual([
      { kind: "vendor-claim", line: 1 },
      { kind: "independent-verification", line: 5 },
      { kind: "analysis", line: 6 },
    ]);
  });
});
