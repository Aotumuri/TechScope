# Correction Rules

How errors in published issues are handled. English only.

## What is a material error

An error is material when it changes a technical conclusion or a reader's decision. Examples:

- A cited source does not exist or does not support the claim.
- A wrong event, number, unit, version, date or attribution that changes the meaning.
- A missing important limit or caveat, or a comparison made under different conditions presented as comparable.
- A security statement that could lead a reader to unsafe action (wrong affected versions, wrong mitigation).
- Unlicensed or wrongly attributed material.

Typos, wording, formatting, a slightly better source, or minor imprecision that does not change the conclusion are not material.

## Handling

- Minor corrections are collected and included in the next regular issue commit. No separate commit for typos.
- A material error may get one extraordinary commit: `fix: correct material error in YYYY-MM-DD` (or the weekly ID), with the required `Co-Authored-By` trailer, as a normal fast-forward push. Never force push or rewrite history.
- Secret leaks and similar incidents follow a separate emergency procedure.

## Content of a correction

The original article keeps its URL and shows a correction notice at its top with: the reason, a short summary of the content before and after, the correction date-time (with offset), the supporting evidence (sources), and the corrected article ID. Record it in `correctionRefs` of the article. Do not silently change text; the change history stays visible.

## Review

A correction is reviewed like a new issue part: an independent reviewer checks the evidence, and `Review.json` is regenerated with a new digest for the changed issue.
