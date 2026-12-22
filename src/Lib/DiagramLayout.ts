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
/** Widest architecture drawing that still fits the article column without scrolling. */
const MAX_WIDTH = 720;
const LABEL_WRAP = 118;
const LABEL_LINE = 16;
const ROW_GAP = 18;
const CHANNEL_STEP = 14;
/** Closest an attachment point gets to the side of its node. */
const PORT_INSET = 18;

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
  /** Label text wrapped into lines, LABEL_LINE apart. */
  lines: string[];
  /** Text x and baseline y of the first line. */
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
  const lines = [label];
  const rw = Math.ceil(MeasureText(label) * 0.93 + 10);
  const rh = 18;
  if (mode === "right") return { lines, tx: Math.round(x + 9), ty: Math.round(y + 4), anchor: "start", rx: Math.round(x + 4), ry: Math.round(y - rh / 2), rw, rh };
  const cy = mode === "above" ? y - 13 : y;
  return { lines, tx: Math.round(x), ty: Math.round(cy + 4), anchor: "middle", rx: Math.round(x - rw / 2), ry: Math.round(cy - rh / 2), rw, rh };
}

/** Line count and box size of a wrapped label. */
function SizeLabel(label: string): { lines: string[]; rw: number; rh: number } {
  const lines = WrapLabel(label, LABEL_WRAP);
  return { lines, rw: Math.ceil(Math.max(...lines.map(MeasureText)) * 0.93 + 10), rh: lines.length * LABEL_LINE + 2 };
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
  const labelRight = Math.max(0, ...edges.map((e) => (e.labelBox ? e.labelBox.rx + e.labelBox.rw : 0)));
  const width = Math.ceil(Math.max(extent((n) => n.x + n.w) + MARGIN + (tb ? loops : 0), labelRight + 4));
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

type Point = [number, number];
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the segment from a rectangle's center towards a point leaves the rectangle. */
function ClipToRect(n: LaidNode, tx: number, ty: number): Point {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const scale = Math.min(dx === 0 ? Infinity : n.w / 2 / Math.abs(dx), dy === 0 ? Infinity : n.h / 2 / Math.abs(dy));
  return [cx + dx * scale, cy + dy * scale];
}

/** True when the segment passes through the rectangle (Liang-Barsky clipping). */
function CrossesRect([x1, y1]: Point, [x2, y2]: Point, r: Rect): boolean {
  let lo = 0;
  let hi = 1;
  const sides: Point[] = [
    [x1 - x2, x1 - r.x],
    [x2 - x1, r.x + r.w - x1],
    [y1 - y2, y1 - r.y],
    [y2 - y1, r.y + r.h - y1],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) lo = Math.max(lo, q / p);
    else hi = Math.min(hi, q / p);
  }
  return lo < hi;
}

const Overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

interface Row {
  top: number;
  bottom: number;
  above: number;
  /** Sides of the group box holding the node: everything in its column lies between them. */
  left: number;
  right: number;
}

/** Frame information the router needs about the placed nodes. */
interface Frame {
  tb: boolean;
  /** True when every row holds one node, so edges may leave a node sideways. */
  single: boolean;
  /** Extent of the row holding each node, and the clear y above it where an edge can turn. */
  rows: Map<string, Row>;
  left: number;
  right: number;
  bottom: number;
}

/** Channels and ports already taken, so parallel routes stay apart. */
interface Channels {
  left: number;
  right: number;
  bottom: number;
  ports: Map<string, number>;
}

/**
 * Routes an edge: a straight segment when nothing is in the way, otherwise right-angled through the gaps and an outer channel.
 *
 * @param a - Source node.
 * @param b - Target node.
 * @param others - Every other node.
 * @param frame - Rows and outer bounds.
 * @param used - Channels and ports already taken.
 * @returns The polyline from source to target.
 */
function RouteEdge(a: LaidNode, b: LaidNode, others: LaidNode[], frame: Frame, used: Channels): Point[] {
  const p1 = ClipToRect(a, b.x + b.w / 2, b.y + b.h / 2);
  const p2 = ClipToRect(b, a.x + a.w / 2, a.y + a.h / 2);
  if (!others.some((n) => CrossesRect(p1, p2, { x: n.x - 4, y: n.y - 4, w: n.w + 8, h: n.h + 8 }))) return [p1, p2];
  const acx = a.x + a.w / 2;
  const bcx = b.x + b.w / 2;
  const from = frame.rows.get(a.id) as Row;
  const to = frame.rows.get(b.id) as Row;
  if (!frame.tb) {
    const acy = a.y + a.h / 2;
    const bcy = b.y + b.h / 2;
    if (from.left === to.left) {
      // Channels cycle so they stay inside the gap before the next column.
      const x = from.right + CHANNEL_STEP * ((used.right++ % 4) + 1);
      return [
        [a.x + a.w, acy],
        [x, acy],
        [x, bcy],
        [b.x + b.w, bcy],
      ];
    }
    // Skipping a column: pass underneath everything.
    const right = bcx > acx;
    const y = frame.bottom + CHANNEL_STEP * ++used.bottom;
    const xa = right ? from.right + 20 : from.left - 20;
    const xb = right ? to.left - 20 : to.right + 20;
    return [
      [right ? a.x + a.w : a.x, acy],
      [xa, acy],
      [xa, y],
      [xb, y],
      [xb, bcy],
      [right ? b.x : b.x + b.w, bcy],
    ];
  }
  const down = to.top > from.top;
  const sameRow = to.top === from.top;
  // Exit into the gap next to the source row, enter from the gap next to the target row.
  const ya = down || sameRow ? from.bottom + ROW_GAP / 2 : from.above;
  const yb = sameRow ? ya : down ? to.above : to.bottom + ROW_GAP / 2;
  /** Next attachment point of a node: near its right edge in a single column, else from the middle. Points are reused once the node is full. */
  const port = (n: LaidNode, side: string): number => {
    const key = `${n.id} ${side}`;
    const taken = used.ports.get(key) ?? 0;
    used.ports.set(key, taken + 1);
    const room = frame.single ? n.w - 2 * PORT_INSET : n.w / 2 - PORT_INSET;
    const offset = (taken % (Math.floor(room / CHANNEL_STEP) + 1)) * CHANNEL_STEP;
    return frame.single ? n.x + n.w - PORT_INSET - offset : n.x + n.w / 2 + offset;
  };
  const start: Point = [port(a, down || sameRow ? "bottom" : "top"), down || sameRow ? a.y + a.h : a.y];
  const end: Point = [port(b, down ? "top" : "bottom"), down ? b.y : b.y + b.h];
  const between = others.some((n) => {
    const row = frame.rows.get(n.id) as Row;
    return row.top < Math.max(ya, yb) && row.bottom > Math.min(ya, yb);
  });
  if (!between) return [start, [start[0], ya], [end[0], ya], end];
  const side = frame.single || (acx + bcx) / 2 > (frame.left + frame.right) / 2 ? "right" : "left";
  const x = side === "right" ? frame.right + CHANNEL_STEP * used.right++ + 10 : frame.left - CHANNEL_STEP * used.left++ - 10;
  return [start, [start[0], ya], [x, ya], [x, yb], [end[0], yb], end];
}

/** The closest box to the wanted one, inside the canvas width, that collides with nothing; below the drawing there is always room. */
function NearestFree(wanted: Rect, width: number, collides: (box: Rect) => boolean): Rect {
  const step = 6;
  for (let radius = step; ; radius += step) {
    for (let dy = -radius; dy <= radius; dy += step) {
      const reach = radius - Math.abs(dy);
      for (const dx of [-reach, reach]) {
        const box = { ...wanted, x: Math.round(Math.min(Math.max(wanted.x + dx, 4), width - wanted.w - 4)), y: Math.round(wanted.y + dy) };
        if (!collides(box)) return box;
      }
    }
  }
}

/**
 * Picks the spot along a route where the label collides least with nodes, titles, other labels and other lines.
 * A preferred top-left corner wins outright when nothing is in its way.
 */
function FitLabel(label: string, route: Point[], routes: Point[][], obstacles: Rect[], width: number, preferred?: Point): LabelBox {
  const { lines, rw, rh } = SizeLabel(label);
  let best: Rect = { x: 0, y: 0, w: rw, h: rh };
  let bestScore = Infinity;
  /** True when a label background there would hide an unrelated line. */
  const hidesLine = (box: Rect): boolean => routes.some((r) => r !== route && r.some((p, k) => k > 0 && CrossesRect(r[k - 1] as Point, p, box)));
  const collides = (box: Rect): boolean => obstacles.some((o) => Overlaps(box, o)) || hidesLine(box);
  if (preferred) {
    const box = { x: preferred[0], y: preferred[1], w: rw, h: rh };
    if (!collides(box) && box.x >= 0) {
      best = box;
      bestScore = -1;
    }
  }
  for (let i = 1; i < route.length; i++) {
    const [x1, y1] = route[i - 1] as Point;
    const [x2, y2] = route[i] as Point;
    const length = Math.hypot(x2 - x1, y2 - y1);
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      const spots: Point[] = [
        [x - rw / 2, y - rh / 2],
        [x + 6, y - rh / 2],
        [x - rw - 6, y - rh / 2],
        [x - rw / 2, y - rh - 4],
        [x - rw / 2, y + 4],
        [x - rw, y - rh - 3],
        [x - rw, y + 3],
      ];
      spots.forEach(([sx, sy], mode) => {
        const box = { x: sx, y: sy, w: rw, h: rh };
        const hits = obstacles.filter((o) => Overlaps(box, o)).length;
        // Another line close by would make the label look like its own.
        const near = { x: sx - 8, y: sy - 2, w: rw + 16, h: rh + 4 };
        const lineHits = routes.filter((r) => r !== route && r.some((p, k) => k > 0 && CrossesRect(r[k - 1] as Point, p, near))).length;
        const outside = Math.max(0, -sx) + Math.max(0, sx + rw - width);
        // Short segments cannot visibly own a label.
        const score = (hits + (hidesLine(box) ? 1 : 0)) * 1000 + lineHits * 200 + outside * 8 + (length < 24 ? 60 : 0) + Math.abs(t - 0.5) * 20 + mode * 3;
        if (score < bestScore) {
          bestScore = score;
          best = box;
        }
      });
    }
  }
  // Crowded routes: move away from the middle of the route until the label covers nothing.
  if (collides(best)) {
    const [mx, my] = route[Math.floor(route.length / 2)] as Point;
    const [px, py] = route[Math.floor(route.length / 2) - 1] as Point;
    best = NearestFree({ x: (mx + px) / 2 - rw / 2, y: (my + py) / 2 - rh / 2, w: rw, h: rh }, width, collides);
  }
  return { lines, tx: Math.round(best.x + rw / 2), ty: Math.round(best.y + 13), anchor: "middle", rx: Math.round(best.x), ry: Math.round(best.y), rw, rh };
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

  /** Edges joining two nodes, in either direction. */
  const linked = (a: string, b: string): DiagramEdge[] => spec.edges.filter((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  /** Room between neighbours on a line, wide enough for the label of an edge joining them. */
  const gapBetween = (a: Sized, b: Sized): number => Math.max(GAP_SIBLING, ...linked(a.node.id, b.node.id).map((e) => (e.label ? SizeLabel(e.label).rw + 28 : GAP_SIBLING)));
  const lineWidth = (line: Sized[]): number => line.reduce((sum, s, i) => sum + s.w + (i > 0 ? gapBetween(line[i - 1] as Sized, s) : 0), 0);
  const single = !tb || maxPerLine <= 1;
  /** Room between two stacked nodes, enough for the labels that sit there. */
  const gapBelow = (above: Sized[], below: Sized[]): number => {
    const labels = spec.edges.filter((e) => e.label && (above.some((s) => s.node.id === e.from || s.node.id === e.to) || (single && below.some((s) => s.node.id === e.from))));
    return labels.length === 0 ? ROW_GAP : Math.max(...labels.map((e) => SizeLabel(e.label as string).rh)) + 26;
  };
  // A labelled column layout needs the labels to fit between the columns.
  const groupGap = tb ? GROUP_GAP : Math.max(GROUP_GAP, ...spec.edges.map((e) => (e.label ? SizeLabel(e.label).rw + 40 : 0)));

  // Size each group box from its contents first, then place the boxes.
  const inner = boxes.map((id) => {
    const list = members.get(id) as Sized[];
    const perLine = tb ? Math.max(1, maxPerLine) : 1;
    const lines: Sized[][] = [];
    for (const s of list) {
      const last = lines.at(-1);
      if (last && last.length < perLine && lineWidth([...last, s]) + 2 * GROUP_PAD + 2 * MARGIN <= MAX_WIDTH) last.push(s);
      else lines.push([s]);
    }
    const lineWidths = lines.map(lineWidth);
    const lineHeights = lines.map((l) => Math.max(...l.map((s) => s.h)));
    const gaps = lines.slice(1).map((l, i) => gapBelow(lines[i] as Sized[], l));
    const w = Math.max(...lineWidths, 0) + 2 * GROUP_PAD;
    const h = GROUP_HEADER + [...lineHeights, ...gaps].reduce((sum, v) => sum + v, 0) + GROUP_PAD;
    return { id, lines, lineWidths, lineHeights, gaps, w: Math.max(w, MIN_NODE_WIDTH + 2 * GROUP_PAD), h };
  });
  const boxW = Math.max(...inner.map((b) => b.w));
  const boxH = Math.max(...inner.map((b) => b.h));
  const rows: Frame["rows"] = new Map();
  let cursor = MARGIN;
  for (const b of inner) {
    const gx = tb ? MARGIN : cursor;
    const gy = tb ? cursor : MARGIN;
    const gw = tb ? boxW : b.w;
    const gh = tb ? b.h : boxH;
    groups.push({ id: b.id, label: labelOf.get(b.id) ?? "", x: gx, y: gy, w: gw, h: gh });
    let y = gy + GROUP_HEADER + (tb ? 0 : (gh - b.h) / 2);
    // Above the first row the turn goes outside the box, clear of the group title.
    let above = gy - ROW_GAP / 2;
    b.lines.forEach((line, li) => {
      let x = gx + (gw - (b.lineWidths[li] as number)) / 2;
      line.forEach((s, i) => {
        if (i > 0) x += gapBetween(line[i - 1] as Sized, s);
        placedNodes.set(s.node.id, ToLaid(s, Math.round(x), Math.round(y + ((b.lineHeights[li] as number) - s.h) / 2)));
        rows.set(s.node.id, { top: y, bottom: y + (b.lineHeights[li] as number), above, left: gx, right: gx + gw });
        x += s.w;
      });
      y += (b.lineHeights[li] as number) + (b.gaps[li] ?? 0);
      above = y - ROW_GAP / 2;
    });
    cursor += (tb ? b.h : b.w) + groupGap;
  }
  const nodes = boxes.flatMap((id) => (members.get(id) ?? []).map((s) => placedNodes.get(s.node.id) as LaidNode));
  const right = Math.max(...groups.map((g) => g.x + g.w));
  const bottom = Math.max(...groups.map((g) => g.y + g.h));
  const frame: Frame = { tb, single, rows, left: MARGIN, right, bottom };
  const used: Channels = { left: 0, right: 0, bottom: 0, ports: new Map() };
  const drawn = spec.edges.filter((e) => e.from !== e.to && placedNodes.has(e.from) && placedNodes.has(e.to));
  const routes = drawn.map((e) => {
    const a = placedNodes.get(e.from) as LaidNode;
    const b = placedNodes.get(e.to) as LaidNode;
    return RouteEdge(
      a,
      b,
      nodes.filter((n) => n !== a && n !== b),
      frame,
      used,
    );
  });
  // Group titles and nodes are off limits for labels; each placed label joins them.
  const obstacles: Rect[] = [...nodes, ...groups.filter((g) => g.label).map((g) => ({ x: g.x + 8, y: g.y + 4, w: MeasureText(g.label) + 8, h: 20 }))];
  const boxesOfLabels = drawn.map((e, i) => {
    if (!e.label) return undefined;
    const route = routes[i] as Point[];
    // In a single column a detoured edge is named under its first turn, beside the node it leaves, so parallel channels stay distinguishable.
    const turn = single && tb && route.length === 6 ? (route[1] as Point) : undefined;
    const box = FitLabel(e.label, route, routes, obstacles, right + MARGIN, turn && [turn[0] + 8 - SizeLabel(e.label).rw, turn[1] + 3]);
    obstacles.push({ x: box.rx, y: box.ry, w: box.rw, h: box.rh });
    return box;
  });

  // Channels and labels may reach outside the group boxes; shift and size the canvas to contain them.
  const xs = [MARGIN, right, ...routes.flat().map((p) => p[0]), ...boxesOfLabels.flatMap((l) => (l ? [l.rx, l.rx + l.rw] : []))];
  const ys = [MARGIN, bottom, ...routes.flat().map((p) => p[1]), ...boxesOfLabels.flatMap((l) => (l ? [l.ry, l.ry + l.rh] : []))];
  const dx = Math.ceil(Math.max(0, 4 - Math.min(...xs)));
  const dy = Math.ceil(Math.max(0, 4 - Math.min(...ys)));
  for (const item of [...nodes, ...groups]) {
    item.x += dx;
    item.y += dy;
  }
  const edges: LaidEdge[] = drawn.map((e, i) => {
    const points = (routes[i] as Point[]).map(([x, y]): Point => [Math.round(x + dx), Math.round(y + dy)]);
    const box = boxesOfLabels[i];
    const labelBox = box ? { ...box, tx: box.tx + dx, ty: box.ty + dy, rx: box.rx + dx, ry: box.ry + dy } : undefined;
    const lx = labelBox ? labelBox.tx : Math.round(((points[0] as Point)[0] + (points.at(-1) as Point)[0]) / 2);
    const ly = labelBox ? labelBox.ty : Math.round(((points[0] as Point)[1] + (points.at(-1) as Point)[1]) / 2);
    return { from: e.from, to: e.to, label: e.label, bidirectional: e.bidirectional === true, d: points.map(([x, y], k) => `${k === 0 ? "M" : "L"}${x} ${y}`).join(" "), lx, ly, labelBox };
  });
  const width = Math.ceil(Math.max(...xs) + dx + MARGIN);
  const height = Math.ceil(Math.max(...ys) + dy + MARGIN);
  return { width, height, nodes, edges, groups };
}
