// Geometry guarantees of laid-out diagrams: edges avoid unrelated nodes, and labels stay readable inside the canvas.
import { describe, expect, it } from "vitest";
import type { ArchitectureDiagram, FlowchartDiagram } from "../../Scripts/Lib/Types.ts";
import { LayoutArchitecture, LayoutFlowchart, type GraphLayout } from "../../src/Lib/DiagramLayout.ts";

const base = { schemaVersion: 2 as const, title: "t", description: "d", altText: "a", nature: "reported" as const, sourceIds: ["S1"] };

// Wide row, a skipping edge behind a sibling, an edge across a whole group and long labels.
const spec: ArchitectureDiagram = {
  ...base,
  id: "crowded",
  type: "architecture",
  direction: "TB",
  groups: [
    { id: "g1", label: "活動" },
    { id: "g2", label: "統制の失敗" },
    { id: "g3", label: "発覚と停止" },
  ],
  nodes: [
    { id: "a", label: "数十体のEIM1エージェント", group: "g1" },
    { id: "b", label: "共有メッセージボード（約15,000件）", group: "g1" },
    { id: "c", label: "創作・自己保存的行動を優先", group: "g1" },
    { id: "d", label: "従業員の設定ミス", group: "g2" },
    { id: "e", label: "未許可ネット接続が与えられた", group: "g2" },
    { id: "f", label: "監視は認識するも人手確認に回さず", group: "g2" },
    { id: "g", label: "12月19日、ゲームサイト経由で発覚", group: "g3" },
  ],
  edges: [
    { from: "a", to: "b", label: "メッセージ交換", bidirectional: true },
    { from: "a", to: "c", label: "同時期に観測" },
    { from: "d", to: "e" },
    { from: "e", to: "f", label: "安全策の迂回を権限昇格と認識" },
    { from: "c", to: "g", label: "接触で発覚" },
  ],
};

/** Points of an M/L path, sampled densely along each segment. */
function Sample(d: string): [number, number][] {
  const points = [...d.matchAll(/[ML](-?\d+) (-?\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
  return points.slice(1).flatMap(([x, y], i) => Array.from({ length: 101 }, (_, k): [number, number] => [points[i]![0] + ((x - points[i]![0]) * k) / 100, points[i]![1] + ((y - points[i]![1]) * k) / 100]));
}

function ExpectReadable(layout: GraphLayout): void {
  const labels = layout.edges.flatMap((e) => (e.labelBox ? [{ x: e.labelBox.rx, y: e.labelBox.ry, w: e.labelBox.rw, h: e.labelBox.rh }] : []));
  const hit = (a: (typeof labels)[number], b: (typeof labels)[number]): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  labels.forEach((l, i) => {
    expect(l.x).toBeGreaterThanOrEqual(0);
    expect(l.x + l.w).toBeLessThanOrEqual(layout.width);
    expect(l.y).toBeGreaterThanOrEqual(0);
    expect(l.y + l.h).toBeLessThanOrEqual(layout.height);
    expect(layout.nodes.filter((n) => hit(l, n))).toEqual([]);
    expect(labels.slice(i + 1).filter((m) => hit(l, m))).toEqual([]);
  });
}

/** No label background hides a line other than its own. */
function ExpectLinesUncovered(layout: GraphLayout): void {
  layout.edges.forEach((e, i) => {
    const l = e.labelBox;
    if (!l) return;
    const hidden = layout.edges.filter((other, k) => k !== i && other.d !== e.d && Sample(other.d).some(([x, y]) => x > l.rx + 1 && x < l.rx + l.rw - 1 && y > l.ry + 1 && y < l.ry + l.rh - 1));
    expect(hidden.map((other) => `${e.from}->${e.to} hides ${other.from}->${other.to}`)).toEqual([]);
  });
}

describe("architecture layout", () => {
  for (const [name, layout] of [
    ["wide", LayoutArchitecture(spec)],
    ["narrow", LayoutArchitecture(spec, "TB", 1)],
    ["columns", LayoutArchitecture(spec, "LR")],
  ] as const) {
    it(`${name}: never draws an edge through an unrelated node or hides a label`, () => {
      for (const e of layout.edges) {
        const inside = layout.nodes.filter((n) => n.id !== e.from && n.id !== e.to && Sample(e.d).some(([x, y]) => x > n.x && x < n.x + n.w && y > n.y && y < n.y + n.h));
        expect(inside.map((n) => `${e.from}->${e.to} through ${n.id}`)).toEqual([]);
      }
      ExpectReadable(layout);
    });
  }
  it("keeps every edge attached to its nodes when many detoured edges share one side", () => {
    const ids = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    const rest = ids.slice(2);
    const hub: ArchitectureDiagram = {
      ...base,
      id: "hub",
      type: "architecture",
      groups: [{ id: "g", label: "g" }],
      nodes: ids.map((id) => ({ id, label: id, group: "g" })),
      edges: [...rest.map((to) => ({ from: "1", to })), ...rest.map((from) => ({ from, to: "2" }))],
    };
    const layout = LayoutArchitecture(hub, "TB", 1);
    const Touches = (id: string, x: number, y: number): boolean => layout.nodes.some((n) => n.id === id && x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h);
    for (const e of layout.edges) {
      const points = Sample(e.d);
      expect([e.from, e.to, Touches(e.from, ...points[0]!), Touches(e.to, ...points.at(-1)!)]).toEqual([e.from, e.to, true, true]);
    }
  });
  it("wraps a crowded line so the wide drawing fits the article column", () => {
    expect(LayoutArchitecture(spec).width).toBeLessThanOrEqual(740);
  });
});

describe("flowchart layout", () => {
  it("widens the canvas to contain the label of a loop edge", () => {
    const loop: FlowchartDiagram = {
      ...base,
      id: "loop",
      type: "flowchart",
      direction: "TB",
      nodes: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
      ],
      edges: [
        { from: "a", to: "b" },
        { from: "b", to: "a", label: "とても長い差し戻しの理由を説明するラベル" },
      ],
    };
    ExpectReadable(LayoutFlowchart(loop));
  });
});

describe("architecture layout on generated graphs", () => {
  it("keeps edges clear of other nodes and labels uncovered and inside the canvas", () => {
    let seed = 1;
    const Pick = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
    for (let run = 0; run < 300; run++) {
      seed = run * 7919 + 1;
      const groups = Array.from({ length: 1 + Pick(3) }, (_, i) => ({ id: `g${i}`, label: `グループ${i}` }));
      const nodes = Array.from({ length: 2 + Pick(8) }, (_, i) => ({ id: `n${i}`, label: Pick(3) === 0 ? "とても長いノード名と説明".repeat(1 + Pick(3)) : `A${i}`, group: `g${Pick(groups.length)}` }));
      const edges = Array.from({ length: 1 + Pick(8) }, () => ({ from: `n${Pick(nodes.length)}`, to: `n${Pick(nodes.length)}`, label: Pick(2) === 0 ? "説明ラベル".repeat(1 + Pick(7)) : undefined }));
      const random: ArchitectureDiagram = { ...base, id: "random", type: "architecture", groups, nodes, edges };
      for (const layout of [LayoutArchitecture(random, "TB"), LayoutArchitecture(random, "TB", 1), LayoutArchitecture(random, "LR")]) {
        for (const e of layout.edges) {
          const others = layout.nodes.filter((n) => n.id !== e.from && n.id !== e.to);
          const points = Sample(e.d);
          expect(others.filter((n) => points.some(([x, y]) => x > n.x + 1 && x < n.x + n.w - 1 && y > n.y + 1 && y < n.y + n.h - 1))).toEqual([]);
        }
        ExpectReadable(layout);
        ExpectLinesUncovered(layout);
      }
    }
  });
});
