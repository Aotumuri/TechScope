# Weekly Edition Rules

Rules for the TechScope weekly issue. English only; articles are Japanese. Binding for every editing agent (Claude, Muse, Codex, others). The purpose, reader, research depth, figure and review rules of `Editorial/Daily.md` and `Editorial/Review.md` apply unchanged; new issues use schema version 2.

## Scope and time

- The target period is the previous ISO week: `[Monday 00:00, next Monday 00:00)` in `Asia/Tokyo`, with explicit `+09:00` offsets. Mind ISO year boundaries (for example 2026-12-28 to 2027-01-03 is `2026-W53`).
- Issue ID: `weekly-YYYY-Www`. The directory is `Content/Weekly/YYYY/Www/`.
- Target publication is Monday 07:00 JST. On Mondays both a daily issue (previous day) and a weekly issue (previous week) are published, daily first, as separate commits. One failing does not block the other. The weekly fixes `dailyRefs` and `missingDailyDates` only after the Sunday daily is on `main` or reported as held (or 08:00 JST has passed).

## Independence

- The weekly issue is not a copy of the dailies. Run an independent research pass from primary sources; do not start from the daily article list.
- Re-evaluate the dailies of the week: look for important items that were missed, counter-evidence, corrections, and relations between several developments.
- Include: important items, technical analysis, a summary by field, and "next week's watch points". Predictions must be labelled as predictions and kept apart from facts.
- Cover every field (AI/ML, computer science fundamentals and papers, software/OSS, programming languages, semiconductors, hardware, security, networking) in the independent pass and keep the private candidate and adopt/reject record per field, as for dailies (that record is reviewed independently, see `Editorial/Review.md`). Choose by technical importance, not by scale or fame. Do not force a count per field.
- Set `rulesRevision: 2` and `finalCheckedAt` (the last re-check after the week ended) as for dailies, record `timeBasis` for major and notable articles, and apply the research-depth, structure, language, figure and reader-need rules of `Editorial/Daily.md` unchanged. If a primary source that was blocked during the week became readable, say what it adds.
- Extract the technical trends shared by several items of the week and explain, per trend: the background, how each company or project approaches it, what differs, and the unsolved technical problems. A weekly article that only restates dailies in order is not acceptable.
- Look below the models too: benchmarks and evaluation methods, training methods, programming languages and compilers, compute infrastructure and the other technologies that make the products possible.
- Weekly articles add understanding: connect developments, explain what changed over the week and why, and use figures (timelines, comparison tables, before/after) where they help.

## References to dailies

- `dailyRefs` lists daily issues of the week that the weekly issue references; each must exist in `Content/Daily/`.
- Every day of the week without a daily issue goes into `missingDailyDates` so the gap is explicit. The weekly issue fills such gaps through its own research and says so.
- `relatedArticleIds` may point to articles of daily issues; every ID must resolve.

## Format

- Same file layout (including `Diagrams/`), article sections, citation, figure directive, chart, table and Markdown rules as `Editorial/Daily.md`. Article IDs are globally unique across all issues.
- A weekly issue may carry `corrections[]` (minor or supplement) for articles of its dailies or earlier issues; see `Editorial/Corrections.md`.
- Publication commit message: `news: publish weekly YYYY-Www`.
