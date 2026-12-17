# Architecture

TechScope is a static site (Astro + Vue islands + TypeScript) built from Markdown and JSON content. Research, editing, review and e-mail happen outside this repository's CI; GitHub Actions only verifies, builds and deploys.

## Overview

```mermaid
flowchart TD
  A[Public primary sources] --> B[Muse: one research run per edition]
  B --> C[Private working directory and draft]
  C --> D[Independent reviewer subagents]
  D --> E{Editorial and mechanical checks pass?}
  E -- No --> F[Repair or hold; private failure record]
  E -- Yes --> G[Serialized publisher: one commit and push]
  G --> H[GitHub Actions: verify, build, Pagefind]
  H --> I[GitHub Pages /TechScope/]
  I --> J[RSS]
  I --> K[External notification runner]
```

## Build pipeline

```mermaid
flowchart LR
  Content[(Content/ or Tests/Fixtures)] --> Loader[Scripts/Lib/ContentLoader.ts]
  Loader --> Site[src/Lib/Site.ts: site model + fixture guard]
  Site --> Pages[src/pages: Astro routes]
  Pages --> MD[src/Lib/Markdown.ts: markdown-it, raw HTML off]
  Pages --> Chart[src/Lib/Chart.ts: Chart JSON to Vega-Lite spec]
  Pages --> Dist[dist/ static HTML + RSS + CSV]
  Dist --> PF[pagefind --site dist]
  PF --> Final[dist/pagefind index]
```

- Content root: `TECHSCOPE_CONTENT_DIR` (default `Content`). `build:fixtures` sets `TECHSCOPE_CONTENT_DIR=Tests/Fixtures`, `TECHSCOPE_BUILD_FIXTURES=1` and writes to `dist-fixtures/`.  `build:samples` does the same for `Tests/Samples` into `dist-samples/`.
- Fixture guard (`BuildSite`): without `TECHSCOPE_BUILD_FIXTURES=1` any issue with `fixture: true` aborts the build, so fictional data cannot reach production; a fixture build accepts only fixture content. An empty content root builds an empty-state site (`pnpm build:empty`). Content has two schema versions: the validator and loader dispatch by `Metadata.json` `schemaVersion` (1 = first published issue, 2 = diagrams, summaries, glossary, inline figures, `corrections[]`, three-role review); the site derives correction backlinks from `corrections[]` at build time (`Scripts/Lib/Corrections.ts`).
- Base path and origin: `SITE_BASE` (default `/TechScope/`) and `SITE_URL` (default `https://aotumuri.github.io`). All URLs go through `src/Lib/Paths.ts`.
- UI language: `SITE_LOCALE` (`ja` default, `en`); dictionaries in `src/I18n`.

## Module map

```mermaid
classDiagram
  class Site {
    +issues SiteIssue[]
    +articleById Map
    +fixtureBuild boolean
  }
  class SiteIssue { +id +edition +path +articles +sources +charts +tables }
  class SiteArticle { +meta +body +path }
  class Markdown { +RenderMarkdown() +ExtractSectionSummary() }
  class Chart { +BuildVegaLiteSpec() +BuildVegaConfig() +ResolveChartRows() }
  class Feed { +RenderFeed() }
  Site --> SiteIssue
  SiteIssue --> SiteArticle
  SiteArticle ..> Markdown
  SiteIssue ..> Chart
  Site ..> Feed
```

| Area       | Files                                                                                                                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes     | `src/pages/` (home, `daily/`, `weekly/`, `articles/<id>/`, `categories/<c>/`, `search/`, `feeds/`, `rss.xml`, `daily/rss.xml`, `weekly/rss.xml`, `sitemap.xml`, `data/<issue>/*.csv`, `assets/<issue>/*`, `404`)                                                                                                      |
| Components | `src/Components/*.astro` (static), `*.vue` islands: `ChartView`, `SortableTable`, `ArchiveFilter`, `SearchApp`; diagrams: `DiagramFigure`, `DiagramGraph` (SVG), `DiagramBeforeAfter`, `DiagramTimeline`, `DiagramStatCards`; layout in `src/Lib/DiagramLayout.ts`, body/figure placement in `src/Lib/ArticleBody.ts` |
| Libraries  | `src/Lib/` (Site, Markdown, Chart, Csv, Feed, Paths, DateFormat, IssueDisplay, Assets)                                                                                                                                                                                                                                |
| i18n       | `src/I18n/Ja.ts`, `En.ts`, `Index.ts`                                                                                                                                                                                                                                                                                 |
| Styles     | `src/Styles/Global.css` (tokens, light/dark, 320px up)                                                                                                                                                                                                                                                                |

## Key decisions

- Permanent URLs: issues at `daily/YYYY-MM-DD/`, `weekly/YYYY-Www/`; articles at `articles/<id>/` (stable article ID).
- Markdown: raw HTML is disabled in markdown-it and the shared `FindMarkdownProblems` check also runs at build. `article:<id>` / `issue:<id>` links resolve through the site model (unresolved links fail the build); `Assets/x` becomes `assets/<issue>/x`; `[S1]` becomes an in-page link to the source entry.
- Charts: declarative Chart JSON becomes a Vega-Lite spec built in code from whitelisted constructs (inline data, validated field keys; no URLs or expressions). The Vue island loads `vega-embed` lazily (`client:visible`), shows hover/tap tooltips, themes from CSS variables, and the SVG is hidden from assistive technology in favour of the alt text. A real HTML data table and a CSV link are always rendered.
- Tables: semantic HTML; the Vue island only adds sort buttons after hydration.
- Search: Pagefind indexes `dist/` after `astro build` (`data-pagefind-body` on article and issue pages, filters `type`, `category`, `edition`). The browser fetches only index chunks for a query; no all-articles JSON exists. Japanese segmentation comes from the Pagefind extended binary shipped with the npm package.
- Dates: stored as offset ISO 8601, displayed in Asia/Tokyo regardless of the visitor's zone; periods are half-open and shown with an inclusive last day.
- RSS: GUID is the immutable issue ID (`isPermaLink="false"`), links absolute, item date is `publishedAt` or else the scheduled target.
- Accessibility: skip link, landmarks, visible focus, `prefers-color-scheme` plus a toggle, system Japanese font stack, content readable without JavaScript.

## Testing

Unit tests (`Tests/Unit`, Vitest) cover libraries; E2E tests (`Tests/E2E`, Playwright) run against fixture and empty builds served by `Tests/E2E/StaticServer.ts` under `/TechScope/` (desktop 1280px, 375px and 320px; keyboard, search, charts, dates, RSS, link crawl, JavaScript disabled, axe-core).

## Known limits

- `astro check` does not support TypeScript 7, so `pnpm typecheck` runs `tsc --noEmit` (TypeScript files only; `.astro`/`.vue` are verified by the build and E2E).
- Mermaid diagrams inside articles and KaTeX are not implemented yet.
- The archive page ships issue-level data for the filter island; shard it by year if the archive grows large.
