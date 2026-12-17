// E2E: responsive layout (320px to desktop) with no horizontal page overflow and readable article, table and chart content.
import { expect, test } from "@playwright/test";
import { BASE, ScrollThrough } from "./Helpers.ts";

const PAGES = ["", "daily/", "weekly/", "daily/2026-12-16/", "weekly/2026-W51/", "articles/fx-20261216-nova-one-eval/", "articles/fx-20261216-fictdb-42/", "articles/fx-2026w51-eval-trends/", "daily/2026-12-17/", "articles/fx-20261217-fict-infer/", "articles/fx-20261217-fict-patch/", "articles/fx-20261217-fict-board-chip/", "articles/fx-20261216-fict-chip/", "search/", "feeds/", "categories/ai-ml/"];

test.describe("responsive layout", () => {
  for (const path of PAGES) {
    test(`no horizontal overflow: ${path || "home"}`, async ({ page }) => {
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState("networkidle");
      await ScrollThrough(page);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(scrollWidth, `scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`).toBeLessThanOrEqual(clientWidth);
    });
  }

  test("table region scrolls inside its container on narrow screens", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    const region = page.locator("[data-table-id=fx-benchmark-scores] .table-scroll");
    await expect(region).toBeVisible();
    const box = await region.boundingBox();
    const viewport = page.viewportSize();
    expect(box && viewport && box.x + box.width <= viewport.width + 1).toBe(true);
    await expect(region).toHaveAttribute("tabindex", "0");
  });

  test("article body text is at least 16px", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    const size = await page
      .locator(".prose p")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
  });
});
