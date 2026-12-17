// Unit tests for Markdown analysis: citations, headings, link allow list, raw HTML and MDX rejection.
import { describe, expect, it } from "vitest";
import { ExtractCitations, ExtractLinks, ExtractSectionHeadings, FindMarkdownProblems, StripCode } from "../../Scripts/Lib/MarkdownCheck.ts";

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
