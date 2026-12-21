# CLAUDE.md

@.claude/Instructions/UserRequests.md

## Claude Notes

<!-- For humans: Claude records project knowledge below (the rule is in UserRequests.md §4). Keep only what Claude cannot infer from the code. Run /fill-claude-notes to draft it. HTML comments are stripped before Claude reads this file, so they cost no tokens. -->

### Commands

- Schemas: `Metadata.json` `schemaVersion` selects `Schemas/V1` (first published issue, frozen) or `Schemas/V2` (new issues). `pnpm validate --content <dir> --partial` checks a private single-issue draft (unresolved correction targets only warn). Regenerate negative fixtures with `pnpm exec tsx Scripts/GenerateInvalidFixtures.ts` after changing the valid fixtures; re-seal a fixture issue with `pnpm exec tsx Scripts/SealReview.ts <dir>`.
- Commit scope: CI (`pnpm check-commits`) rejects `Content/` changes outside `news: publish` (add-only, one issue) and `fix: correct material error in <id>` commits.
- Pre-publish gate: `pnpm preflight <issueDir>` validates an issue merged into a copy of real `Content/` (must print `PREFLIGHT PASS`).
- Verify: `pnpm typecheck && pnpm test && pnpm validate`; build: `pnpm build` (real published content) and `pnpm build:fixtures` (fictional demo, `dist-fixtures/`).
- E2E: `pnpm test:e2e` (Playwright; builds the fixture site and an empty site from `Tests/EmptyContent` (never the real `Content/`, which holds published issues), serves them with `Tests/E2E/StaticServer.ts` under `/TechScope/`). One spec: `pnpm exec playwright test --project=desktop Tests/E2E/Search.spec.ts`. Needs Chromium: set `PW_CHROMIUM_EXECUTABLE` if Playwright's own build is not installed.
- Unit test one file: `pnpm vitest run Tests/Unit/SiteLib.test.ts`. Screenshots go to `SHOTS_DIR` (default `/tmp/shots`).
- Do not use `astro preview` in automation: Astro 7 daemonizes it; use `pnpm serve*`.

### Conventions

- Site code: `src/Lib` (pure logic, reuses `Scripts/Lib` loader/date/markdown checks), `src/Components` (Astro static, Vue islands), `src/I18n` (ja default, en; add every key to both), `src/pages` (Astro-mandated lowercase).
- All internal URLs via `src/Lib/Paths.ts` (`Href`, `AbsoluteUrl`); never write `/path` literals.
- Fixture content builds only with `TECHSCOPE_BUILD_FIXTURES=1`; `BuildSite` throws otherwise.

### Gotchas

- `astro check` does not support TypeScript 7; `pnpm typecheck` is `tsc --noEmit` over `.ts` only.
- Pagefind runs after `astro build` on the output dir (`dist` or `dist-fixtures`); an empty build indexes every page because no `data-pagefind-body` exists.
- vega-embed overwrites the chart host's ARIA role; `ChartView.vue` resets it to `role="img"` with the alt text.
- Playwright `getByText` ignores `<noscript>`; use `locator("main noscript p")` in JS-disabled tests.
