# Correction Rules

How errors in published issues are handled. English only. Binding for every editing agent.

## What is a material error

An error is material when it changes a technical conclusion or a reader's decision. Examples:

- A cited source does not exist or does not support the claim.
- A wrong event, number, unit, version, date or attribution that changes the meaning.
- A missing important limit or caveat, or a comparison made under different conditions presented as comparable.
- A security statement that could lead a reader to unsafe action (wrong affected versions, wrong mitigation).
- Unlicensed or wrongly attributed material.

Typos, wording, formatting, a slightly better source, or minor imprecision that does not change the conclusion are not material.

## Principles

- One commit per daily issue and one per weekly issue stays. A published issue's files are never edited for a minor correction.
- Publication commits are add-only (they only add the files of one new issue). Corrections therefore live in the next issue and point back to the past article.
- Only a material error may get an extraordinary commit.

## Minor corrections and supplements: `corrections[]` in the next issue

Minor corrections and supplements (new evidence, a follow-up that changes how an old article reads, a corrected unit that does not change the conclusion) are written into the Metadata of the next regular issue (schema version 2), not into the past issue:

```json
"corrections": [
  {
    "targetArticleId": "20261216-example",
    "kind": "minor",
    "date": "2026-12-18",
    "summary": "What changes, before and after, in short.",
    "reason": "Why it is corrected.",
    "sourceIds": ["S7"]
  }
]
```

- `kind` is `minor` (small correction) or `supplement` (new information added to an old article). `sourceIds` (at least one) must resolve in the new issue's `Sources.json`.
- `targetArticleId` must be an article of a past issue in the repository (the validator errors when it does not resolve on the whole content root; with `pnpm validate --partial` on a private draft directory it only warns, and CI checks it for real). It must not be an article of the same issue.
- The site computes backlinks at build time and shows a notice on the past article's page (reason, summary, date, link to the issue that carries it). The past issue's files, digest and review stay unchanged.
- The new issue should also say the correction in an article or in `Index.md` when readers benefit; `corrections[]` is the machine-readable record.

- A document that could not be read at publication and later becomes readable (a regulator's text, a vendor's linked technical blog, a study's full report) is added as a `supplement` that names the document, says it was obtained after the original issue, and gives the retrieval time. If the new document shows that the original sentence was wrong in a way that changes a conclusion, it is a material error instead.
- A statement of the form "not disclosed" that a later-read vendor document disproves is at least a `minor` correction; whether it is material depends on whether the missing item changes a reader's decision (for example an omitted weakness or a limit such as context length). The project owner decides in doubtful cases.

## Deciding between a supplement or minor correction and a material fix

Ask: would the corrected fact have changed what a reasonable reader decides or concludes? If yes, it is material (`fix:` commit). If the error is a likely-wrong statement of fact that does not change the reader's judgement, or if new evidence merely adds to the story, it goes into `corrections[]` of the next issue (`minor` for a wrong detail, `supplement` for new or newly readable information). Wording or comparison-only improvements (a clearer phrasing, a better comparison form, a nicer figure) never rewrite a published article; if they matter, an improved treatment appears in a later issue.

Worked example (a pattern, not a verdict on any real case): an article says an independent evaluator "publishes no error margin", and after publication the evaluator's page is found to show a ± value. The editor reads the page, records the retrieval time and compares. If the statement was wrong and the corrected fact would not change the reader's judgement of the result, add a `corrections[]` entry in the next issue (`minor`, or `supplement` if the new content adds the margin, sample size and cost) citing the evaluator's page. If the error leads to a different conclusion (for example the article ranked results or called a gap meaningful because of the missing margin), treat it as material and use the `fix:` commit. The project owner decides in doubtful cases. Whether the page showed the ± at the time of publication is often unknowable; say so instead of asserting it.

## Material errors: an extra fix commit

A material error may get one extraordinary commit: `fix: correct material error in <ID>` (the issue ID, for example `daily-2026-12-16`, or the weekly ID), with the required `Co-Authored-By` trailer, as a normal fast-forward push. It modifies only that issue. Never force push or rewrite history. CI (`pnpm check-commits`) allows `Content/` changes outside `news: publish` only in such commits.

- The original article keeps its URL and shows a correction notice at its top with: the reason, a short summary of the content before and after, the correction date-time (with offset), the supporting evidence (sources), and the corrected article ID. Record it in `correctionRefs` of the article. Do not silently change text; the change history stays visible.
- A correction is reviewed like a new issue part: an independent reviewer checks the evidence, and `Review.json` is regenerated with a new digest for the changed issue (`Scripts/SealReview.ts`).
- Secret leaks and similar incidents follow a separate emergency procedure.

## Repairing an issue whose publication failed

After pushing a new issue, the editor watches `Verify` and `Deploy` to completion and reads the failed job's log. If the push fails `Verify` or `Deploy` (for example a validation error), the issue never went live and nothing was read by anyone. Do not add the issue again. Fix the existing issue with one commit `fix: repair failed publication of <ID>` (for example `fix: repair failed publication of daily-2026-12-18`), with the required `Co-Authored-By` trailer, as a normal fast-forward push; it may add or modify files of that issue only and must not delete files. CI (`pnpm check-commits`) enforces this scope. Rules:

- The editor makes the repair itself (at most 2 repair commits per issue; then it stops and reports). A transient Deploy failure is re-run, not repaired. If the cause is outside the issue's files (site code, another issue, CI config), do not repair; report instead.
- Use it only while the issue has not been successfully deployed. After a successful deploy, use the correction rules above instead.
- If the repair changes content (not just a formatting or schema field that the review already covered), the changed parts need independent re-review first; then re-seal with `pnpm exec tsx Scripts/SealReview.ts <issue directory>`. A pure schema/unit fix may be re-sealed without re-review, but say so in the commit body.
- Run the full pipeline before pushing (see `Docs/Operations.md`): the failure happened because a pre-push check was skipped or run on a stale clone.
