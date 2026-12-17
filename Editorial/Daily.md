# Daily Edition Rules

Rules for every agent that researches, writes or reviews a TechScope daily issue (Claude, Muse, Codex or any other editing agent; all are bound equally). English only. Articles are written in Japanese; technical terms and original titles of papers and documents carry the English form alongside.

New issues use schema version 2 (`Schemas/V2/`, `schemaVersion: 2` in every JSON file). Issues published as version 1 stay valid and are never rewritten. `Docs/ContentFormat.md` is the field-level reference.

## Purpose and reader

- TechScope exists so that readers understand what changed in technology and why it matters. It is not a Japanese rewrite of official announcements. Keep accuracy first, then improve clarity, depth of research and usability.
- Target reader: interested in computer science and technology, with basic knowledge, but not an expert in every field. A reader outside the topic's subfield must be able to follow the article.
- Define jargon at its first use (front matter `glossary`, or an inline explanation). Do not delete technical terms and do not oversimplify; introduce terms in a form the reader can understand.
- Decorative beauty and the number of articles are not quality metrics. Never pad an issue.

## Scope and time

- Time zone is `Asia/Tokyo`. The target range of a daily issue is `[target day 00:00, next day 00:00)` (half-open), written with an explicit offset, e.g. `2026-12-16T00:00:00+09:00` to `2026-12-17T00:00:00+09:00`.
- Issue ID: `daily-YYYY-MM-DD` (the target day). The directory is `Content/Daily/YYYY/MM/DD/`.
- Target publication is 07:00 JST on the following morning. This is a service-level objective, not a guarantee. Never publish a weaker issue to meet it.
- Keep four timestamps apart: `eventAt` (when it happened), `announcedAt` (first public announcement), `retrievedAt` (when the editor read the source) and `publishedAt` (set at build time). Unknown values are `null` with `datePrecision` stating the precision. Never guess a time zone or a date.
- Prefer new public releases and significant updates of the previous day. If a past event is first reported inside the period, say so in the article and set `firstReportedLate`.

## Coverage and selection

- One cross-field research run per issue. Deduplicate against the previous issue and against the same event reported twice.
- Every run investigates AI and machine learning, computer science, software and OSS, semiconductors, hardware, security, networking and related industry. Do not let one field dominate by default; watch for field, region and vendor bias and look outside the usual sources.
- Keep a private working record outside this repository for every run: per field, the candidates found, and for each candidate whether it was adopted or rejected and why. Distinguish "not investigated" from "investigated, nothing worth publishing". Never write this record into `Content/`.
- No per-field article counts and no target total. A field with no important news is simply absent. `importance` is `major`, `notable` or `brief`.
- Importance is judged by novelty, practical usefulness, breadth of impact, technical significance and strength of evidence, not by fame or buzz. Distinguish claims in press releases from demonstrated results. Do not confuse a first report with a follow-up, or a plan with an implementation.

## Understanding first

A `major` article answers these questions, using whatever structure fits the topic (no fixed template, no forced equal length):

1. What happened.
2. What was the problem before.
3. What changed now.
4. Why the change became possible.
5. What it can be used for, concretely.
6. Where it stands against existing and competing technology.
7. What is still not possible.

`notable` articles answer the questions that matter for them; `brief` articles state the point and why it matters. Major articles are deliberately richer than brief ones.

- Every article opens, via front matter `summary`, with a short takeaway (plain text, at most 300 characters) readable in a few seconds. `summary` is required for `major` and `notable`. Optional `audienceNote` states assumed background.
- Pick the representation that best aids understanding: prose, bullets, tables, figures, formulas.

## Research depth

For `major` (and when useful `notable`) items go beyond the official announcement. Research as needed:

- The provider of any metric and the source data of the evaluation (for example, the model pages of an evaluation service rather than only the vendor's chart). Example of the depth expected: for a model release such as Gemini Decision 2, read the vendor announcement and also the evaluation source pages (https://artificialanalysis.ai/decision-models/gemini-decision-2 and https://artificialanalysis.ai/decision-models/glide-v1-3) to explain the trade-off between performance, speed and cost. Report only what those pages actually show; never invent or estimate numbers.
- Existing and competing technology; papers and technical documents; independent evaluations; rebuttals and criticism; the real conditions of use (license, price, hardware, availability).
- Keep three kinds of content apart and label them: the vendor's claims, independent verification, and TechScope's own analysis. Use front matter `claimKinds` (any of `vendor-claim`, `independent-verification`, `analysis`) and give each declared kind its level-2 section: `## 発表元の主張`, `## 独立した検証・反証`, `## TechScopeの考察`. A `major` article must declare `analysis`, and should declare `independent-verification`; if none was found, say in the limits section that no independent verification exists yet.
- Never rank results whose comparison conditions (evaluation set, version, hardware, unit, date) differ. Present them side by side with their conditions, or leave them unranked.

## Article format

- Metadata of every article is listed in `Metadata.json` (`id`, `path`, `titleJa`, `originalTitle` when applicable, `category`, `tags`, `importance`, `eventAt`, `announcedAt`, `datePrecision`, `sourceIds`, `relatedArticleIds`, `chartRefs`, `tableRefs`, `diagramRefs`, `correctionRefs`). Article IDs are stable, lowercase, hyphenated and globally unique.
- Required level-2 sections: `## 出典` for every article, and `## 限界・不確実性` for `major` and `notable` articles. Everything else is up to the article, guided by "Understanding first" and "Research depth".
- Put a resolvable citation such as `[S1]` directly after every number and every important claim. Every cited ID must exist in `Sources.json` and in the article's `sourceIds`.
- No raw HTML, scripts, iframes, MDX, or `javascript:`/`data:`/`http:` links. Allowed link targets: `https://` URLs, `#anchors`, `article:<id>`, `issue:<id>` and images under `Assets/`. The only brace syntax is the figure directive below.
- State uncertainty. Mark facts and speculation differently. Never present a source that could not be opened as read; set `accessStatus` honestly.

## Figures

Figures serve understanding, not decoration. Make them for structure, process and differences even when there are no numbers.

- Diagrams (`Diagrams/*.json`, `Schemas/V2/Diagram.schema.json`): `flowchart`, `architecture`, `beforeAfter`, `timeline`, `statCards`. Charts (`bar`, `line`, `scatter`) and tables (comparison tables, with optional column `format`) as before. All are declarative JSON: no code, URLs, HTML or Vega code.
- Every figure has a title, description, alternative text and `sourceIds`. A diagram declares `nature`: `measured`, `reported` (both need sources), `illustrative` (an invented example input or output, never data) or `conceptual` (a schematic explanation). Illustrative and conceptual figures are labeled as such on the site; never present them as measurements. `statCards` must be `measured` or `reported`.
- Never invent values. Missing values are `null`. One metric per chart. Distinguish reported values from computed ones (`valueOrigin`). A table shared with a chart is stored once and referenced with `tableRef`.
- Place a figure right after the text it explains with a directive alone on its line: `{{chart:ID}}`, `{{table:ID}}` or `{{diagram:ID}}`. Every placed figure must be listed in the article's `chartRefs`, `tableRefs` or `diagramRefs`. Listed figures without a directive appear after the body.
- Photos and figures from other works need a license check and a record in `Assets/Rights.json`; if the license is unclear, do not use the image.

## Output and publication

- The working draft stays private until it passes review. Do not write to the public repository during research.
- Real content never has `fixture: true`, and never uses placeholder hosts (`example.com` etc.). Fixtures live only in `Tests/Fixtures/`.
- Run `pnpm exec tsx Scripts/SealReview.ts <issue directory>` after the final independent review, then `pnpm validate`. A passing issue is published by `Scripts/Publish.ts` or the connector procedure as one commit `news: publish daily YYYY-MM-DD`. See `Editorial/Review.md` for the gate and `Editorial/Corrections.md` for later changes.
- If quality is not reached in time, do not commit. Record the reason privately. Important missed items go into the next issue (as a normal article or a `corrections[]` supplement); do not add extra news commits.
