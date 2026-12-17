// E2E: a normal build with empty Content works, shows the empty state and contains no fixture content.
import { expect, test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

test.describe("empty real content build", () => {
  test("home shows the empty state without fixture banner or fictional text", async ({ page }) => {
    await page.goto(BASE);
    await expect(page.getByTestId("empty-state")).toContainText("まだ公開された号はありません");
    await expect(page.locator(".banner--site")).toHaveCount(0);
    expect(await page.content()).not.toContain("架空");
  });

  test("archives, search, feeds and 404 exist and are empty", async ({ page, request }) => {
    await page.goto(`${BASE}daily/`);
    await expect(page.getByTestId("archive-empty")).toBeVisible();
    await page.goto(`${BASE}weekly/`);
    await expect(page.getByTestId("archive-empty")).toBeVisible();
    await page.goto(`${BASE}search/`);
    await expect(page.getByRole("searchbox", { name: "検索語" })).toBeVisible();
    for (const feed of ["rss.xml", "daily/rss.xml", "weekly/rss.xml"]) {
      const xml = await (await request.get(`${BASE}${feed}`)).text();
      expect(xml).toContain("<channel>");
      expect(xml).not.toContain("<item>");
    }
    const notFound = await request.get(`${BASE}does-not-exist/`);
    expect(notFound.status()).toBe(404);
    expect(await request.get(`${BASE}daily/2026-12-16/`).then((r) => r.status())).toBe(404);
    expect(await request.get(`${BASE}articles/fx-20261216-nova-one-eval/`).then((r) => r.status())).toBe(404);
  });
});
