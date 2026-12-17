// Unit tests for the reader-first article model: directive placement, glossary links, claim badges, correction notices, summaries and review display.
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LoadContentOrThrow } from "../../Scripts/Lib/ContentLoader.ts";
import type { ArchitectureDiagram, FlowchartDiagram, ReviewRecord } from "../../Scripts/Lib/Types.ts";
import { FigureKey, RenderArticleBody } from "../../src/Lib/ArticleBody.ts";
import { LayoutArchitecture, LayoutFlowchart, MeasureText, RankNodes, WrapLabel } from "../../src/Lib/DiagramLayout.ts";
import { DescribeGraph } from "../../src/Lib/DiagramText.ts";
import { RenderMarkdown, type RenderContext } from "../../src/Lib/Markdown.ts";
import { BuildReviewView } from "../../src/Lib/ReviewDisplay.ts";
import { BuildSite, GetArticleSummary, GetCorrectionNotices } from "../../src/Lib/Site.ts";

const site = BuildSite(LoadContentOrThrow(path.resolve("Tests/Fixtures")), true);
const infer = site.articleById.get("fx-20261217-fict-infer")!;

const ctx: RenderContext = {
  issueId: "daily-2026-12-17",
  ResolveArticle: () => null,
  ResolveIssue: () => null,
  AssetUrl: (i, f) => `/a/${i}/${f}`,
  sourceIds: new Set(["S1"]),
  sourceTitles: new Map(),
  anchorPrefix: "",
  Href: (p) => `/${p}`,
};

describe("RenderArticleBody", () => {
  const body = RenderArticleBody(site, infer);
  it("replaces directive lines by figure parts in reading order and never prints them", () => {
    const figures = body.parts.filter((p) => p.kind === "figure").map((p) => (p.kind === "figure" ? FigureKey(p.figure, p.id) : ""));
    expect(figures).toEqual(["diagram:fx-infer-before-after", "diagram:fx-infer-pipeline", "diagram:fx-infer-stats", "table:fx-infer-conditions", "chart:fx-infer-throughput"]);
    const html = body.parts.map((p) => (p.kind === "html" ? p.html : "")).join("");
    expect(html).not.toContain("{{");
    expect(html).not.toContain("TSFIGURE");
  });
  it("places a figure after the heading it follows", () => {
    const order = body.parts.map((p) => (p.kind === "figure" ? `F:${p.id}` : p.html));
    const beforeAfter = order.indexOf("F:fx-infer-before-after");
    expect(order[beforeAfter - 1]).toContain("今回の変化");
    expect(order[beforeAfter + 1]).toContain("なぜ可能になったか");
  });
  it("leaves figures that are listed but not placed out of the placed set", () => {
    expect(body.placed.has("diagram:fx-infer-architecture")).toBe(false);
    expect(infer.meta.diagramRefs).toContain("fx-infer-architecture");
  });
  it("keeps heading ids unique across the split segments", () => {
    const ids = body.parts.flatMap((p) => (p.kind === "html" ? [...p.html.matchAll(/ id="(sec-\d+)"/g)].map((m) => m[1]) : []));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(body.headings.length);
  });
  it("links the first use of each glossary term once and adds claim badges for declared kinds", () => {
    const html = body.parts.map((p) => (p.kind === "html" ? p.html : "")).join("");
    expect(html.match(/class="term"/g)?.length).toBe(2);
    expect(html).toContain('href="#glossary-0"');
    expect(html).toContain('aria-describedby="glossary-0-def"');
    expect(html).toContain('data-claim="vendor-claim"');
    expect(html.match(/class="claim-badge"/g)?.length).toBe(3);
  });
});

describe("Markdown extras", () => {
  it("does not link glossary terms inside headings or existing links, and skips undeclared claim kinds", () => {
    const { html } = RenderMarkdown("## 用語 X\n\n[用語 X](https://example.org/) と 用語 X。\n\n## 発表元の主張\n\nx", { ...ctx, glossary: [{ term: "用語 X", definition: "d" }] });
    expect(html.match(/class="term"/g)?.length).toBe(1);
    expect(html).not.toContain("claim-badge");
    expect(html).not.toContain("claim-heading");
  });
});

describe("Site corrections and summaries", () => {
  it("derives backlinks for a past article from later issues without touching it", () => {
    const notices = GetCorrectionNotices(site, "fx-20261216-fict-chip");
    expect(notices).toHaveLength(1);
    expect(notices[0]?.issue.id).toBe("daily-2026-12-17");
    expect(notices[0]?.notice.correction.kind).toBe("supplement");
    expect(GetCorrectionNotices(site, "fx-20261217-fict-infer")).toEqual([]);
  });
  it("uses the v2 summary and falls back to the 概要 section for v1", () => {
    expect(GetArticleSummary(infer)).toContain("推論エンジン");
    const v1 = site.articleById.get("fx-20261216-nova-one-eval")!;
    expect(v1.summary).toBeNull();
    expect(GetArticleSummary(v1)).toBeTruthy();
  });
});

describe("Diagram layout", () => {
  const flow: FlowchartDiagram = {
    schemaVersion: 2,
    id: "f",
    type: "flowchart",
    title: "t",
    description: "d",
    altText: "a",
    nature: "conceptual",
    sourceIds: [],
    direction: "TB",
    nodes: [
      { id: "a", label: "開始", kind: "start" },
      { id: "b", label: "判断する？", kind: "decision" },
      { id: "c", label: "はいの処理" },
      { id: "d", label: "いいえの処理" },
      { id: "e", label: "終了", kind: "end" },
    ],
    edges: [
      { from: "a", to: "b" },
      { from: "b", to: "c", label: "はい" },
      { from: "b", to: "d", label: "いいえ" },
      { from: "c", to: "e" },
      { from: "d", to: "e" },
      { from: "e", to: "b", label: "再試行" },
    ],
  };
  it("ranks by longest path and tolerates cycles", () => {
    const { ranks, backEdges } = RankNodes(flow.nodes, flow.edges);
    expect(ranks).toEqual([["a"], ["b"], ["c", "d"], ["e"]]);
    expect([...backEdges]).toEqual([5]);
  });
  it("positions nodes without overlap inside the canvas and keeps every edge", () => {
    for (const direction of ["TB", "LR"] as const) {
      const layout = LayoutFlowchart(flow, direction);
      expect(layout.edges).toHaveLength(flow.edges.length);
      for (const n of layout.nodes) {
        expect(n.x).toBeGreaterThanOrEqual(0);
        expect(n.y).toBeGreaterThanOrEqual(0);
        expect(n.x + n.w).toBeLessThanOrEqual(layout.width);
        expect(n.y + n.h).toBeLessThanOrEqual(layout.height);
      }
      for (const [i, a] of layout.nodes.entries())
        for (const b of layout.nodes.slice(i + 1)) {
          const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          expect(apart, `${a.id} overlaps ${b.id} (${direction})`).toBe(true);
        }
      expect(layout.edges.filter((e) => e.label).every((e) => e.labelBox !== undefined)).toBe(true);
    }
  });
  it("wraps labels without losing text and measures CJK as wide", () => {
    const lines = WrapLabel("共有キャッシュに一致するか確認して分岐する長い説明です。", 100);
    expect(lines.join("")).toBe("共有キャッシュに一致するか確認して分岐する長い説明です。");
    expect(lines.every((l) => MeasureText(l) <= 100 + 14)).toBe(true);
    expect(MeasureText("あ")).toBeGreaterThan(MeasureText("a"));
    expect(WrapLabel("A very long English label that must wrap at spaces", 90).join(" ")).toBe("A very long English label that must wrap at spaces");
  });
  it("lays out architecture groups and a narrow stacked variant", () => {
    const arch = site.issueById.get("daily-2026-12-17")!.loaded.diagrams.find((d) => d.id === "fx-infer-architecture") as ArchitectureDiagram;
    const wide = LayoutArchitecture(arch);
    const narrow = LayoutArchitecture(arch, "TB", 1);
    expect(wide.groups).toHaveLength(3);
    expect(narrow.width).toBeLessThanOrEqual(wide.width);
    for (const layout of [wide, narrow]) {
      for (const n of layout.nodes) {
        const g = layout.groups.find((x) => x.id === n.group)!;
        expect(n.x).toBeGreaterThanOrEqual(g.x);
        expect(n.x + n.w).toBeLessThanOrEqual(g.x + g.w);
        expect(n.y + n.h).toBeLessThanOrEqual(g.y + g.h);
      }
    }
  });
  it("describes graphs as text with outgoing connections", () => {
    const text = DescribeGraph(
      flow,
      LayoutFlowchart(flow).nodes.map((n) => n.id),
    );
    expect(text).toHaveLength(1);
    expect(text[0]?.nodes.find((n) => n.label === "判断する？")?.next).toEqual([
      { label: "はいの処理", via: "はい" },
      { label: "いいえの処理", via: "いいえ" },
    ]);
  });
});

describe("Review display", () => {
  const review = site.issueById.get("daily-2026-12-17")!.loaded.review as ReviewRecord;
  it("shows Japanese texts on Japanese pages and English ones otherwise", () => {
    const ja = BuildReviewView(review, "ja");
    expect(ja.summary).toContain("架空の審査結果");
    expect(ja.roles.map((r) => r.role)).toEqual(["fact-source", "technical", "reader"]);
    expect(ja.roles[2]?.points[0]?.finding).toBe("KV キャッシュが説明前に使われていた。");
    expect(ja.checks[0]?.name).toContain("事実・出典");
    const en = BuildReviewView(review, "en");
    expect(en.summary).toBeNull();
    expect(en.roles[2]?.points[0]?.finding).toBe("KV cache was used before it was explained.");
  });
  it("limits improvement points to the given targets but keeps role summaries", () => {
    const view = BuildReviewView(review, "ja", new Set(["fx-20261217-fict-infer"]));
    expect(view.roles[1]?.points).toEqual([]);
    expect(view.roles[2]?.points).toHaveLength(1);
    expect(view.roles[1]?.summary).toBeTruthy();
  });
  it("renders version 1 reviews with the old fields and no roles", () => {
    const v1 = site.issueById.get("daily-2026-12-16")!.loaded.review as ReviewRecord;
    const view = BuildReviewView(v1, "ja");
    expect(view.roles).toEqual([]);
    expect(view.method).toBe(v1.reviewMethod);
  });
});
