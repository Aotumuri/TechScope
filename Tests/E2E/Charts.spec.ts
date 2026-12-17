// E2E: chart island (rendering, hover tooltip, enlarge), the always-present HTML data table, CSV download and the sortable table island.
import { expect, test } from "@playwright/test";
import { BASE, CollectErrors } from "./Helpers.ts";

const ARTICLE = `${BASE}articles/fx-20261216-nova-one-eval/`;

test.describe("charts and tables", () => {
  test("bar chart renders, shows alt text and a tooltip on hover", async ({ page }) => {
    const errors = CollectErrors(page);
    await page.goto(ARTICLE);
    const figure = page.locator("[data-chart-id=fx-accuracy-bar]");
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator(".chart-view")).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    await expect(figure.locator("svg").first()).toBeVisible();
    await expect(figure.locator("[role=img]")).toHaveAttribute("aria-label", /Nova One が84%/);
    const target = figure.locator('svg [aria-roledescription="bar"] path, svg path.mark-rect, svg .mark-rect path').first();
    await expect(target).toBeVisible();
    // Tap on real touch devices produces compatibility mouse events, which is what Vega listens to; the mouse move emulates that.
    await target.hover();
    const tooltip = page.locator("#vg-tooltip-element");
    await expect(tooltip).toHaveClass(/visible/);
    await expect(tooltip).toContainText("84");
    expect(errors).toEqual([]);
  });

  test("line chart renders from inline rows", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-fictdb-42/`);
    const figure = page.locator("[data-chart-id=fx-latency-line]");
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator(".chart-view")).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    await expect(figure.locator("svg").first()).toBeVisible();
  });

  test("enlarge toggle works", async ({ page }) => {
    await page.goto(ARTICLE);
    const figure = page.locator("[data-chart-id=fx-accuracy-bar]");
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator(".chart-view")).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    const button = figure.getByRole("button", { name: "拡大して表示" });
    await button.click();
    await expect(figure.getByRole("button", { name: "拡大を解除" })).toHaveAttribute("aria-pressed", "true");
    await expect(figure.locator(".chart-view")).toHaveAttribute("data-state", "ready");
    const h = await figure.locator(".chart-host").evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThan(400);
  });

  test("chart data table is a real table with missing value text and units", async ({ page }) => {
    await page.goto(ARTICLE);
    const table = page.locator("[data-chart-id=fx-accuracy-bar] table");
    await expect(table.locator("caption")).toContainText("正答率の比較");
    await expect(table.locator("th[scope=col]")).toHaveText(["モデル", "正答率 (%)"]);
    await expect(table.locator("tbody tr")).toHaveCount(3);
    await expect(table.locator("tbody tr").nth(2)).toContainText("欠測");
  });

  test("chart CSV download works and respects the base path", async ({ page }) => {
    await page.goto(ARTICLE);
    const link = page.locator("[data-chart-id=fx-accuracy-bar] a[download]");
    expect(await link.getAttribute("href")).toBe(`${BASE}data/daily-2026-12-16/chart-fx-accuracy-bar.csv`);
    const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
    expect(download.suggestedFilename()).toBe("chart-fx-accuracy-bar.csv");
    const response = await page.request.get(`${BASE}data/daily-2026-12-16/chart-fx-accuracy-bar.csv`);
    const text = await response.text();
    expect(text).toContain("モデル,正答率 (%)");
    expect(text).toContain("Nova One,84");
    expect(text).toContain("Baseline X,");
  });

  test("sortable table: headers become buttons, sorting changes order and aria-sort", async ({ page }) => {
    await page.goto(ARTICLE);
    const figure = page.locator("[data-table-id=fx-benchmark-scores]");
    await figure.scrollIntoViewIfNeeded();
    const latency = figure.getByRole("button", { name: /応答遅延 \(ms\) で並べ替え/ });
    await expect(latency).toBeVisible({ timeout: 20_000 });
    const firstCells = async () => figure.locator("tbody tr td:first-child").allTextContents();
    expect((await firstCells()).map((s) => s.trim())).toEqual(["Nova One", "Nova Mini", "Baseline X"]);
    await latency.click();
    expect((await firstCells()).map((s) => s.trim())).toEqual(["Nova Mini", "Baseline X", "Nova One"]);
    await expect(figure.locator("th[aria-sort=ascending]")).toContainText("応答遅延");
    await latency.click();
    expect((await firstCells()).map((s) => s.trim())).toEqual(["Nova One", "Baseline X", "Nova Mini"]);
    await expect(figure.locator("th[aria-sort=descending]")).toContainText("応答遅延");
  });

  test("table keyboard: sort button is focusable and activates with Enter", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await page.goto(ARTICLE);
    const figure = page.locator("[data-table-id=fx-benchmark-scores]");
    await figure.scrollIntoViewIfNeeded();
    const button = figure.getByRole("button", { name: /モデル で並べ替え/ });
    await expect(button).toBeVisible({ timeout: 20_000 });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(figure.locator("th[aria-sort=ascending]")).toContainText("モデル");
  });

  test("weekly table page lists units and CSV", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-2026w51-eval-trends/`);
    const figure = page.locator("[data-table-id=fx-condition-table]");
    await expect(figure.locator("th").nth(2)).toContainText("ショット数 (shots)");
    expect(await figure.locator("a[download]").getAttribute("href")).toBe(`${BASE}data/weekly-2026-W51/table-fx-condition-table.csv`);
  });
});
