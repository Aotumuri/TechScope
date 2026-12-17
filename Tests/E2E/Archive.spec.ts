// E2E: archive grouping by year/month and the date, tag and category filters of the Vue island.
import { expect, test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

test.describe("archive filters", () => {
  test("groups issues by year and month", async ({ page }) => {
    await page.goto(`${BASE}daily/`);
    await expect(page.getByRole("heading", { name: "2026年", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "12月", level: 3 })).toBeVisible();
    await expect(page.locator("[data-issue-id]")).toHaveCount(1);
  });

  test("tag, category and date filters narrow the list and sync to the URL", async ({ page }) => {
    await page.goto(`${BASE}daily/`);
    const status = page.getByTestId("archive-status");
    await expect(status).toContainText("1 件の号を表示中");
    await page.getByLabel("タグ").selectOption("LLM");
    await expect(status).toContainText("1 件");
    await expect(page).toHaveURL(/tag=LLM/);
    await page.getByLabel("分野").selectOption("security");
    await expect(status).toContainText("1 件");
    await page.getByLabel("開始日").fill("2026-12-17");
    await expect(status).toContainText("条件に合う号はありません");
    await expect(page.locator("[data-issue-id]")).toHaveCount(0);
    await page.getByRole("button", { name: "絞り込みを解除" }).click();
    await expect(page.locator("[data-issue-id]")).toHaveCount(1);
    await expect(page).not.toHaveURL(/tag=/);
  });

  test("filters can be loaded from the URL", async ({ page }) => {
    await page.goto(`${BASE}daily/?to=2026-12-15`);
    await expect(page.getByTestId("archive-status")).toContainText("条件に合う号はありません");
    await page.goto(`${BASE}daily/?from=2026-12-16&to=2026-12-16`);
    await expect(page.locator("[data-issue-id]")).toHaveCount(1);
  });

  test("weekly archive and category pages work", async ({ page }) => {
    await page.goto(`${BASE}weekly/`);
    await expect(page.locator("[data-issue-id=weekly-2026-W51]")).toBeVisible();
    await page.goto(`${BASE}categories/security/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("分野: セキュリティ");
    await expect(page.locator("[data-article-id=fx-20261216-fict-advisory]")).toBeVisible();
    await page.goto(`${BASE}categories/industry/`);
    await expect(page.getByText("この分野の記事はまだありません")).toBeVisible();
  });
});
