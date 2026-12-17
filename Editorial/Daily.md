# Daily Edition Rules

Rules for every agent that researches, writes or reviews a TechScope daily issue. English only. Articles are written in Japanese; technical terms and original titles of papers and documents carry the English form alongside.

## Scope and time

- Time zone is `Asia/Tokyo`. The target range of a daily issue is `[target day 00:00, next day 00:00)` (half-open), written with an explicit offset, e.g. `2026-12-16T00:00:00+09:00` to `2026-12-17T00:00:00+09:00`.
- Issue ID: `daily-YYYY-MM-DD` (the target day). The directory is `Content/Daily/YYYY/MM/DD/`.
- Target publication is 07:00 JST on the following morning. This is a service-level objective, not a guarantee. Never publish a weaker issue to meet it.
- Keep four timestamps apart: `eventAt` (when it happened), `announcedAt` (first public announcement), `retrievedAt` (when the editor read the source) and `publishedAt` (set at build time). Unknown values are `null` with `datePrecision` stating the precision. Never guess a time zone or a date.
- Prefer new public releases and significant updates of the previous day. If a past event is first reported inside the period, say so in the article and set `firstReportedLate`.

## Selection

- One cross-field research run per issue. Deduplicate against the previous issue and against the same event reported twice.
- Importance weighs technical novelty, breadth of impact, practical usefulness, urgency and strength of evidence. Distinguish claims in press releases from demonstrated results. Do not confuse a first report with a follow-up, or a plan with an implementation.
- Aim for roughly 5 to 15 items. A quiet day gets fewer items; never pad. `importance` is `major`, `notable` or `brief`.
- Cover AI, machine learning and computer science slightly more, but also software and OSS, hardware, security, networking and related industry. Watch for field, region and vendor bias in the sources.

## Article format

- Metadata of every article is listed in `Metadata.json` (`id`, `path`, `titleJa`, `originalTitle` when applicable, `category`, `tags`, `importance`, `eventAt`, `announcedAt`, `datePrecision`, `sourceIds`, `relatedArticleIds`, `chartRefs`, `tableRefs`, `correctionRefs`). Article IDs are stable, lowercase, hyphenated and globally unique.
- `major` and `notable` articles use these level-2 sections in order: `## 概要`, `## 何が新しいか`, `## 仕組み`, `## 意義`, `## 限界・不確実性`, `## 出典`.
- `brief` articles need `## 概要`, `## 重要性`, `## 出典`.
- Put a resolvable citation such as `[S1]` directly after every number and every important claim. Every cited ID must exist in `Sources.json` and in the article's `sourceIds`.
- No raw HTML, scripts, iframes, MDX, or `javascript:`/`data:`/`http:` links. Allowed link targets: `https://` URLs, `#anchors`, `article:<id>`, `issue:<id>` and images under `Assets/`.
- State uncertainty. Mark facts and speculation differently. Never present a source that could not be opened as read; set `accessStatus` honestly.

## Charts and tables

- Use a chart or table when it helps comprehension. Charts follow `Schemas/V1/Chart.schema.json`, tables `Schemas/V1/Table.schema.json`: explicit axes, units, labels, conditions, sources and alternative text. No Vega code, no external URLs.
- Never invent values. Missing values are `null`. Do not rank results that differ in measurement conditions, evaluation set, version or unit. One metric per chart; several metrics need separate charts. Distinguish reported values from computed values (`valueOrigin`).
- A table shared with a chart is stored once and referenced with `tableRef`.
- Photos and figures need a license check and a record in `Assets/Rights.json`; if the license is unclear, do not use the image.

## Output and publication

- The working draft stays private until it passes review. Do not write to the public repository during research.
- Real content never has `fixture: true`, and never uses placeholder hosts (`example.com` etc.). Fixtures live only in `Tests/Fixtures/`.
- A passing issue is published by `Scripts/Publish.ts` as one commit `news: publish daily YYYY-MM-DD`. See `Editorial/Review.md` for the gate and `Editorial/Corrections.md` for later changes.
- If quality is not reached in time, do not commit. Record the reason privately. Important missed items go into the next issue as an addendum; do not add extra news commits.
