# Improvement samples (before / after)

`Tests/Samples/Daily/2026/12/16/` is a clearly labeled, fixture-only (`"fixture": true`) rewrite of the published issue `daily-2026-12-16` in the schema version 2 format, to compare editorial quality before and after the new rules (`Editorial/Daily.md`). It is not a publication: the published issue under `Content/` is untouched, the samples can never enter a production build, and their review record is a formality (see below).

```bash
pnpm validate            # also validates Tests/Samples (fixtures required)
pnpm build               # published site into dist/ ("before")
pnpm build:samples       # samples into dist-samples/ ("after")
pnpm serve               # http://127.0.0.1:4321/TechScope/
pnpm serve:samples       # http://127.0.0.1:4333/TechScope/ (the E2E servers use 4331 and 4332)
```

Article URLs: before `/articles/<id>/` (for example `pennylane-2-open-beta`), after `/articles/sample-<id>/`.

## Rules followed

- No new fact or number: everything comes from the published articles and `Sources.json` (S1, S2, S4, S5, S6 and the secondary sources S7, S9, S10, S11 with their original ids and URLs).
- No web research was possible. Where the read sources do not answer one of the seven questions, the article says so ("今回読んだ出典では確認していない") instead of filling the gap. `Index.md` lists the extra research the real workflow would do.
- Illustrative or conceptual figures carry `nature` `illustrative` or `conceptual` and contain no measurements; stat cards, tables and the chart use only published numbers with `sourceIds`.

## Per article

| Article                  | Before                                         | After                                                                                                                                                                                                                          | Figures                                                                                                                 | Not supported by the sources read                                                                                                                                                                                                                                                             |
| ------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PennyLane 2.0 (major)    | six fixed v1 sections, no takeaway, no figures | takeaway, seven questions as sections, glossary (FTQC, error correction, resource estimation, CNOT, decoder), vendor claim / independent verification / analysis separated                                                     | comparison table (3 methods), conceptual flowchart, before/after (Classic vs 2.0), stat cards (about 2 s, +30,240 CNOT) | the previous problem in detail, comparison with other tools, any independent verification                                                                                                                                                                                                     |
| Gemini Decision 2        | prose only                                     | takeaway, glossary, generative-vs-decision table, illustrative request diagram (no numbers), timeline of the 12-15 / 12-16 date question, stat cards of vendor numbers                                                         | table, illustrative flowchart, timeline, stat cards                                                                     | Artificial Analysis source data (performance / speed / cost trade-off), other models, latency conditions, independent verification. The real workflow must read `artificialanalysis.ai/decision-models/gemini-decision-2` and `/glide-v1-3`, and never rank results with different conditions |
| Unity Ontology           | prose only                                     | takeaway, glossary (ontology, governance, MCP, RDF, OWL), status table, conceptual architecture, review flow, the 91% figure labeled as the predecessor's vendor benchmark                                                     | table, conceptual architecture, flowchart, stat card                                                                    | benchmark conditions, OKF and Ossie, competitors, adoption examples                                                                                                                                                                                                                           |
| Diffusers.js             | table and chart after the text                 | takeaway, glossary, before/after (server vs in-browser), loading flow, stat cards, a selection table with capacity and license plus use / format / parameter-count columns left empty (`null`), chart placed next to the table | before/after, flowchart, stat cards, table, bar chart                                                                   | per-model use, format, parameter count, measured speed, second half of the announcement                                                                                                                                                                                                       |
| llama.cpp v1.2.0 (brief) | short                                          | takeaway and glossary only, no figures, kept short on purpose                                                                                                                                                                  | none                                                                                                                    | performance impact                                                                                                                                                                                                                                                                            |

## Review record

The schema forces `decision: pass`, three roles and `reviewerCount >= 3`. No review ran. `Review.json` therefore says in `reviewMethod`, `summaryJa` and every role summary: "テスト用サンプル。独立審査は未実施", and its single check is named "No independent review performed". The values `pass` and `reviewerCount: 3` are formal only. Finding: schema v2 cannot express "not reviewed" for a fixture; a fixture-only `reviewStatus` or relaxed role requirement would be needed.

## Screenshots

In `/tmp/shots/compare/` (not committed): `<article>-before-<width>.png` and `<article>-after-<width>.png` for `pennylane`, `gemini`, `unity`, `diffusers`, `llama` at widths 1280 and 375 (full page); `fig-<article>-<width>-<n>.png` are per-figure crops of the samples.

## Observations

Improved: the takeaway box and the table of contents come first; figures sit next to the text they explain; labels ("報告値", "概念図", "説明用の例") are visible; admin and review details are collapsed; no horizontal page overflow at 375 px on any of the 10 pages.

Fixed during this work: bar chart category labels overlapped (horizontal labels, 8 categories) at 375 and 1280 px (`src/Lib/Chart.ts`, labels now slanted); an architecture diagram with crossing edges was simplified in the data.

Remaining problems:

- A table with many columns (Diffusers.js, 6 columns) scrolls horizontally at 375 px and its caption is clipped inside the scroll region; the empty columns are honest but visually weak.
- The architecture layout (`src/Lib/DiagramLayout.ts`) is layered and simple: edges can pass behind nodes when a node links to several others in one column, and long edge labels are cut off. Keep architecture diagrams small.
- The takeaway and the many "not confirmed" notes make the articles longer without new knowledge: the real gain needs real research (see `Index.md`), which this sample could not do.
- The sample uses the same issue id as the published issue (separate builds only); `serve:samples` uses port 4333 and the E2E servers use 4331 and 4332.
