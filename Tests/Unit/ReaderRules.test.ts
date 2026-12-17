// Unit tests for the rules revision 2 display model: tooltip placement, inline claim label badges, two-way edges in the text alternative and the extra review fields.
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LoadContentOrThrow } from "../../Scripts/Lib/ContentLoader.ts";
import type { ArchitectureDiagram, ReviewRecord } from "../../Scripts/Lib/Types.ts";
import { LayoutArchitecture } from "../../src/Lib/DiagramLayout.ts";
import { DescribeGraph } from "../../src/Lib/DiagramText.ts";
import { RenderMarkdown, type RenderContext } from "../../src/Lib/Markdown.ts";
import { BuildReviewView } from "../../src/Lib/ReviewDisplay.ts";
import { PlaceTooltip } from "../../src/Lib/TooltipPlacement.ts";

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

describe("PlaceTooltip", () => {
  const viewport = { width: 375, height: 667 };
  it("sits above the term and centered when there is room", () => {
    const p = PlaceTooltip({ left: 150, top: 300, width: 60, height: 20 }, { width: 200, height: 80 }, viewport);
    expect(p.side).toBe("top");
    expect(p.top).toBe(300 - 8 - 80);
    expect(p.left).toBe(180 - 100);
  });
  it("is clamped inside the viewport horizontally and keeps the arrow on the term", () => {
    const left = PlaceTooltip({ left: 2, top: 300, width: 40, height: 20 }, { width: 300, height: 80 }, { width: 320, height: 640 });
    expect(left.left).toBe(8);
    expect(left.arrowX).toBeGreaterThanOrEqual(14);
    const right = PlaceTooltip({ left: 290, top: 300, width: 28, height: 20 }, { width: 300, height: 80 }, { width: 320, height: 640 });
    expect(right.left + 300).toBeLessThanOrEqual(312);
    expect(right.arrowX).toBeLessThanOrEqual(286);
  });
  it("flips below when there is no room above and fits below", () => {
    const p = PlaceTooltip({ left: 100, top: 20, width: 50, height: 20 }, { width: 200, height: 80 }, viewport);
    expect(p.side).toBe("bottom");
    expect(p.top).toBe(20 + 20 + 8);
  });
  it("stays above when neither side fits", () => {
    expect(PlaceTooltip({ left: 100, top: 20, width: 50, height: 20 }, { width: 200, height: 700 }, viewport).side).toBe("top");
  });
});

describe("inline claim labels", () => {
  it("turns a label at the start of a paragraph or list item into a badge and keeps the text", () => {
    const html = RenderMarkdown("【発表元の主張】速い。\n\n- 【独立評価】測った。\n\n文中の【TechScopeの考察】は変えない。", ctx).html;
    expect(html).toContain('<span class="claim-label" data-claim="vendor-claim">発表元の主張</span>速い。');
    expect(html).toContain('<span class="claim-label" data-claim="independent-verification">独立評価</span>測った。');
    expect(html).toContain("文中の【TechScopeの考察】は変えない。");
    expect(html.match(/claim-label/g)).toHaveLength(2);
  });
  it("leaves labels inside code alone", () => {
    expect(RenderMarkdown("`【独立評価】`", ctx).html).not.toContain("claim-label");
  });
});

describe("two-way edges", () => {
  const spec: ArchitectureDiagram = {
    schemaVersion: 2,
    id: "d",
    type: "architecture",
    title: "t",
    description: "d",
    altText: "a",
    nature: "conceptual",
    sourceIds: [],
    groups: [{ id: "g", label: "G" }],
    nodes: [
      { id: "a", label: "A", group: "g" },
      { id: "b", label: "B", group: "g" },
      { id: "c", label: "C", group: "g" },
    ],
    edges: [
      { from: "a", to: "b", bidirectional: true, label: "共有" },
      { from: "b", to: "c" },
    ],
  };
  it("marks the laid edge as two-way", () => {
    expect(LayoutArchitecture(spec).edges.map((e) => e.bidirectional)).toEqual([true, false]);
  });
  it("lists the exchange under both nodes and keeps one-way edges as next", () => {
    const nodes = DescribeGraph(spec, []).flatMap((g) => g.nodes);
    const [a, b, c] = nodes;
    expect(a?.exchange).toEqual([{ label: "B", via: "共有" }]);
    expect(b?.exchange).toEqual([{ label: "A", via: "共有" }]);
    expect(a?.next).toEqual([]);
    expect(b?.next).toEqual([{ label: "C", via: undefined }]);
    expect(c?.exchange).toEqual([]);
  });
});

describe("review view of rules revision 2 fields", () => {
  const fixture = LoadContentOrThrow(path.resolve("Tests/Fixtures")).find((i) => i.issueId === "daily-2026-12-17")?.review as ReviewRecord;
  it("shows minor counts, reasons, comprehension checks and the private note; limits checks to the shown targets", () => {
    const all = BuildReviewView(fixture, "ja");
    const reader = all.roles.find((r) => r.role === "reader")!;
    expect(reader.minor).toEqual({ total: 4, listed: 2, omitted: 2 });
    expect(reader.points.find((p) => p.target === "fx-20261217-fict-board-chip")?.reasonNotAddressed).toMatch(/Out of scope/);
    expect(reader.points.find((p) => p.addressed)?.reasonNotAddressed).toBeNull();
    expect(reader.comprehensionChecks).toHaveLength(1);
    expect(all.privateRecordNote).toContain("非公開の運営記録");
    const other = BuildReviewView(fixture, "ja", new Set(["fx-20261217-fict-board-chip"]));
    expect(other.roles.find((r) => r.role === "reader")!.comprehensionChecks).toEqual([]);
  });
  it("is empty for a record without the new fields", () => {
    const old = { ...fixture, privateRecordNote: undefined, reviewRoles: fixture.reviewRoles?.map((r) => ({ ...r, minorCount: undefined, minorOmittedCount: undefined, comprehensionChecks: undefined })) } as ReviewRecord;
    const view = BuildReviewView(old, "ja");
    expect(view.roles.every((r) => r.minor === null && r.comprehensionChecks.length === 0)).toBe(true);
    expect(view.privateRecordNote).toBeNull();
  });
});
