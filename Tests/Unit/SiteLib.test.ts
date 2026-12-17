// Unit tests for the site libraries: URL building, i18n parity, CSV escaping, chart spec safety, Markdown sanitization, dates, feeds and the fixture guard.
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LoadContentOrThrow } from "../../Scripts/Lib/ContentLoader.ts";
import { En } from "../../src/I18n/En.ts";
import { Ja } from "../../src/I18n/Ja.ts";
import { FindSvgProblem } from "../../src/Lib/Assets.ts";
import { AssertSafeKey, BuildVegaLiteSpec, ResolveChartRows } from "../../src/Lib/Chart.ts";
import { EscapeCsvCell, ToCsv } from "../../src/Lib/Csv.ts";
import { FormatDisplayDate, ToJstDate, ToRfc822 } from "../../src/Lib/DateFormat.ts";
import { EscapeXml } from "../../src/Lib/Feed.ts";
import { MarkdownRenderError, ExtractSectionSummary, RenderMarkdown, type RenderContext } from "../../src/Lib/Markdown.ts";
import { CreateUrlBuilder, NormalizeBase } from "../../src/Lib/Paths.ts";
import { BuildSite, SiteContentError } from "../../src/Lib/Site.ts";

const FIXTURES = path.resolve("Tests/Fixtures");

const ctx: RenderContext = {
  issueId: "daily-2026-12-16",
  ResolveArticle: (id) => (id === "known" ? "articles/known/" : null),
  ResolveIssue: () => null,
  AssetUrl: (issue, file) => `/assets/${issue}/${file}`,
  sourceIds: new Set(["S1"]),
  sourceTitles: new Map([["S1", "Title"]]),
  anchorPrefix: "",
  Href: (p) => `/TechScope/${p}`,
};

describe("Paths", () => {
  it("normalizes base paths", () => {
    expect(NormalizeBase("TechScope")).toBe("/TechScope/");
    expect(NormalizeBase("/a/b/")).toBe("/a/b/");
    expect(NormalizeBase("/")).toBe("/");
    expect(NormalizeBase(undefined)).toBe("/");
  });
  it("builds relative and absolute URLs under the base", () => {
    const u = CreateUrlBuilder("/TechScope", "https://aotumuri.github.io/");
    expect(u.Href("daily/2026-12-16/")).toBe("/TechScope/daily/2026-12-16/");
    expect(u.Absolute("rss.xml")).toBe("https://aotumuri.github.io/TechScope/rss.xml");
    expect(CreateUrlBuilder("/", "https://x.test").Href("a/")).toBe("/a/");
  });
});

describe("I18n", () => {
  it("has identical keys in ja and en and no empty text", () => {
    expect(Object.keys(En).sort()).toEqual(Object.keys(Ja).sort());
    for (const v of [...Object.values(Ja), ...Object.values(En)]) expect(v.length).toBeGreaterThan(0);
  });
  it("keeps placeholders consistent between locales", () => {
    for (const key of Object.keys(Ja) as (keyof typeof Ja)[]) {
      const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(names(En[key]), key).toEqual(names(Ja[key]));
    }
  });
});

describe("Csv", () => {
  it("quotes and neutralizes formulas", () => {
    expect(EscapeCsvCell('a,"b"')).toBe('"a,""b"""');
    expect(EscapeCsvCell("=1+1")).toBe("'=1+1");
    expect(EscapeCsvCell(-3)).toBe("-3");
    expect(EscapeCsvCell(null)).toBe("");
  });
  it("adds BOM and CRLF", () => {
    expect(ToCsv(["a", "b"], ["a", "b"], [{ a: 1, b: null }])).toBe("\uFEFFa,b\r\n1,\r\n");
  });
});

describe("Chart", () => {
  const issues = LoadContentOrThrow(FIXTURES);
  const daily = issues.find((i) => i.issueId === "daily-2026-12-16")!;
  it("builds a spec with inline data only, no URLs or expressions", () => {
    for (const chart of daily.charts) {
      const spec = BuildVegaLiteSpec(chart, ResolveChartRows(chart, daily.tables));
      const json = JSON.stringify(spec);
      expect(json).not.toMatch(/"url"|"href"|"expr"|"signal"|https?:|"transform"/);
      expect((spec.data as { values: unknown[] }).values.length).toBeGreaterThan(0);
    }
  });
  it("resolves rows from tableRef and keeps missing values as null", () => {
    const chart = daily.charts.find((c) => c.id === "fx-accuracy-bar")!;
    const rows = ResolveChartRows(chart, daily.tables);
    expect(rows.find((r) => r.model === "Baseline X")?.accuracy).toBeNull();
  });
  it("rejects unsafe field keys", () => {
    expect(() => AssertSafeKey("a b")).toThrow();
    expect(() => AssertSafeKey("x'];alert(1)//")).toThrow();
    expect(AssertSafeKey("model_1")).toBe("model_1");
  });
});

describe("Markdown", () => {
  it("rejects raw HTML and dangerous links", () => {
    expect(() => RenderMarkdown("<script>alert(1)</script>", ctx)).toThrow(MarkdownRenderError);
    expect(() => RenderMarkdown("[x](javascript:alert(1))", ctx)).toThrow(MarkdownRenderError);
    expect(() => RenderMarkdown("[x](http://example.org)", ctx)).toThrow(MarkdownRenderError);
  });
  it("resolves internal links, citations and external links", () => {
    const { html } = RenderMarkdown("## 概要\n\n値 84% [S1] [S9] [記事](article:known) [外部](https://example.org/a)\n\n![図](Assets/a.svg)", ctx);
    expect(html).toContain('href="#src-S1"');
    expect(html).not.toContain("#src-S9");
    expect(html).toContain('href="/TechScope/articles/known/"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain('src="/assets/daily-2026-12-16/a.svg"');
    expect(html).toContain('id="sec-1"');
  });
  it("fails on unresolved article links", () => {
    expect(() => RenderMarkdown("[x](article:missing)", ctx)).toThrow(/unresolved/);
  });
  it("extracts a plain-text section summary", () => {
    expect(ExtractSectionSummary("## 概要\n\n**太字** [S1] と [リンク](https://a.b/)。\n\n## 次", "概要")).toBe("太字 と リンク。");
    expect(ExtractSectionSummary("## 他\n\nx", "概要")).toBeNull();
  });
});

describe("Dates and feeds", () => {
  it("converts offsets to JST and keeps date-only values", () => {
    expect(FormatDisplayDate("2026-12-16T15:30:00+09:00", "JST")?.text).toBe("2026-12-16 15:30 JST");
    expect(FormatDisplayDate("2026-12-15T22:30:00-05:00", "JST")?.text).toBe("2026-12-16 12:30 JST");
    expect(FormatDisplayDate("2026-12-16", "JST")).toMatchObject({ dateOnly: true, text: "2026-12-16" });
    expect(FormatDisplayDate("garbage", "JST")).toBeNull();
  });
  it("handles the JST day boundary", () => {
    expect(ToJstDate("2026-12-15T15:00:00+00:00")).toBe("2026-12-16");
    expect(ToJstDate("2026-12-15T14:59:59+00:00")).toBe("2026-12-15");
  });
  it("formats RFC 822 dates", () => {
    expect(ToRfc822("2026-12-17T07:00:00+09:00")).toBe("Thu, 17 Dec 2026 07:00:00 +0900");
  });
  it("escapes XML", () => {
    expect(EscapeXml(`a&b<c>"d"'e'`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;");
  });
});

describe("Site", () => {
  it("rejects fixtures in a normal build and real content in a fixture build", () => {
    const loaded = LoadContentOrThrow(FIXTURES);
    expect(() => BuildSite(loaded, false)).toThrow(SiteContentError);
    const site = BuildSite(loaded, true);
    expect(site.fixtureBuild).toBe(true);
    expect(site.issues.map((i) => i.id)).toEqual(["daily-2026-12-17", "daily-2026-12-16", "weekly-2026-W51"]);
    expect(site.articleById.get("fx-20261216-nova-one-eval")?.path).toBe("articles/fx-20261216-nova-one-eval/");
  });
  it("builds an empty site from empty content", () => {
    const site = BuildSite([], false);
    expect(site.issues).toEqual([]);
    expect(site.fixtureBuild).toBe(false);
  });
});

describe("SVG assets", () => {
  it("rejects active content", () => {
    expect(FindSvgProblem("<svg><script>1</script></svg>")).not.toBeNull();
    expect(FindSvgProblem('<svg onload="x()"></svg>')).not.toBeNull();
    expect(FindSvgProblem('<svg><image href="https://evil/x.png"/></svg>')).not.toBeNull();
    expect(FindSvgProblem('<svg><rect width="1" height="1"/><use href="#a"/></svg>')).toBeNull();
  });
});
