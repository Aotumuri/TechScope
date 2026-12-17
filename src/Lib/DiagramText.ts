// Plain-text alternatives for graph diagrams: lists nodes with their outgoing and two-way connections so the structure is readable without the drawing.
import type { ArchitectureDiagram, DiagramNode, FlowchartDiagram } from "../../Scripts/Lib/Types.ts";

/** One node of the text alternative. */
export interface TextNode {
  label: string;
  kind?: DiagramNode["kind"];
  note?: string;
  /** Outgoing one-way connections in declaration order. */
  next: { label: string; via?: string }[];
  /** Two-way exchanges with this node, from either end of the edge (rendered as "A ⇄ B"). */
  exchange: { label: string; via?: string }[];
}

/** A group of nodes in the text alternative (flowcharts use a single unnamed group). */
export interface TextGroup {
  label: string | null;
  nodes: TextNode[];
}

/**
 * Builds the text alternative of a flowchart or architecture diagram.
 *
 * @param spec - The diagram.
 * @param order - Node ids in reading order (from the layout), used for flowcharts.
 * @returns Groups of nodes with their outgoing connections.
 */
export function DescribeGraph(spec: FlowchartDiagram | ArchitectureDiagram, order: readonly string[]): TextGroup[] {
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  const toText = (n: DiagramNode): TextNode => ({
    label: n.label,
    kind: n.kind,
    note: n.note,
    next: spec.edges.filter((e) => e.from === n.id && e.bidirectional !== true && byId.has(e.to)).map((e) => ({ label: (byId.get(e.to) as DiagramNode).label, via: e.label })),
    exchange: spec.edges.filter((e) => e.bidirectional === true && (e.from === n.id || e.to === n.id) && byId.has(e.from) && byId.has(e.to)).map((e) => ({ label: (byId.get(e.from === n.id ? e.to : e.from) as DiagramNode).label, via: e.label })),
  });
  if (spec.type === "flowchart") return [{ label: null, nodes: order.map((id) => toText(byId.get(id) as DiagramNode)) }];
  return spec.groups.map((g) => ({ label: g.label, nodes: spec.nodes.filter((n) => n.group === g.id).map(toText) })).filter((g) => g.nodes.length > 0);
}
