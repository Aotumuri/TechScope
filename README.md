# TechScope

TechScope is a non-commercial static website that publishes daily and weekly technology and computer science news in Japanese, with verifiable sources, full-text search, charts with accessible data tables, and RSS. Articles are Markdown plus JSON, built with Astro and Vue, and deployed to GitHub Pages at `https://aotumuri.github.io/TechScope/`. Japanese is the default UI language (English dictionary included). The public repository contains only edited issues; research, review and e-mail run outside CI. Japanese README: [README.ja.md](README.ja.md).

## Setup (from `git clone`)

Requires Node.js 22 and pnpm 10.

```bash
git clone https://github.com/Aotumuri/TechScope.git
cd TechScope
Scripts/Bootstrap.sh          # enables .githooks (commit-msg) and runs pnpm install --frozen-lockfile
pnpm build:fixtures           # fictional demo site into dist-fixtures/
pnpm build:samples            # improvement samples (Tests/Samples) into dist-samples/, served by `pnpm serve:samples` on port 4333
pnpm build:empty              # empty-state site (Tests/EmptyContent) into dist-empty/, used by E2E
pnpm serve:fixtures           # http://127.0.0.1:4331/TechScope/
```

`Content/` holds the published issues (the first one is `daily-2026-12-16`, schema version 1); `pnpm build` builds the real site from it. New issues use schema version 2 (`Schemas/V2/`: takeaway summary, glossary, inline figures and diagrams, three-role review, `corrections[]`). Fictional data lives only in `Tests/Fixtures` and is built only by `build:fixtures`; `pnpm build:empty` builds the empty-state site used by E2E.

## Running again

```bash
pnpm install --frozen-lockfile   # only when dependencies changed
pnpm dev                         # dev server (TECHSCOPE_CONTENT_DIR=Tests/Fixtures TECHSCOPE_BUILD_FIXTURES=1 pnpm dev to see the demo)
pnpm build:fixtures && pnpm serve:fixtures
```

## Important commands

| Command                              | Purpose                                                |
| ------------------------------------ | ------------------------------------------------------ |
| `pnpm typecheck`                     | `tsc --noEmit`                                         |
| `pnpm test`                          | unit tests (Vitest)                                    |
| `pnpm validate`                      | validate `Content/`, `Tests/Fixtures`, `Tests/Samples` |
| `pnpm build`                         | real-content build, then `pagefind --site dist`        |
| `pnpm build:fixtures`                | fictional fixture build into `dist-fixtures/`          |
| `pnpm serve` / `pnpm serve:fixtures` | serve a build under `/TechScope/` like GitHub Pages    |
| `pnpm test:e2e`                      | Playwright E2E (builds both sites; needs Chromium)     |
| `pnpm publish:issue`                 | publish a reviewed issue (one commit per issue)        |
| `pnpm format`                        | Prettier                                               |

Environment: `TECHSCOPE_CONTENT_DIR` (default `Content`), `SITE_BASE` (default `/TechScope/`), `SITE_URL`, `SITE_LOCALE` (`ja`/`en`), `SITE_OUT_DIR`.

## Documentation

[Architecture](Docs/Architecture.md), [Content format](Docs/ContentFormat.md), [Operations](Docs/Operations.md); agents start at [AGENTS.md](AGENTS.md).
