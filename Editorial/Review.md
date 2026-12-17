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

Reader review (mandatory). Check, and give grounded findings for each:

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

- Every reviewer returns concrete improvement points: `target` (article, figure or file), `severity` (`major` or `minor`), `finding`, `suggestion`, and whether it was `addressed`. A bare pass or fail is not a review.
- Major articles that fail the criteria are revised and reviewed again by an independent run. Every `major` improvement point must be addressed before publication.
- Optional Japanese display strings (`summaryJa`, `findingJa`, `suggestionJa`, `nameJa`, `noteJa`) let the site show review information in Japanese. Write them for Japanese articles.

## Major problems block publication

Unchanged and not relaxed: any unresolved major problem forbids publication. Major problems are: a source that does not exist or does not support the claim; a wrong event, number or version; omitted constraints that change the conclusion; mixed-up comparison conditions; unlicensed material; serious duplication; any security violation. A reader-review `major` point (for example a main article that cannot be understood) also blocks until addressed. After a partial fix, the affected parts are reviewed again by an independent reviewer.

## Review.json and the digest

- Version 2 fields: `schemaVersion`, `issueId`, `reviewedAt`, `draftDigest`, `reviewMethod`, `summaryJa` (optional), `checks[]`, `decision` (`pass|fail`), `unresolvedMajorCount`, `reviewerCount`, `reviewRoles[]` (`role`, `reviewerRunId` optional, `decision`, `majorCount`, `summaryJa`, `improvementPoints[]`). Keep it short and public; do not store private reasoning or logs.
- Pass conditions the validator enforces: decision `pass`; all three roles present exactly once and passing; each `reviewerRunId` (if given) used by one role only; `reviewerCount >= 3`; `unresolvedMajorCount` equals the number of unaddressed major points and is 0; `majorCount` of a role equals its number of major points; every check passes.
- `draftDigest` is the SHA-256 digest computed by `Scripts/Lib/Digest.ts` over every file of the issue directory (including `Diagrams/`) except `Review.json`, with `publishedAt` removed from `Metadata.json`; JSON is canonicalized and Markdown line endings normalized. After the last independent review run `pnpm exec tsx Scripts/SealReview.ts <issue directory>` to write the digest, then `pnpm validate`.
- If any reviewed file changes after a pass, the digest no longer matches and the issue must be reviewed again. The validator and the publisher both reject a mismatch.

## Mechanical gate

`pnpm validate` must pass before publication: schemas of the issue's version, ISO datetimes with offsets, period correctness, unique IDs, resolvable sources and `[S1]` citations, figure directives (each resolves to an existing figure of the issue and is listed in the article's refs), diagram structure (edges resolve, no URLs or HTML), correction targets, existing files, no path traversal or symbolic links, no raw HTML/MDX/dangerous links, chart, table and diagram types and units, no fixtures in real content, review roles, pass and digest, size caps, weekly-to-daily references. Mechanical checks do not replace source review, and the build never depends on external sites being reachable; link checking belongs to research.
