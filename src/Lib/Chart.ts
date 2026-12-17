// Chart pipeline: converts the declarative Chart JSON into a safe Vega-Lite spec built only from code-controlled constructs (no URLs, no expressions, no data-supplied Vega).
import type { ChartSpec, ChartValue, TableSpec } from "../../Scripts/Lib/Types.ts";

/** A plain JSON object as consumed by vega-embed. */
export type VegaLiteSpec = Record<string, unknown>;

/** Colors used to theme a chart; resolved from CSS custom properties at runtime. */
export interface ChartTheme {
  text: string;
  mutedText: string;
  grid: string;
  background: string;
  /** Categorical series colors, color-blind safe. */
  series: string[];
}

/** One row of resolved chart data. */
export type ChartRow = Record<string, ChartValue>;

const SAFE_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const FONT = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';

/**
 * Resolves the rows of a chart, either its inline rows or the referenced table's rows.
 *
 * @param chart - The chart spec.
 * @param tables - Tables of the same issue.
 * @returns The rows.
 * @throws If neither rows nor a resolvable tableRef exist.
 */
export function ResolveChartRows(chart: ChartSpec, tables: TableSpec[]): ChartRow[] {
  if (chart.rows && chart.rows.length > 0) return chart.rows;
  const table = tables.find((t) => t.id === chart.tableRef);
  if (!table) throw new Error(`Chart ${chart.id} has no rows and tableRef ${chart.tableRef ?? "(none)"} was not found`);
  return table.rows as ChartRow[];
}

/**
 * Fails when a field key could be abused outside a plain identifier.
 *
 * @param key - A field key from content.
 * @returns The same key when safe.
 * @throws If the key is not a plain identifier.
 */
export function AssertSafeKey(key: string): string {
  if (!SAFE_KEY.test(key)) throw new Error(`Unsafe chart field key: ${key}`);
  return key;
}

function AxisTitle(label: string, unit?: string): string {
  return unit ? `${label} (${unit})` : label;
}

/**
 * Builds a Vega-Lite spec from a declarative chart. Only whitelisted constructs are emitted; data stays inline.
 *
 * @param chart - The declarative chart.
 * @param rows - Resolved rows.
 * @returns A Vega-Lite spec object (theme-independent).
 */
export function BuildVegaLiteSpec(chart: ChartSpec, rows: ChartRow[]): VegaLiteSpec {
  const xKey = AssertSafeKey(chart.x.key);
  const yKey = AssertSafeKey(chart.y.key);
  const seriesKey = chart.seriesKey === undefined ? undefined : AssertSafeKey(chart.seriesKey);
  const keys = [xKey, yKey, ...(seriesKey ? [seriesKey] : [])];
  const values = rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key] ?? null])));
  const xType = chart.x.kind === "category" ? "nominal" : chart.x.kind;
  const xTitle = AxisTitle(chart.x.label, chart.x.unit);
  const yTitle = AxisTitle(chart.y.label, chart.y.unit);

  const scale: Record<string, unknown> = {};
  if (chart.y.min !== undefined) scale.domainMin = chart.y.min;
  if (chart.y.max !== undefined) scale.domainMax = chart.y.max;
  if (chart.type !== "bar" && chart.y.min === undefined) scale.zero = false;

  const encoding: Record<string, unknown> = {
    x: { field: xKey, type: xType, title: xTitle, ...(xType === "nominal" ? { sort: null, axis: { labelAngle: -35, labelAlign: "right", labelBaseline: "middle", labelLimit: 160 } } : {}) },
    y: { field: yKey, type: "quantitative", title: yTitle, scale },
    tooltip: [{ field: xKey, type: xType, title: chart.x.label }, { field: yKey, type: "quantitative", title: AxisTitle(chart.y.label, chart.y.unit) }, ...(seriesKey ? [{ field: seriesKey, type: "nominal", title: seriesKey }] : [])],
  };
  if (seriesKey) {
    encoding.color = { field: seriesKey, type: "nominal", title: seriesKey };
    // Shape or dash is added so series are not distinguished by color alone.
    if (chart.type === "line") encoding.strokeDash = { field: seriesKey, type: "nominal", legend: null };
    else if (chart.type === "scatter") encoding.shape = { field: seriesKey, type: "nominal", legend: null };
  }

  const mark: Record<string, unknown> = chart.type === "bar" ? { type: "bar", tooltip: true, cornerRadiusEnd: 2 } : chart.type === "line" ? { type: "line", point: { filled: true, size: 70 }, tooltip: true, strokeWidth: 2.5 } : { type: "point", filled: true, size: 90, tooltip: true };

  return {
    description: chart.altText,
    width: "container",
    height: 260,
    autosize: { type: "fit", contained: true },
    data: { values },
    mark,
    encoding,
  };
}

/**
 * Builds the Vega config for a theme (colors and fonts only).
 *
 * @param theme - Resolved theme colors.
 * @returns A Vega-Lite config object.
 */
export function BuildVegaConfig(theme: ChartTheme): Record<string, unknown> {
  const axis = { labelColor: theme.text, titleColor: theme.text, gridColor: theme.grid, domainColor: theme.mutedText, tickColor: theme.mutedText, labelFont: FONT, titleFont: FONT, labelFontSize: 12, titleFontSize: 12 };
  return {
    background: theme.background,
    font: FONT,
    view: { stroke: "transparent" },
    axis,
    legend: { labelColor: theme.text, titleColor: theme.text, labelFont: FONT, titleFont: FONT },
    range: { category: theme.series },
    mark: { color: theme.series[0] },
    bar: { fill: theme.series[0] },
    line: { stroke: theme.series[0] },
    point: { fill: theme.series[0], stroke: theme.series[0] },
  };
}

/**
 * Collects the visible data columns of a chart for its HTML table and CSV.
 *
 * @param chart - The chart spec.
 * @returns Column keys and header labels (x, y with unit, optional series).
 */
export function ChartColumns(chart: ChartSpec): { key: string; label: string }[] {
  return [{ key: chart.x.key, label: AxisTitle(chart.x.label, chart.x.unit) }, { key: chart.y.key, label: AxisTitle(chart.y.label, chart.y.unit) }, ...(chart.seriesKey ? [{ key: chart.seriesKey, label: chart.seriesKey }] : [])];
}
