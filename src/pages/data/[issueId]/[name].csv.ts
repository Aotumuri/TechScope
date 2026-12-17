// Route /data/<issueId>/<chart-|table->ID.csv: CSV download of the data behind a chart or table.
import type { APIRoute, GetStaticPaths } from "astro";
import { ChartColumns, ResolveChartRows } from "../../../Lib/Chart.ts";
import { ToCsv } from "../../../Lib/Csv.ts";
import { LoadSite } from "../../../Lib/Site.ts";

/** Enumerates a CSV for every chart and table of every issue. */
export const getStaticPaths = (() => {
  const paths: { params: { issueId: string; name: string }; props: { csv: string } }[] = [];
  for (const issue of LoadSite().issues) {
    for (const chart of issue.charts) {
      const columns = ChartColumns(chart);
      paths.push({
        params: { issueId: issue.id, name: `chart-${chart.id}` },
        props: {
          csv: ToCsv(
            columns.map((c) => c.label),
            columns.map((c) => c.key),
            ResolveChartRows(chart, issue.tables),
          ),
        },
      });
    }
    for (const table of issue.tables) {
      paths.push({
        params: { issueId: issue.id, name: `table-${table.id}` },
        props: {
          csv: ToCsv(
            table.columns.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)),
            table.columns.map((c) => c.key),
            table.rows,
          ),
        },
      });
    }
  }
  return paths;
}) satisfies GetStaticPaths;

/** Serves one CSV file. */
export const GET: APIRoute = ({ props }) => new Response(props.csv as string, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
