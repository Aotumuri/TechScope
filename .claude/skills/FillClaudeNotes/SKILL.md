---
name: fill-claude-notes
description: Investigates this repository and fills the "## Claude Notes" section of CLAUDE.md with commands, conventions and gotchas that Claude cannot infer from the code.
disable-model-invocation: true
---

Fill or refresh the `## Claude Notes` section at the bottom of `CLAUDE.md`. Do not touch anything above it.

## Investigate cheaply

- Delegate the survey to the `Explore` subagent: ask for the build, run, test, single-test, lint, format and type-check commands (from `package.json`, `pyproject.toml`, `Makefile`, CI workflows, `README*`), the required env vars (`.env.example`), and any unusual setup.
- Read only what Explore points to. Do not read source files one by one.

## What to write

For each candidate line ask: "Could Claude find this by reading the code, and would it actually look?" If both are yes, leave it out.

Keep, as short bullet points under these headings:

- `### Commands`: exact commands, including how to run one test file.
- `### Conventions`: project decisions that are not obvious from the code (and do not repeat the imported rules).
- `### Gotchas`: traps, required env vars, slow or flaky steps, things that were corrected before.

Leave out directory listings, dependency lists and generic advice. Aim for under 40 lines; `CLAUDE.md` plus its imports should stay under ~200 lines.

## Finish

Verify one or two of the commands you wrote by running them (skip anything slow or with side effects and say so). Show the user the new section, then commit it with `docs: fill Claude Notes`.
