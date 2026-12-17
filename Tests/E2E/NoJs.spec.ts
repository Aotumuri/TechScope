// E2E: with JavaScript disabled, body text, navigation, citations, data tables and archive lists stay readable.
import { expect, test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

test.use({ javaScriptEnabled: false });

test.describe("javascript disabled", () => {
  test("article body, sources and navigation are readable", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ノーヴァ・ワン");
    await expect(page.getByRole("heading", { name: "概要" })).toBeVisible();
    await expect(page.locator("a.citation").first()).toBeVisible();
    await expect(page.locator("#src-S1")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "主要ナビゲーション" })).toBeVisible();
    await expect(page.locator("#theme-toggle")).toBeHidden();
  });

  test("chart falls back to alt text and a real data table with CSV", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    const figure = page.locator("[data-chart-id=fx-accuracy-bar]");
    await expect(figure.getByText("JavaScript が無効のためグラフは表示されません")).toBeVisible();
    await expect(figure.locator("[role=img]")).toHaveAttribute("aria-label", /Nova One が84%/);
    await expect(figure.locator("table tbody tr")).toHaveCount(3);
    await expect(figure.getByRole("link", { name: "CSV をダウンロード" })).toBeVisible();
  });

  test("benchmark table is a plain semantic table", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    const table = page.locator("[data-table-id=fx-benchmark-scores] table");
    await expect(table.locator("th[scope=col]")).toHaveCount(4);
    await expect(table.locator("button")).toHaveCount(0);
    await expect(table.locator("tbody tr")).toHaveCount(3);
  });

  test("archives list every issue and explain missing filters; search says JS is required", async ({ page }) => {
    await page.goto(`${BASE}daily/`);
    await expect(page.getByRole("link", { name: /日刊 2026-12-16/ })).toBeVisible();
    await expect(page.locator("main noscript p", { hasText: "JavaScript が無効のため絞り込みは使えません" })).toBeVisible();
    await page.goto(`${BASE}search/`);
    await expect(page.locator("main noscript p", { hasText: "検索には JavaScript が必要です" })).toBeVisible();
  });

  test("home and issue pages read fine", async ({ page }) => {
    await page.goto(BASE);
    await expect(page.getByRole("heading", { name: "重要トピック" })).toBeVisible();
    await page.goto(`${BASE}daily/2026-12-16/`);
    await expect(page.getByRole("heading", { name: "記事一覧" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "目次" })).toBeVisible();
  });
});

test.describe("javascript disabled: schema version 2 article", () => {
  test("takeaway, body, inline diagrams, text alternatives, glossary links and sources work without scripts", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261217-fict-infer/`);
    await expect(page.getByTestId("takeaway")).toBeVisible();
    await expect(page.locator("[data-diagram-id=fx-infer-before-after] .ba-side")).toHaveCount(2);
    await expect(page.locator("[data-diagram-id=fx-infer-pipeline] svg[role=img]").first()).toBeVisible();
    const details = page.locator("[data-diagram-id=fx-infer-pipeline] details.diagram-text");
    await details.locator("summary").click();
    await expect(details.locator("ol li").first()).toBeVisible();
    // Without scripts there is no tooltip element and the native title still carries the definition.
    await expect(page.locator("#glossary-tooltip")).toHaveCount(0);
    await expect(page.locator("a.term").first()).toHaveAttribute("title", /言語モデルが文章を生成する途中/);
    // A term link jumps to its glossary entry using only the URL fragment.
    await page.locator("a.term").first().click();
    await expect(page).toHaveURL(/#glossary-0$/);
    await expect(page.locator("#glossary-0")).toBeInViewport();
    await page.locator("a.citation").first().click();
    await expect(page).toHaveURL(/#src-S1$/);
    // Administrative details open with the native disclosure element.
    await expect(page.getByTestId("admin-details").locator("dl").first()).toBeHidden();
    await page.getByTestId("admin-details").locator("summary").click();
    await expect(page.getByTestId("review-details")).toBeVisible();
  });
});
