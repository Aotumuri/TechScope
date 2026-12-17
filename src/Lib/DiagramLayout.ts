// Static layout of declarative flowchart and architecture diagrams: layered ranking, text wrapping and edge geometry, so pages can draw plain SVG without client code or layout libraries.
import type { ArchitectureDiagram, DiagramEdge, DiagramNode, FlowchartDiagram } from "../../Scripts/Lib/Types.ts";

/** Font size of node labels in SVG user units (1 unit is 1 CSS pixel at natural size). */
export const DIAGRAM_FONT = 14;
const LINE_HEIGHT = 19;
const PAD_X = 14;
const PAD_Y = 10;
const MAX_TEXT_WIDTH = 168;
const MIN_NODE_WIDTH = 92;
const GAP_RANK = 58;
const GAP_RANK_LABELED = 84;
const GAP_SIBLING = 30;
const MARGIN = 14;
const LOOP_OFFSET = 46;

/** A positioned node. */
export interface LaidNode {
  id: string;
  /** Label wrapped into lines. */
  lines: string[];
  label: string;
  kind: NonNullable<DiagramNode["kind"]>;
  note?: string;
  group?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A positioned edge: SVG path plus the label anchor. */
export interface LaidEdge {
  from: string;
  to: string;
  label?: string;
  /** True for a two-way exchange: the drawing carries arrowheads at both ends. */
  bidirectional?: boolean;
  /** SVG path data. */
  d: string;
  /** Label anchor (middle of the edge). */
  lx: number;
  ly: number;
  /** Label placement with its background box; absent when the edge has no label. */
  labelBox?: LabelBox;
}

/** Geometry of an edge label: text anchor and the rectangle that keeps the line from striking through the text. */
export interface LabelBox {
  /** Text x and baseline y. */
  tx: number;
  ty: number;
  anchor: "start" | "middle";
  rx: number;
  ry: number;
  rw: number;
  rh: number;
}

/** A positioned group box (architecture only). */
export interface LaidGroup {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Geometry of a whole diagram. */
export interface GraphLayout {
  width: number;
  height: number;
  /** Nodes in reading order (rank by rank for flowcharts, group by group for architecture). */
  nodes: LaidNode[];
  edges: LaidEdge[];
  groups: LaidGroup[];
}

/** Layout orientation. */
export type LayoutDirection = "TB" | "LR";

/**
 * Estimates the rendered width of a character in SVG units (CJK and fullwidth forms are one em wide).
 *
 * @param char - A single character.
 * @returns Width in SVG units.
 */
export function MeasureChar(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  const wide = (code >= 0x1100 && code <= 0x115f) || (code >= 0x2e80 && code <= 0xa4cf) || (code >= 0xac00 && code <= 0xd7a3) || (code >= 0xf900 && code <= 0xfaff) || (code >= 0xfe30 && code <= 0xfe6f) || (code >= 0xff00 && code <= 0xff60) || (code >= 0xffe0 && code <= 0xffe6);
  return wide ? DIAGRAM_FONT : DIAGRAM_FONT * 0.58;
}

/**
 * Measures a string in SVG units.
 *
 * @param text - Text to measure.
 * @returns Estimated width.
 */
export function MeasureText(text: string): number {
  let width = 0;
  for (const ch of text) width += MeasureChar(ch);
  return width;
}

/**
 * Wraps a label greedily into lines no wider than the limit, preferring to break after spaces.
 *
 * @param text - Label text.
 * @param maxWidth - Maximum line width in SVG units.
 * @returns At least one line; the text is never truncated.
 */
export function WrapLabel(text: string, maxWidth: number = MAX_TEXT_WIDTH): string[] {
  const lines: string[] = [];
  let line = "";
  let width = 0;
  let lastSpace = -1;
  for (const ch of text) {
    const w = MeasureChar(ch);
    // Closing punctuation never starts a line.
    if (width + w > maxWidth && line !== "" && !"、。，．）」』】？！?!)".includes(ch)) {
      if (lastSpace > 0) {
        lines.push(line.slice(0, lastSpace).trimEnd());
        line = line.slice(lastSpace).trimStart();
      } else {
        lines.push(line);
        line = "";
      }
      width = MeasureText(line);
      lastSpace = -1;
    }
    if (ch === " ") lastSpace = line.length;
    line += ch;
    width += w;
  }
  if (line !== "") lines.push(line);
  return lines.length > 0 ? lines : [text];
}

interface Sized {
  node: DiagramNode;
  lines: string[];
  w: number;
  h: number;
}

function SizeNode(node: DiagramNode): Sized {
  const lines = WrapLabel(node.label);
  const textWidth = Math.max(...lines.map(MeasureText));
  const extra = node.kind === "decision" || node.kind === "data" ? 22 : 0;
  return { node, lines, w: Math.max(MIN_NODE_WIDTH, Math.ceil(textWidth + 2 * PAD_X + extra)), h: Math.ceil(lines.length * LINE_HEIGHT + 2 * PAD_Y) };
}

function ToLaid(sized: Sized, x: number, y: number): LaidNode {
  const { node } = sized;
  return { id: node.id, label: node.label, lines: sized.lines, kind: node.kind ?? "process", note: node.note, group: node.group, x, y, w: sized.w, h: sized.h };
}

/**
 * Ranks nodes by longest path after ignoring back edges (cycles), then orders each rank to reduce crossings.
 *
 * @param nodes - Nodes in declaration order.
 * @param edges - Edges between them.
 * @returns Ranks as arrays of node ids and the set of back edges (indexes into edges).
 */
export function RankNodes(nodes: readonly DiagramNode[], edges: readonly DiagramEdge[]): { ranks: string[][]; backEdges: Set<number> } {
  const ids = new Set(nodes.map((n) => n.id));
  const out = new Map<string, number[]>(nodes.map((n) => [n.id, []]));
  edges.forEach((e, i) => {
    if (ids.has(e.from) && ids.has(e.to)) out.get(e.from)?.push(i);
  });
  // Depth-first search marks edges that close a cycle.
  const state = new Map<string, 0 | 1 | 2>();
  const backEdges = new Set<number>();
  const visit = (id: string): void => {
    state.set(id, 1);
    for (const i of out.get(id) ?? []) {
      const to = (edges[i] as DiagramEdge).to;
      if (state.get(to) === 1 || to === id) backEdges.add(i);
      else if (!state.has(to)) visit(to);
    }
    state.set(id, 2);
  };
  const hasIncoming = new Set(edges.filter((e) => e.from !== e.to).map((e) => e.to));
  for (const n of nodes) if (!hasIncoming.has(n.id) && !state.has(n.id)) visit(n.id);
  for (const n of nodes) if (!state.has(n.id)) visit(n.id);

  const rank = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  // Relax forward edges until stable (the graph without back edges is acyclic).
  for (let pass = 0; pass < nodes.length + 1; pass++) {
    let changed = false;
    edges.forEach((e, i) => {
      if (backEdges.has(i) || !ids.has(e.from) || !ids.has(e.to)) return;
      const next = (rank.get(e.from) ?? 0) + 1;
      if (next > (rank.get(e.to) ?? 0)) {
        rank.set(e.to, next);
        changed = true;
      }
    });
    if (!changed) break;
  }
  const count = Math.max(0, ...rank.values()) + 1;
  const ranks: string[][] = Array.from({ length: count }, () => []);
  for (const n of nodes) ranks[rank.get(n.id) ?? 0]?.push(n.id);
  // Barycenter ordering: a few sweeps downwards using predecessor positions.
  const position = new Map<string, number>();
  ranks.forEach((r) => r.forEach((id, i) => position.set(id, i)));
  for (let sweep = 0; sweep < 3; sweep++) {
    for (let r = 1; r < ranks.length; r++) {
      const row = ranks[r] as string[];
      const score = (id: string): number => {
        const preds = edges.filter((e, i) => !backEdges.has(i) && e.to === id && position.has(e.from)).map((e) => position.get(e.from) as number);
        return preds.length === 0 ? (position.get(id) as number) : preds.reduce((a, b) => a + b, 0) / preds.length;
      };
      row.sort((a, b) => score(a) - score(b) || (position.get(a) as number) - (position.get(b) as number));
      row.forEach((id, i) => position.set(id, i));
    }
  }
  return { ranks, backEdges };
}

/**
 * Places an edge label next to the edge: beside vertical edges, above horizontal ones, centered on diagonal ones.
 *
 * @param label - Label text.
 * @param x - Edge midpoint x.
 * @param y - Edge midpoint y.
 * @param mode - Placement relative to the midpoint.
 * @returns The label geometry.
 */
export function PlaceLabel(label: string, x: number, y: number, mode: "right" | "above" | "center"): LabelBox {
  const rw = Math.ceil(MeasureText(label) * 0.93 + 10);
  const rh = 18;
  if (mode === "right") return { tx: Math.round(x + 9), ty: Math.round(y + 4), anchor: "start", rx: Math.round(x + 4), ry: Math.round(y - rh / 2), rw, rh };
  const cy = mode === "above" ? y - 13 : y;
  return { tx: Math.round(x), ty: Math.round(cy + 4), anchor: "middle", rx: Math.round(x - rw / 2), ry: Math.round(cy - rh / 2), rw, rh };
}

function Midpoint(p0: number, p1: number, p2: number, p3: number): number {
  return (p0 + 3 * p1 + 3 * p2 + p3) / 8;
}

/**
 * Lays out a flowchart as ranked rows (TB) or columns (LR).
 *
 * @param spec - The flowchart.
 * @param direction - Orientation to use (the narrow-screen variant of an LR chart passes TB).
 * @returns The geometry.
 */
export function LayoutFlowchart(spec: FlowchartDiagram, direction: LayoutDirection = spec.direction): GraphLayout {
  const { ranks, backEdges } = RankNodes(spec.nodes, spec.edges);
  const sized = new Map(spec.nodes.map((n) => [n.id, SizeNode(n)]));
  const tb = direction === "TB";
  // Axis-neutral sizes: along = along the rank axis, across = across it.
  const along = (s: Sized): number => (tb ? s.h : s.w);
  const across = (s: Sized): number => (tb ? s.w : s.h);
  const rowAcross = ranks.map((row) => row.reduce((sum, id, i) => sum + across(sized.get(id) as Sized) + (i > 0 ? GAP_SIBLING : 0), 0));
  const maxAcross = Math.max(...rowAcross);
  const placed = new Map<string, LaidNode>();
  let cursor = MARGIN;
  // Horizontal gaps need room for edge labels.
  const gapRank = !tb && spec.edges.some((e) => e.label) ? GAP_RANK_LABELED : GAP_RANK;
  ranks.forEach((row, r) => {
    const rankAlong = Math.max(...row.map((id) => along(sized.get(id) as Sized)));
    let at = MARGIN + (maxAcross - (rowAcross[r] as number)) / 2;
    for (const id of row) {
      const s = sized.get(id) as Sized;
      const offset = (rankAlong - along(s)) / 2;
      placed.set(id, tb ? ToLaid(s, at, cursor + offset) : ToLaid(s, cursor + offset, at));
      at += across(s) + GAP_SIBLING;
    }
    cursor += rankAlong + gapRank;
  });
  const loops = backEdges.size > 0 ? LOOP_OFFSET : 0;
  const edges: LaidEdge[] = [];
  spec.edges.forEach((e, i) => {
    const a = placed.get(e.from);
    const b = placed.get(e.to);
    if (!a || !b) return;
    edges.push(FlowEdge(e, a, b, tb, backEdges.has(i)));
  });
  const nodes = ranks.flatMap((row) => row.map((id) => placed.get(id) as LaidNode));
  const extent = (f: (n: LaidNode) => number): number => Math.max(...nodes.map(f));
  const width = Math.ceil(extent((n) => n.x + n.w) + MARGIN + (tb ? loops : 0));
  const height = Math.ceil(extent((n) => n.y + n.h) + MARGIN + (tb ? 0 : loops));
  return { width, height, nodes, edges, groups: [] };
}

function FlowEdge(e: DiagramEdge, a: LaidNode, b: LaidNode, tb: boolean, isBack: boolean): LaidEdge {
  let d: string;
  let lx: number;
  let ly: number;
  if (isBack || a.id === b.id) {
    // Loop around the side of the chart: leave and enter on the far side of the rank axis.
    if (tb) {
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 2;
      const x2 = b.x + b.w;
      const y2 = b.y + b.h / 2;
      const bulge = Math.max(x1, x2) + LOOP_OFFSET;
      d = `M${x1} ${y1} C${bulge} ${y1} ${bulge} ${y2} ${x2} ${y2}`;
      lx = Midpoint(x1, bulge, bulge, x2);
      ly = Midpoint(y1, y1, y2, y2);
    } else {
      const x1 = a.x + a.w / 2;
      const y1 = a.y + a.h;
      const x2 = b.x + b.w / 2;
      const y2 = b.y + b.h;
      const bulge = Math.max(y1, y2) + LOOP_OFFSET;
      d = `M${x1} ${y1} C${x1} ${bulge} ${x2} ${bulge} ${x2} ${y2}`;
      lx = Midpoint(x1, x1, x2, x2);
      ly = Midpoint(y1, bulge, bulge, y2);
    }
  } else if (tb) {
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h;
    const x2 = b.x + b.w / 2;
    const y2 = b.y;
    const k = (y2 - y1) / 2;
    d = `M${x1} ${y1} C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`;
    lx = Midpoint(x1, x1, x2, x2);
    ly = Midpoint(y1, y1 + k, y2 - k, y2);
  } else {
    const x1 = a.x + a.w;
    const y1 = a.y + a.h / 2;
    const x2 = b.x;
    const y2 = b.y + b.h / 2;
    const k = (x2 - x1) / 2;
    d = `M${x1} ${y1} C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`;
    lx = Midpoint(x1, x1 + k, x2 - k, x2);
    ly = Midpoint(y1, y1, y2, y2);
  }
  const mode = tb || isBack || a.id === b.id ? "right" : "above";
  return { from: e.from, to: e.to, label: e.label, bidirectional: e.bidirectional === true, d, lx: Math.round(lx), ly: Math.round(ly), labelBox: e.label ? PlaceLabel(e.label, lx, ly, isBack && !tb ? "center" : mode) : undefined };
}

/** Where the segment from a rectangle's center towards a point leaves the rectangle. */
function ClipToRect(n: LaidNode, tx: number, ty: number): { x: number; y: number } {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const scale = Math.min(dx === 0 ? Infinity : n.w / 2 / Math.abs(dx), dy === 0 ? Infinity : n.h / 2 / Math.abs(dy));
  return { x: cx + dx * scale, y: cy + dy * scale };
}

const GROUP_PAD = 14;
const GROUP_HEADER = 26;
const GROUP_GAP = 62;

/**
 * Lays out an architecture diagram: groups as bands (TB) or columns (LR) containing their nodes.
 *
 * @param spec - The architecture diagram.
 * @param direction - Orientation of the group arrangement.
 * @param maxPerLine - Maximum nodes side by side inside a group band (TB only); 1 gives the narrow-screen stack.
 * @returns The geometry.
 */
export function LayoutArchitecture(spec: ArchitectureDiagram, direction: LayoutDirection = spec.direction ?? "TB", maxPerLine = 3): GraphLayout {
  const sizedAll = new Map(spec.nodes.map((n) => [n.id, SizeNode(n)]));
  const siblingGap = spec.edges.some((e) => e.label) ? 74 : GAP_SIBLING;
  const groupIds = [...spec.groups.map((g) => g.id)];
  const members = new Map<string, Sized[]>(groupIds.map((id) => [id, []]));
  for (const n of spec.nodes) {
    const key = n.group !== undefined && members.has(n.group) ? n.group : "";
    if (!members.has(key)) {
      members.set(key, []);
      groupIds.push(key);
    }
    members.get(key)?.push(sizedAll.get(n.id) as Sized);
  }
  const labelOf = new Map(spec.groups.map((g) => [g.id, g.label]));
  const placedNodes = new Map<string, LaidNode>();
  const groups: LaidGroup[] = [];
  const tb = direction === "TB";
  const boxes = groupIds.filter((id) => (members.get(id) ?? []).length > 0 || labelOf.has(id));

  // Size each group box from its contents first, then place the boxes.
  const inner = boxes.map((id) => {
    const list = members.get(id) as Sized[];
    const perLine = tb ? Math.max(1, maxPerLine) : 1;
    const lines: Sized[][] = [];
    for (let i = 0; i < list.length; i += perLine) lines.push(list.slice(i, i + perLine));
    const lineWidths = lines.map((l) => l.reduce((sum, s, i) => sum + s.w + (i > 0 ? siblingGap : 0), 0));
    const lineHeights = lines.map((l) => Math.max(...l.map((s) => s.h)));
    const w = Math.max(...lineWidths, 0) + 2 * GROUP_PAD;
    const h = GROUP_HEADER + lineHeights.reduce((sum, v, i) => sum + v + (i > 0 ? 18 : 0), 0) + GROUP_PAD;
    return { id, lines, lineWidths, lineHeights, w: Math.max(w, MIN_NODE_WIDTH + 2 * GROUP_PAD), h };
  });
  const boxW = Math.max(...inner.map((b) => b.w));
  const boxH = Math.max(...inner.map((b) => b.h));
  let cursor = MARGIN;
  for (const b of inner) {
    const gx = tb ? MARGIN : cursor;
    const gy = tb ? cursor : MARGIN;
    const gw = tb ? boxW : b.w;
    const gh = tb ? b.h : boxH;
    groups.push({ id: b.id, label: labelOf.get(b.id) ?? "", x: gx, y: gy, w: gw, h: gh });
    let y = gy + GROUP_HEADER + (tb ? 0 : (gh - b.h) / 2);
    b.lines.forEach((line, li) => {
      let x = gx + (gw - (b.lineWidths[li] as number)) / 2;
      for (const s of line) {
        placedNodes.set(s.node.id, ToLaid(s, Math.round(x), Math.round(y + ((b.lineHeights[li] as number) - s.h) / 2)));
        x += s.w + siblingGap;
      }
      y += (b.lineHeights[li] as number) + 18;
    });
    cursor += (tb ? b.h : b.w) + GROUP_GAP;
  }
  const edges: LaidEdge[] = [];
  for (const e of spec.edges) {
    const a = placedNodes.get(e.from);
    const b = placedNodes.get(e.to);
    if (!a || !b || a.id === b.id) continue;
    const p1 = ClipToRect(a, b.x + b.w / 2, b.y + b.h / 2);
    const p2 = ClipToRect(b, a.x + a.w / 2, a.y + a.h / 2);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    edges.push({ from: e.from, to: e.to, label: e.label, bidirectional: e.bidirectional === true, d: `M${Math.round(p1.x)} ${Math.round(p1.y)} L${Math.round(p2.x)} ${Math.round(p2.y)}`, lx: Math.round(mx), ly: Math.round(my), labelBox: e.label ? PlaceLabel(e.label, mx, my, Math.abs(p1.x - p2.x) < 2 ? "right" : "center") : undefined });
  }
  const nodes = boxes.flatMap((id) => (members.get(id) ?? []).map((s) => placedNodes.get(s.node.id) as LaidNode));
  const width = Math.ceil(Math.max(...groups.map((g) => g.x + g.w)) + MARGIN);
  const height = Math.ceil(Math.max(...groups.map((g) => g.y + g.h)) + MARGIN);
  return { width, height, nodes, edges, groups };
}
