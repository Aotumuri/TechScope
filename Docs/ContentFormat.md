# Content format (v1 and v2)

Authoritative rules live in `Schemas/V1/*.schema.json`, `Schemas/V2/*.schema.json` and `Editorial/`. This page describes how the site and tools consume them. `Metadata.json` `schemaVersion` (1 or 2) selects the schema set for the whole issue; every JSON file of the issue carries the same value. Version 1 is the first published issue and stays valid unchanged; new issues use version 2. Items marked "v2" below do not exist in version 1.

## Rules revision (v2)

`Metadata.json` has an optional integer `rulesRevision` (1 or 2; 1 when absent). Fields and checks marked "rev 2" below are mandatory only when `rulesRevision >= 2`; issues published before the revision exist have none and keep validating unchanged. New issues set `rulesRevision: 2`.

| Field (rev 2 = mandatory at revision 2)                                     | Meaning and checks                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Metadata.json` `finalCheckedAt` (rev 2)                                    | Last re-check of the sources after the period ended. Offset date-time, not before `periodEndExclusive`, not after `preparedAt` (checked whenever present).                                                                                                              |
| article `timeBasis` `{kind, note?}` (rev 2 for major and notable)           | How `eventAt` was established: `official-api`, `page-metadata`, `timestamped-publication`, `secondary-report`, `date-only-inference`, `unknown`. For the last two, `datePrecision` must be `date` or `unknown` and `note` must be non-empty (checked whenever present). |
| inline claim labels `【発表元の主張】` `【独立評価】` `【TechScopeの考察】` | At the start of a paragraph or list item (code ignored). Map to `vendor-claim`, `independent-verification`, `analysis`. A label of an undeclared kind is an error at rev 2.                                                                                             |
| `Review.json` `reviewRoles[].minorCount`, `minorOmittedCount` (rev 2)       | `minorCount` = listed minor points + `minorOmittedCount` (checked whenever `minorCount` is present). Omitted details stay in a private operations record.                                                                                                               |
| improvement point `reasonNotAddressed` (rev 2 when `addressed` is false)    | Reason in Japanese or English, at least 10 characters.                                                                                                                                                                                                                  |
| `reviewRoles[reader].comprehensionChecks[]` (rev 2)                         | `{target, whatIsNew, differenceFromBefore, uses}` per major article (reader reviewer's own words, 400 characters each); `target` must be an article of the issue.                                                                                                       |
| `Review.json` `privateRecordNote` (optional)                                | Words describing the private records that exist (candidate and adoption log, omitted minor findings); no paths or URLs.                                                                                                                                                 |

## Layout

```text
Content/Daily/2026/12/17/   Index.md  Metadata.json  Sources.json  Review.json
                            Articles/*.md  Charts/*.json  Tables/*.json  Diagrams/*.json (v2)  Assets/*
Content/Weekly/2026/W51/    same structure; Metadata.json adds dailyRefs / missingDailyDates
```

Issue IDs: `daily-YYYY-MM-DD`, `weekly-YYYY-Www` (ISO week). Dates and periods are Asia/Tokyo; periods are half-open `[start, endExclusive)`.

## How fields are rendered

| Field                                     | Rendering                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Metadata.json` `title`, `summary`        | issue title, card text, RSS title/description                                                                                                     |
| `periodStart` / `periodEndExclusive`      | "covered period (JST)" with the last included day                                                                                                 |
| `publishedAt` (optional) / `scheduledAt`  | published / target time; RSS item date is `publishedAt` else `scheduledAt`                                                                        |
| article `id`                              | permanent URL `/articles/<id>/` (must be unique across all issues)                                                                                |
| `titleJa`, `originalTitle`                | heading, search index (original title is searchable)                                                                                              |
| `category`, `importance`, `tags`          | badges, category pages, archive filters                                                                                                           |
| `eventAt`, `announcedAt`, `datePrecision` | JST date-time, "date only", or "unknown" (never guessed); `firstReportedLate` adds a note                                                         |
| `sourceIds` + `[S1]` in text              | citation links to the source entry; source details list                                                                                           |
| `relatedArticleIds`                       | "Related and follow-ups" plus reverse links                                                                                                       |
| `correctionRefs`                          | correction notice at the top of the article listing the referenced articles (material errors; reason and before/after belong in the article body) |
| `chartRefs`, `tableRefs`                  | v1: figures after the body in listed order. v2: placed where a directive says, the rest after the body                                            |
| front matter `summary` (v2)               | takeaway at the top of the article, card text, meta description (v1 used the `概要` paragraph)                                                    |
| front matter `audienceNote`, `glossary`   | optional note on the assumed reader; glossary entries for terms at first use (v2)                                                                 |
| front matter `claimKinds` (v2)            | which of vendor claim / independent verification / TechScope analysis the article separates; each has its own level-2 section                     |
| `diagramRefs`, `Diagrams/*.json` (v2)     | declarative diagrams, placed inline or after the body; `nature` is shown as a label for illustrative and conceptual ones                          |
| `Metadata.json` `corrections[]` (v2)      | the site computes backlinks at build time and shows a notice on the past article's page; the past issue's files are not modified                  |
| `Review.json` `reviewRoles[]` etc. (v2)   | review details; `summaryJa`, `findingJa`, `suggestionJa`, `nameJa`, `noteJa` are shown for Japanese pages                                         |

## Article page layout

Order: title, correction notices (derived from later issues), takeaway (`summary`, version 2 only; version 1 articles start with their 概要 section), in-page table of contents (sticky on wide screens, collapsed on phones), body with figures at their directive lines, figures listed but not placed, glossary, source list, related items, previous/next article, and finally the collapsed "administrative information and review details" section (publication times, IDs, source retrieval times, rules revision, final check time, the basis of each article's date, review roles with minor-finding counts (public record and private record), improvement points with the reason when not addressed, the reader's comprehension checks and the private record note; fields absent from older issues are simply not shown; Japanese `*Ja` fields on Japanese pages). First use of a glossary term links to its definition without JavaScript; with JavaScript, hovering or focusing the term (or tapping it on a touch device) also shows the definition as a tooltip above the term (`GlossaryTooltip.astro`: `role="tooltip"`, Escape closes it, the pointer may move onto it, it flips below when there is no room above and is clamped to the viewport, motion is dropped under `prefers-reduced-motion`; the content is read from the glossary list, so nothing is duplicated); an inline claim label at the start of a paragraph or list item is drawn as a badge with the same glyph and border style as the claim headings (the text stays); claim sections (`## 発表元の主張` and the other two) get a labeled badge, a border style and a glyph. Graph diagrams (flowchart, architecture) are drawn as static SVG by `src/Lib/DiagramLayout.ts`; a left-to-right chart wider than the article column is stacked top to bottom, architecture edges that would cross a node are routed around it, and edge labels are wrapped and placed clear of nodes, and every graph has a text alternative (a two-way edge is drawn with arrowheads at both ends and read as "A ⇄ B"). Stat cards with `partOf` are nested inside the containing card with a visible "of which" line and a nested list. Illustrative and conceptual figures show a visible notice; measured and reported ones a small badge.

## Markdown

Raw HTML, MDX and scripts are rejected. Allowed links: `https://`, `#anchor`, `article:<id>`, `issue:<id>`; images only from `Assets/` (served at `/assets/<issueId>/<file>`; SVG with scripts, event handlers or external references fails the build). Cite sources as `[S1]` right after claims.

Inline claim labels (v2): a paragraph or list item may start with exactly `【発表元の主張】`, `【独立評価】` or `【TechScopeの考察】` (mapped to the claim kinds above; extracted by `ExtractClaimLabels` in `Scripts/Lib/MarkdownCheck.ts`). A declared claim kind is satisfied by its heading or by at least one inline label of that kind; at `rulesRevision >= 2` an inline label whose kind is not declared in `claimKinds` is an error.

Required sections: version 1 major/notable articles use 概要 / 何が新しいか / 仕組み / 意義 / 限界・不確実性 / 出典, brief ones 概要 / 重要性 / 出典. Version 2 requires only `## 出典` (all articles) and `## 限界・不確実性` (major and notable); the structure is otherwise free and guided by `Editorial/Daily.md`. Each declared claim kind needs its section: `## 発表元の主張` (vendor-claim), `## 独立した検証・反証` (independent-verification), `## TechScopeの考察` (analysis). Major articles must declare `analysis`.

### Inline figure directives (v2)

A figure is placed in the article body with a directive on a line of its own, nothing else on that line (leading and trailing spaces are ignored):

```text
{{chart:ID}}
{{table:ID}}
{{diagram:ID}}
```

`ID` is the figure's id (lowercase letters, digits and hyphens). Rules checked by `pnpm validate`:

- The ID must resolve to a figure of that kind in the same issue (`Charts/`, `Tables/`, `Diagrams/`) and be listed in the article's `chartRefs`, `tableRefs` or `diagramRefs`.
- A figure listed in the refs but not placed is allowed; the site renders it after the body.
- A figure may be placed only once per article.
- An unknown directive name (`{{video:x}}`), a malformed directive (`{{chart: x}}`, uppercase ID), or a directive that shares its line with other text (or sits in a list or quote) is an error.
- Directives inside code fences or inline code are plain text and ignored.
- Version 1 content does not use directives.

## Charts and tables

Charts (`Charts/*.json`) are declarative: `type` (`bar|line|scatter`), `x`, `y` (unit, optional min/max), optional `seriesKey`, `rows` or `tableRef` (rows are taken from the table, so data is never duplicated), `altText`, `conditions`, `valueOrigin`, `sourceIds`. Version 2 adds optional `nature` (`measured|reported|illustrative`). Missing values are `null`; they appear as "missing" in the data table and are not drawn. Every chart renders a Vega-Lite figure, an HTML data table and a CSV link (`/data/<issueId>/chart-<id>.csv`). Tables (`Tables/*.json`) render as semantic HTML with an optional sort (initial `sort`) and CSV (`table-<id>.csv`). Version 2 adds optional `nature` and an optional column `format` (`plain|code|badge|check`; `check` needs a boolean column, `code` and `badge` a string column). Illustrative tables and charts hold invented example data and are labeled as such.

## Diagrams (v2)

`Diagrams/*.json` (`Schemas/V2/Diagram.schema.json`). Common fields: `schemaVersion: 2`, `id`, optional `fixture`, `type`, `title`, `description`, `altText` (all required), `nature` (required), `sourceIds`. No code, URLs or HTML: text fields reject `<` and `>`, and `://`, `javascript:` and `data:` are rejected by the validator. Sizes are capped (for example 40 nodes, 80 edges, 80-character labels).

| `type`         | Fields                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `flowchart`    | `direction` (`TB`/`LR`), `nodes[]` (`id`, `label`, `kind` start/end/process/decision/data, `note`), `edges[]` (`from`, `to`, `label`, `bidirectional`) |
| `architecture` | `groups[]` (`id`, `label`), `nodes[]` (as above plus `group`, kinds component/external), `edges[]` (as above), optional `direction`                    |
| `beforeAfter`  | `before` and `after`, each `{label, items[]}`                                                                                                          |
| `timeline`     | `events[]` (`date` as date or offset date-time, `label`, `description`)                                                                                |
| `statCards`    | `cards[]` (`id`, `partOf`, `label`, `value` as a string, `unit`, `note`, `sourceIds`)                                                                  |

`nature`: `measured` and `reported` need sources (real content) and may carry data; `illustrative` is an invented example input or output; `conceptual` is a schematic. The site labels illustrative and conceptual diagrams visibly. `statCards` must be `measured` or `reported`. Edges must reference existing node ids; architecture nodes must reference existing groups. An edge with `bidirectional: true` is a two-way exchange and is drawn double-headed (flowchart and architecture). A `statCards` card may have an `id` (unique within the diagram) and `partOf`, the id of another card whose quantity includes this one (the validator rejects an unknown id, a self reference and a cycle); the renderer shows such a card as a part of the containing card, not as an independent number. These fields are additive: diagrams without them are unchanged.

## Corrections (v2)

`Metadata.json` `corrections[]`: `targetArticleId`, `kind` (`minor|supplement`), `date`, `summary`, `reason`, `sourceIds` (at least one, resolving in the same issue's `Sources.json`). The target must be an article of a past issue (not of the same issue and not of a later one); on the whole content root an unresolved target is an error, with `pnpm validate --partial` (private single-issue drafts) a warning. `CollectCorrectionNotices` (`Scripts/Lib/Corrections.ts`) groups the entries by target article for the site. Material errors still use `correctionRefs` and an extra `fix:` commit. See `Editorial/Corrections.md`.

## Review record (v2)

`Review.json` adds `summaryJa` and `reviewRoles[]` (`role` is `fact-source`, `technical` or `reader`; `reviewerRunId`, `decision`, `majorCount`, `summaryJa`, `improvementPoints[]` with `target`, `severity`, `finding`, `suggestion`, optional `findingJa`/`suggestionJa`, `addressed`). The validator requires all three roles, passing decisions, `reviewerCount >= 3`, `unresolvedMajorCount` 0 and every major point addressed. Optional or rev 2 additions: `minorCount`, `minorOmittedCount`, `reasonNotAddressed`, reader `comprehensionChecks[]`, top-level `privateRecordNote` (see "Rules revision" above). `Scripts/SealReview.ts` writes `draftDigest` (it covers `Diagrams/` like every other file).

## Fixtures

`"fixture": true` marks fictional data. It is accepted only by `pnpm build:fixtures` (content dir `Tests/Fixtures`); a normal build fails if it meets one. Fixture pages show a banner and the site shows a fixture-build banner. `Tests/Fixtures/Daily/2026/12/17` is the version 2 example at `rulesRevision: 2` (all five diagram types, directives, glossary, corrections, three-role review, `finalCheckedAt`, `timeBasis`, minor counts, comprehension checks, inline claim labels, a bidirectional edge, nested stat cards); `Tests/Fixtures/Invalid/` holds one negative case per rule, generated by `Scripts/GenerateInvalidFixtures.ts`.
