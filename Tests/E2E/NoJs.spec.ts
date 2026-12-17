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
