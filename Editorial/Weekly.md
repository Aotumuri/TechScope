# Weekly Edition Rules

Rules for the TechScope weekly issue. English only; articles are Japanese.

## Scope and time

- The target period is the previous ISO week: `[Monday 00:00, next Monday 00:00)` in `Asia/Tokyo`, with explicit `+09:00` offsets. Mind ISO year boundaries (for example 2026-12-28 to 2027-01-03 is `2026-W53`).
- Issue ID: `weekly-YYYY-Www`. The directory is `Content/Weekly/YYYY/Www/`.
- Target publication is Monday 07:00 JST. On Mondays both a daily issue (previous day) and a weekly issue (previous week) are published, daily first, as separate commits. One failing does not block the other.

## Independence

- The weekly issue is not a copy of the dailies. Run an independent research pass from primary sources; do not start from the daily article list.
- Re-evaluate the dailies of the week: look for important items that were missed, counter-evidence, corrections, and relations between several developments.
- Include: important items, technical analysis, a summary by field, and "next week's watch points". Predictions must be labelled as predictions and kept apart from facts.

## References to dailies

- `dailyRefs` lists daily issues of the week that the weekly issue references; each must exist in `Content/Daily/`.
- Every day of the week without a daily issue goes into `missingDailyDates` so the gap is explicit. The weekly issue fills such gaps through its own research and says so.
- `relatedArticleIds` may point to articles of daily issues; every ID must resolve.

## Format

- Same file layout, article sections, citation, chart, table and Markdown rules as `Editorial/Daily.md`. Article IDs are globally unique across all issues.
- Publication commit message: `news: publish weekly YYYY-Www`.
