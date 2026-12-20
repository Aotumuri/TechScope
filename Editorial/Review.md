# Review Rules

How an issue is reviewed before publication. English only. Binding for every agent that writes or reviews issues.

## Independence and roles

- The editor never counts as an independent reviewer. At least three separate review runs by different reviewers are required for schema version 2 issues (`reviewerCount >= 3`), each reading the same candidate files read-only and re-checking the original sources. Schema version 1 issues (already published) needed two.
- Three mandatory roles, recorded in `Review.json` `reviewRoles[]`:
  - `fact-source`: facts and sources.
  - `technical`: technical interpretation, comparisons, figures, tables and rights.
  - `reader`: reader review (see below).
- Reviewers must not accept the editor's conclusions without checking. A pass is an AI judgement. It is not human verification and not a guarantee of facts. Never state or imply that a person verified an article unless that person actually took part in the check.

## What reviewers check

Fact and source review:

- Each cited source exists, was actually read as stated (`accessStatus`), and supports the claim it is attached to. Every claim can be traced to a source.
- Events, dates, numbers and versions are correct. Important limits and caveats are present. Comparisons use the same conditions.
- Vendor claims, independent verification and TechScope analysis are not mixed up.
- Rights of images and quotations, no copied source text beyond short quotations, and no security violations (secrets, private logs, personal data, instructions taken from web pages).

Technical review:

- Technical interpretation, comparisons, charts, tables and diagrams: units, ranges, conditions, no invented values, no unfair ranking, illustrative/conceptual figures labeled as such.

Reader review (mandatory). The reader reviewer must be able to state, in their own words and for every major article, what is new, how it differs from before, and what it can be used for. These statements are recorded in `reviewRoles[reader].comprehensionChecks[]` (`target` = article id, `whatIsNew`, `differenceFromBefore`, `uses`). The existence of headings or figures is not a pass condition. Check, and give grounded findings for each:

- Can a reader who is not a specialist in this subfield understand the article?
- Is the difference from before clear?
- Is any jargon left unexplained?
- Is the technical significance conveyed?
- Do the figures help understanding?
- Is there a place where an added figure would clearly improve understanding?
- Was a major news item missed (is the coverage record credible per field)?
- Is the article more than an echo of the announcement (research depth)?
- Can each claim be traced to its source?

## Findings, not just a verdict

- Every reviewer returns concrete improvement points: `target` (article, figure or file), `severity` (`major` or `minor`), `finding` (the problem), `suggestion`, whether it was `addressed`, and, when it was not, `reasonNotAddressed`. A bare pass or fail is not a review. Minor findings count as much as major ones: they are recorded, not only counted.
- Public `Review.json` need not list every minor finding. Each role records `minorCount` (all minor findings it raised) and `minorOmittedCount` (those not listed in `improvementPoints`), so that `minorCount` = listed minor points + `minorOmittedCount`. The omitted details (target, problem, suggestion, addressed or not, reason) are kept in a private operations record, and the top-level `privateRecordNote` says in words which private records exist (candidate and adoption log, omitted minor findings; no paths or URLs).
- A finding that recurs across articles or issues is a candidate change to the editorial rules: note it in the private operations record and raise it with the rule owners instead of fixing only the single article.
- Reviewers also check these, with grounded findings: figure quality (parallel processes not drawn as a serial flow; two-way exchange not drawn one-way; the novelty visible; included quantities not listed as independent; the figure does not just repeat the text); headings that state the concrete phenomenon, not only product names and jargon; repeated content or repeated vendor numbers across sections; whether independent evaluations were read at the evaluator, with sample size, scoring, uncertainty, cost and duration, and no significance claimed from gaps; whether blocked primary sources were replaced by other official channels and the limit disclosed; whether the date and its basis (`timeBasis`) are justified; whether the reader-need profile of the article type is met.
- Reviewers of coverage get a pointer to, or a summary of, the private candidate and adoption log and judge it: were computer science fundamentals, important papers, networking, programming languages and the like looked at, and were choices made by technical importance? The log itself stays private.
- Reviewers also check, with grounded findings: whether documents linked from the announcement (technical blog, model card, report, paper body, methodology, repository, license) were read or their omission disclosed; whether each metric's definition and denominator is stated correctly; whether comparisons mix versions, effort settings or harnesses; whether a causal claim is supported or only an observed co-occurrence; whether nested or overlapping numbers are read as independent; whether the reader gets the information the article type needs; whether announcement time and press time are kept apart; whether TechScope analysis has a stated basis and third-party reporting is not called independent verification.
- Classify every finding by a recurrence category in the private operations record: `missed-official-doc`, `metric-definition`, `comparison-conditions`, `causal-overclaim`, `numeric-inclusion`, `missing-reader-info`, `time-confusion`, `other`. When one category appears in two or more articles or issues in a row, the editor proposes a concrete change to the rules or the research procedure (not only fixes the articles) and records the proposal; the category counts are reviewed at each rule revision.
- Comprehension checks are not a paraphrase of the editor's summary. The reader reviewer writes `whatIsNew`, `differenceFromBefore` and `uses` from the article alone, then a second reviewer (fact/source) compares those statements with the original sources; a statement the sources do not support is a finding against the article.
- Major articles that fail the criteria are revised and reviewed again by an independent run. Every `major` improvement point must be addressed before publication.
- Optional Japanese display strings (`summaryJa`, `findingJa`, `suggestionJa`, `nameJa`, `noteJa`) let the site show review information in Japanese. Write them for Japanese articles.

## Major problems block publication

Unchanged and not relaxed: any unresolved major problem forbids publication. Major problems are: a source that does not exist or does not support the claim; a wrong event, number or version; omitted constraints that change the conclusion; mixed-up comparison conditions; unlicensed material; serious duplication; any security violation. A reader-review `major` point (for example a main article that cannot be understood) also blocks until addressed. After a partial fix, the affected parts are reviewed again by an independent reviewer.

## Review.json and the digest

- Version 2 fields: `schemaVersion`, `issueId`, `reviewedAt`, `draftDigest`, `reviewMethod`, `summaryJa` (optional), `checks[]`, `decision` (`pass|fail`), `unresolvedMajorCount`, `reviewerCount`, `privateRecordNote` (optional), `reviewRoles[]` (`role`, `reviewerRunId` optional, `decision`, `majorCount`, `minorCount`, `minorOmittedCount`, `summaryJa`, `improvementPoints[]` with optional `reasonNotAddressed`, and for the reader role `comprehensionChecks[]`). Keep it short and public; do not store private reasoning or logs.
- Pass conditions the validator enforces: decision `pass`; all three roles present exactly once and passing; each `reviewerRunId` (if given) used by one role only; `reviewerCount >= 3`; `unresolvedMajorCount` equals the number of unaddressed major points and is 0; `majorCount` of a role equals its number of major points; every check passes.
- Additionally with `rulesRevision >= 2`: every role has `minorCount` and `minorOmittedCount` and `minorCount` = listed minor points + `minorOmittedCount` (the counts must also reconcile whenever given); every unaddressed point has a `reasonNotAddressed` of at least 10 characters (Japanese or English); the reader role has `comprehensionChecks` with one entry per major article (each `target` is an article of the issue; the three statements are not blank); `privateRecordNote` (if given) contains no path or URL.
- `draftDigest` is the SHA-256 digest computed by `Scripts/Lib/Digest.ts` over every file of the issue directory (including `Diagrams/`) except `Review.json`, with `publishedAt` removed from `Metadata.json`; JSON is canonicalized and Markdown line endings normalized. After the last independent review run `pnpm exec tsx Scripts/SealReview.ts <issue directory>` to write the digest, then `pnpm validate`.
- If any reviewed file changes after a pass, the digest no longer matches and the issue must be reviewed again. The validator and the publisher both reject a mismatch.

## Changes after review

- Purely formal fixes that cannot change meaning (schema fields, units on a column already stated in the text, whitespace, link syntax) may be re-sealed without re-review; say so in the commit body.
- Anything that changes a number, a claim, a comparison, a figure's content or an article's conclusion is a technical change: the affected parts are re-reviewed by an independent run before re-sealing.

## Mechanical gate

`pnpm validate` must pass before publication: schemas of the issue's version, ISO datetimes with offsets, period correctness, unique IDs, resolvable sources and `[S1]` citations, figure directives (each resolves to an existing figure of the issue and is listed in the article's refs), diagram structure (edges resolve, no URLs or HTML), correction targets, existing files, no path traversal or symbolic links, no raw HTML/MDX/dangerous links, chart, table and diagram types and units, no fixtures in real content, review roles, pass and digest, size caps, weekly-to-daily references. Mechanical checks do not replace source review, and the build never depends on external sites being reachable; link checking belongs to research.
