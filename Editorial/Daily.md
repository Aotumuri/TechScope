# Daily Edition Rules

Rules for every agent that researches, writes or reviews a TechScope daily issue (Claude, Muse, Codex or any other editing agent; all are bound equally). English only. Articles are written in Japanese; technical terms and original titles of papers and documents carry the English form alongside.

New issues use schema version 2 (`Schemas/V2/`, `schemaVersion: 2` in every JSON file). Issues published as version 1 stay valid and are never rewritten. `Docs/ContentFormat.md` is the field-level reference.

**Rules revision.** `Metadata.json` `rulesRevision` (integer, default 1 when absent) states which editorial rules revision an issue was written under. Every new issue sets `rulesRevision: 2`. The rules marked "(revision 2)" below are enforced by `pnpm validate` only for issues with `rulesRevision >= 2`; already published issues have none and stay valid. The prose rules bind every agent regardless of the validator.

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
- Never conclude "announced on JST date D" only because the US date is D-1 (or because a post is dated D in some other zone). Establish the time from timestamped publication data, an official API, page metadata, or another reliable timestamped source, and record how in the article's `timeBasis` (`kind`: `official-api`, `page-metadata`, `timestamped-publication`, `secondary-report`, `date-only-inference`, `unknown`; optional `note`). `timeBasis` is required for `major` and `notable` articles (revision 2). If the time cannot be determined, use `datePrecision` `date` or `unknown`, set `timeBasis.kind` to `date-only-inference` or `unknown`, and write the uncertainty into `timeBasis.note` and into the article's limits section; `datetime` precision is not allowed with those kinds (revision 2).
- If research started before the period ended, re-check the sources after the period ended and record the time of that last re-check in `Metadata.json` `finalCheckedAt` (offset date-time, not before `periodEndExclusive`, not after `preparedAt`; required in revision 2). Anything that appeared before that moment is covered; later items go to the next issue.
- The 07:00 JST publication target is a service-level objective and is not the publication time. `scheduledAt` is the target; the actual time is `publishedAt` (set at build time). Never write the target as if it were the actual time.
- Keep three more times apart in every report and record: the publication target (07:00 JST), the push time, and the successful deploy time. Also keep the announcement time apart from the time a news outlet reported it.
- Prefer new public releases and significant updates of the previous day. If a past event is first reported inside the period, say so in the article and set `firstReportedLate`.

## Coverage and selection

- One cross-field research run per issue. Deduplicate against the previous issue and against the same event reported twice.
- Every run investigates AI and machine learning, computer science, software and OSS, semiconductors, hardware, security, networking and related industry. Do not let one field dominate by default; watch for field, region and vendor bias and look outside the usual sources.
- Keep investigating the less glamorous fields continuously, even when the day's headlines are about products: computer science fundamentals and theory, important papers (arXiv, conference proceedings), networking and protocols (IETF, RFCs), programming languages and compilers, databases, operating systems, in addition to AI, software, security and semiconductors. Select by technical importance, not by the size of the announcement or the fame of the company. There are no per-field quotas: a field is simply absent when nothing important happened, but the run must have looked.
- Keep a private working record outside this repository for every run: per field, the candidates found, and for each candidate whether it was adopted or rejected and why. Distinguish "not investigated" from "investigated, nothing worth publishing". Never write this record into `Content/`. The private candidate and adoption log is itself an object of independent review: give the reviewers (at least the reader/coverage reviewer) a pointer to it or a summary of it, check that the log stays private, and describe it in `Review.json` `privateRecordNote` without paths or URLs.
- No per-field article counts and no target total. A field with no important news is simply absent. `importance` is `major`, `notable` or `brief`.
- Importance is judged by novelty, practical usefulness, breadth of impact, technical significance and strength of evidence, not by fame or buzz. Distinguish claims in press releases from demonstrated results. Do not confuse a first report with a follow-up, or a plan with an implementation.

## Understanding first

A `major` article lets the reader answer the questions below. They are a comprehension checklist for the writer and the reviewers, not a list of mandatory headings (no fixed template, no forced equal length):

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

### Structure

- Do not make every question its own heading. Merge questions that are answered by the same passage. Avoid: repeating the same content in several sections; headings filled with generalities; the vendor's numbers repeated in several sections; splitting the text into more fragments than needed.
- Keep fact, vendor claim, independent evaluation and TechScope analysis distinguishable. Besides the labeled sections (`claimKinds`), a paragraph or list item may start with an exact inline label: `【発表元の主張】`, `【独立評価】`, `【TechScopeの考察】` (they map to `vendor-claim`, `independent-verification`, `analysis`). A declared claim kind is satisfied by its section heading or by at least one inline label of that kind. In revision 2 an inline label whose kind is not declared in `claimKinds` is an error. Plain facts need no label.

### Language

- Write natural Japanese and stay technically accurate. A reader must understand what happened from the headings plus the `summary` alone, even outside the subfield.
- A heading states the concrete phenomenon or the change in use ("…が使えるようになった", "…の脆弱性が修正された"), not only a product name plus jargon. Bad example: a heading made only of a product name and technical terms, as in the MuJoCo article. Explain the term in the body at its first use; the glossary supplements the body and never replaces it.

### What readers need, by article type

Pick the information the reader actually needs; do not force the same sections on every article.

- Model release: how to use it, license, required compute, API, price.
- Software update: new features, supported environments, compatibility, migration notes.
- Security: affected products and versions, official fix or mitigation, priority of action.
- Research: difference from prior work, experimental conditions, what the result means, open problems.
- Acquisition: effect on existing users, license or service changes, confirmed facts versus future plans.

## Research depth

For `major` (and when useful `notable`) items go beyond the official announcement. Research as needed:

- The provider of any metric and the source data of the evaluation (for example, the model pages of an evaluation service rather than only the vendor's chart). Example of the depth expected: for a model release such as Gemini Decision 2, read the vendor announcement and also the evaluation source pages (https://artificialanalysis.ai/decision-models/gemini-decision-2 and https://artificialanalysis.ai/decision-models/glide-v1-3) to explain the trade-off between performance, speed and cost. Report only what those pages actually show; never invent or estimate numbers.
- Existing and competing technology; papers and technical documents; independent evaluations; rebuttals and criticism; the real conditions of use (license, price, hardware, availability).
- Keep three kinds of content apart and label them: the vendor's claims, independent verification, and TechScope's own analysis. Use front matter `claimKinds` (any of `vendor-claim`, `independent-verification`, `analysis`) and give each declared kind its level-2 section: `## 発表元の主張`, `## 独立した検証・反証`, `## TechScopeの考察`. A `major` article must declare `analysis`, and should declare `independent-verification`; if none was found, say in the limits section that no independent verification exists yet.
- Independent evaluations: go to the evaluator's own model and benchmark pages, its methodology and raw data; do not stop at the vendor's quotation or at press coverage. Record the sample size, the scoring method (including any LLM judge), the uncertainty (confidence interval or ±), cost and duration, as far as the evaluator publishes them. Never claim a statistically significant difference from a rank or a score gap alone. If the evaluation is known only through the vendor or the press, say so explicitly in the article ("quoted via the vendor; the evaluator's page was not read"). Example of the depth expected (Vals AI, Legal Research Bench): https://www.vals.ai/models/perplexity_hydra-1-flash , https://www.vals.ai/models/zai_glm-5.3-flash and https://www.vals.ai/benchmarks/legal_research show scores with ± values, rank, test-set size, cost and duration. A claim such as "no error margin is published" must be verified on the evaluator's page, with the retrieval time recorded, and phrased "as of retrieval (date and time)"; whether the page showed the same at the time of publication usually cannot be known later, so do not assert it.
- When a primary source cannot be fetched (access error, bot challenge, paywall, rate limit), do not finish a major article from secondary reporting alone. Try the ladder: official blog, model card, technical report, paper (arXiv, proceedings), official repository, documentation, other official channels (release notes, official social posts, talks). Never bypass bot protection, paywalls or rate limits; state the limitation in the article and set `accessStatus` honestly. If the primary source becomes readable later and adds something important, supplement it in the next issue with a `corrections[]` entry of kind `supplement`. Example: the pi.website π1 post (https://www.pi.website/blog/pi1) explains how earlier approaches adapt a vision-language model to robot control while π1 builds actions into pretraining; when it was blocked, the model card, paper, official repository and other official posts were the ladder to climb, and the gap should have been disclosed.
- Never rank results whose comparison conditions (evaluation set, version, hardware, unit, date) differ. Present them side by side with their conditions, or leave them unranked.

## Following the primary source

A press release is a pointer, not the end of research. For every `major` article (and `notable` when useful), list the official links in the announcement and the pages those link to, and follow every one that bears on a main claim: technical blog, model card, technical report, paper body, evaluation method and data, official documentation, official repository, license and terms of use.

- Record each followed link in `Sources.json` (or note in the private record why it was not followed). A reachable linked document that was not read is a miss, not an "undisclosed" item.
- Write "not disclosed" or "not confirmed" only after the vendor's linked documents and model pages were read. Phrase it "in the documents read (retrieval time)", never as a fact about the vendor.
- Typical items such a document settles: parameter counts including active parameters, context length, evaluation conditions (versions, effort or reasoning settings, harness, measurement date, comparison models), known weaknesses the vendor itself reports, serving or inference requirements, license.
- Newsletter and summary versions of a study are not the study: read the full report and its methodology before describing the method.
- Independent review has an explicit check for this: "was a primary document linked from the announcement left unread?"

## Reading a metric

Before printing a value, find out what it measures and write the definition once (glossary or body). Keep these apart and say which one a number is:

- Correct rate vs error rate; share of all samples vs a conditional share (state the denominator; a rate over only the non-correct answers is not the error rate over all questions). Example: Artificial Analysis defines the AA-Omniscience hallucination rate as incorrect / (incorrect + partial + not attempted); an 18% rate is not "18% of all questions answered wrongly".
- Absolute vs relative values; reported vs TechScope-computed values (label computed ones and show the arithmetic basis); metric or benchmark versions; reasoning effort, harness and tool settings; min-max normalized or rank-based scores vs raw scores.
- Correlation vs causation. Two changes seen together (cheaper inference and a higher error rate) are not a cause and an effect unless a source shows it. Say "observed together" and name the unmeasured alternatives.
- Statistical vs practical difference: no significance from a gap, and no "practical" claim without a use and a threshold.

## Research articles

For papers, reports and benchmarks, the method matters as much as the result. As far as the importance justifies, cover: the research question; the difference from prior work; the method (the measuring instrument itself, for example how a similarity score is computed); the experimental design (datasets, prompts, sample sizes, controls); the evaluation targets; the main result; what the result supports; and what it does not support. These are not fixed headings.

- A measurement is not what it is used to infer. Similarity of outputs is not proof of distillation; a benchmark gain is not proof of a method's effect. State the inference chain and its weakest link, and keep related articles consistent with it (for example, say "output similarity was measured", not "traces of distillation were detected").

## High-stakes claims (law, regulation, named companies)

Reports of illegal conduct, export controls, administrative actions, sanctions or court matters need stricter sourcing than other news.

- Prefer the government or regulator's own document (Federal Register or its public inspection copy, official gazettes, agency pages) and the party's own statement. A newspaper report is a pointer to those, not a substitute.
- Separate: effective date vs publication date (they can differ, and a public-inspection copy has a scheduled publication date); the exact legal names of the entities as written in the document (not "related companies" unless the document says so); the scope (license requirement, review policy, what is not covered); what the government determined vs what a court established vs what the party says.
- If the primary text cannot be read at publication, say so and add it as a `supplement` as soon as it can be read, naming the new document and its retrieval time (see `Editorial/Corrections.md`).

## Analysis quality

- "Important" or "worth watching" needs the reason: what changes for whom, compared with what.
- Do not write a strong judgement without a stated basis. "Reached a practical level" must say for which use, by which measure and against which requirement; a large improvement on a benchmark is not sufficiency for operation.
- Keep four voices apart: the vendor's claim, independent evaluation, third-party reporting or criticism, and TechScope's analysis. Press coverage or a critical post is not an independent experimental verification and must not be called one.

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
- Figure quality checklist (reviewers check it; the number of figures is not a metric, contribution to understanding is):
  - Parallel processes are not drawn as one serial flowchart.
  - Two-way exchange is not drawn as one-way arrows: set `bidirectional: true` on the edge (flowchart and architecture). Example: several peers and a shared message board exchanging information in both directions.
  - The novelty or characteristic of the technology is visible in the figure, not just a generic pipeline. Example: a Before/After against the earlier training or processing method.
  - Nested or included quantities are not listed as independent numbers. In `statCards` give cards an `id` and mark an included card with `partOf` (the id of the containing card). Example: earlier investment, additional investment, and the factory-construction cost that is part of the additional investment.
  - A figure does not merely repeat the adjacent text.
  - Use the existing figure forms where they suffice; do not add new packages or schema fields for their own sake.
  - A model-update article first organizes what the reader chooses by: old vs new performance, weaknesses and regressions, cost (price and cost per task), and conditions of use (license, availability, hardware). A table of evaluation versions alone does not let the reader choose a model.
  - A concept diagram shows what goes in, what changes and what comes out, not a list of technical terms.
- Never invent values. Missing values are `null`. One metric per chart. Distinguish reported values from computed ones (`valueOrigin`). A table shared with a chart is stored once and referenced with `tableRef`.
- Place a figure right after the text it explains with a directive alone on its line: `{{chart:ID}}`, `{{table:ID}}` or `{{diagram:ID}}`. Every placed figure must be listed in the article's `chartRefs`, `tableRefs` or `diagramRefs`. Listed figures without a directive appear after the body.
- Photos and figures from other works need a license check and a record in `Assets/Rights.json`; if the license is unclear, do not use the image.

## Output and publication

- The working draft stays private until it passes review. Do not write to the public repository during research.
- Real content never has `fixture: true`, and never uses placeholder hosts (`example.com` etc.). Fixtures live only in `Tests/Fixtures/`.
- Set `rulesRevision: 2` and `finalCheckedAt` in `Metadata.json`; the review record needs the counts and comprehension checks described in `Editorial/Review.md`.
- Run `pnpm exec tsx Scripts/SealReview.ts <issue directory>` after the final independent review, then `pnpm validate`. A passing issue is published by `Scripts/Publish.ts` or the connector procedure as one commit `news: publish daily YYYY-MM-DD`. See `Editorial/Review.md` for the gate and `Editorial/Corrections.md` for later changes.
- If quality is not reached in time, do not commit. Record the reason privately. Important missed items go into the next issue (as a normal article or a `corrections[]` supplement); do not add extra news commits.
