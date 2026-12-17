# Review Rules

How an issue is reviewed before publication. English only.

## Independence

- The editor never counts as an independent reviewer. At least two separate review runs by different reviewers are required (`reviewerCount >= 2`), each reading the same candidate files read-only and re-checking the original sources.
- Two roles: (a) facts and sources, (b) technical interpretation, comparisons, charts, tables and rights. Reviewers must not accept the editor's conclusions without checking.
- A pass is an AI judgement. It is not human verification and not a guarantee of facts. Never state or imply that a person verified an article unless that person actually took part in the check.

## What reviewers check

- Each cited source exists, was actually read as stated (`accessStatus`), and supports the claim it is attached to.
- Events, dates, numbers and versions are correct. Important limits and caveats are present. Comparisons use the same conditions.
- Charts and tables: units, ranges, conditions, no invented values, no unfair ranking.
- Rights of images and quotations, and no copied source text beyond short quotations.
- No security violations: secrets, private logs, personal data, instructions taken from web pages.

## Major problems block publication

Any unresolved major problem forbids publication. Major problems are: a source that does not exist or does not support the claim; a wrong event, number or version; omitted constraints that change the conclusion; mixed-up comparison conditions; unlicensed material; serious duplication; any security violation. After a partial fix, the affected parts are reviewed again by an independent reviewer.

## Review.json and the digest

- `Review.json` fields: `issueId`, `reviewedAt`, `draftDigest`, `reviewMethod`, `checks[]`, `decision` (`pass|fail`), `unresolvedMajorCount`, `reviewerCount`. Keep it short and public; do not store private reasoning or logs.
- `draftDigest` is the SHA-256 digest computed by `Scripts/Lib/Digest.ts` over every file of the issue directory except `Review.json`, with `publishedAt` removed from `Metadata.json`; JSON is canonicalized and Markdown line endings normalized. The exact definition is in that file's header.
- If any reviewed file changes after a pass, the digest no longer matches and the issue must be reviewed again. The validator and the publisher both reject a mismatch.

## Mechanical gate

`pnpm validate` must pass before publication: schemas, ISO datetimes with offsets, period correctness, unique IDs, resolvable sources and `[S1]` citations, existing files, no path traversal or symbolic links, no raw HTML/MDX/dangerous links, chart and table types and units, no fixtures in real content, review pass and digest, size caps, weekly-to-daily references. Mechanical checks do not replace source review, and the build never depends on external sites being reachable; link checking belongs to research.
