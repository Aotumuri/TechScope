# Content format (v1)

Authoritative rules live in `Schemas/V1/*.schema.json` and `Editorial/`. This page describes how the site consumes them.

## Layout

```text
Content/Daily/2026/12/16/   Index.md  Metadata.json  Sources.json  Review.json
                            Articles/*.md  Charts/*.json  Tables/*.json  Assets/*
Content/Weekly/2026/W51/    same structure; Metadata.json adds dailyRefs / missingDailyDates
```

Issue IDs: `daily-YYYY-MM-DD`, `weekly-YYYY-Www` (ISO week). Dates and periods are Asia/Tokyo; periods are half-open `[start, endExclusive)`.

## How fields are rendered

| Field                                     | Rendering                                                                                                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Metadata.json` `title`, `summary`        | issue title, card text, RSS title/description                                                                                                                    |
| `periodStart` / `periodEndExclusive`      | "covered period (JST)" with the last included day                                                                                                                |
| `publishedAt` (optional) / `scheduledAt`  | published / target time; RSS item date is `publishedAt` else `scheduledAt`                                                                                       |
| article `id`                              | permanent URL `/articles/<id>/` (must be unique across all issues)                                                                                               |
| `titleJa`, `originalTitle`                | heading, search index (original title is searchable)                                                                                                             |
| `category`, `importance`, `tags`          | badges, category pages, archive filters                                                                                                                          |
| `eventAt`, `announcedAt`, `datePrecision` | JST date-time, "date only", or "unknown" (never guessed); `firstReportedLate` adds a note                                                                        |
| `sourceIds` + `[S1]` in text              | citation links to the source entry; source details list                                                                                                          |
| `relatedArticleIds`                       | "Related and follow-ups" plus reverse links                                                                                                                      |
| `correctionRefs`                          | correction notice at the top of the article listing the referenced articles (reason and before/after belong in the article body, see `Editorial/Corrections.md`) |
| `chartRefs`, `tableRefs`                  | figures after the body, in the order listed                                                                                                                      |

## Markdown

Raw HTML, MDX and scripts are rejected. Allowed links: `https://`, `#anchor`, `article:<id>`, `issue:<id>`; images only from `Assets/` (served at `/assets/<issueId>/<file>`; SVG with scripts, event handlers or external references fails the build). Cite sources as `[S1]` right after claims. Major/notable articles use the sections 概要 / 何が新しいか / 仕組み / 意義 / 限界・不確実性 / 出典; brief ones 概要 / 重要性 / 出典. The 概要 paragraph is used as the summary on cards and in meta descriptions.

## Charts and tables

Charts (`Charts/*.json`) are declarative: `type` (`bar|line|scatter`), `x`, `y` (unit, optional min/max), optional `seriesKey`, `rows` or `tableRef` (rows are taken from the table, so data is never duplicated), `altText`, `conditions`, `valueOrigin`, `sourceIds`. Missing values are `null`; they appear as "missing" in the data table and are not drawn. Every chart renders a Vega-Lite figure, an HTML data table and a CSV link (`/data/<issueId>/chart-<id>.csv`). Tables (`Tables/*.json`) render as semantic HTML with an optional sort (initial `sort`) and CSV (`table-<id>.csv`).

## Fixtures

`"fixture": true` marks fictional data. It is accepted only by `pnpm build:fixtures` (content dir `Tests/Fixtures`); a normal build fails if it meets one. Fixture pages show a banner and the site shows a fixture-build banner.
