// E2E: home page content, one-step access to the latest issues, keyboard navigation and base-path correctness of navigation links.
import { expect, test } from "@playwright/test";
import { BASE, CollectErrors } from "./Helpers.ts";

test.describe("home and navigation", () => {
  test("home shows latest issues, major topics, categories and search", async ({ page }) => {
    const errors = CollectErrors(page);
    await page.goto(`${BASE}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("TechScope");
    await expect(page.getByTestId("fixture-banner").or(page.locator(".banner--site"))).toBeVisible();
    await expect(page.getByRole("heading", { name: "最新の日刊", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "最新の週刊", exact: true })).toBeVisible();
    const topics = page.locator("#major-topics ~ ul > li, section[aria-labelledby=major-topics] li.card");
    expect(await topics.count()).toBeGreaterThanOrEqual(3);
    expect(await topics.count()).toBeLessThanOrEqual(5);
    await expect(page.locator("section[aria-labelledby=categories] a.badge")).toHaveCount(8);
    await expect(page.getByRole("searchbox", { name: "検索語" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("latest daily is reachable in one click", async ({ page }) => {
    await page.goto(BASE);
    await page.locator("[data-issue-id=daily-2026-12-17] h3 a").click();
    await expect(page).toHaveURL(`${BASE}daily/2026-12-17/`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("日刊 2026-12-17");
  });

  test("main navigation links honor the base path", async ({ page }) => {
    await page.goto(BASE);
    const hrefs = await page.locator("nav.site-nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    for (const href of hrefs) expect(href?.startsWith(BASE)).toBe(true);
    await page.getByRole("link", { name: "検索", exact: true }).click();
    await expect(page).toHaveURL(`${BASE}search/`);
  });

  test("keyboard: skip link is first, becomes visible and moves focus to main", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is checked on desktop");
    await page.goto(BASE);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "本文へスキップ" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    // Focus indicator is drawn on a following control.
    await page.goto(BASE);
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return { width: parseFloat(s.outlineWidth), style: s.outlineStyle };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThanOrEqual(2);
  });

  test("keyboard: tab order reaches main nav, search and first card link", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is checked on desktop");
    await page.goto(BASE);
    const seen: string[] = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      seen.push(await page.evaluate(() => (document.activeElement as HTMLElement)?.textContent?.trim().slice(0, 30) ?? ""));
    }
    for (const label of ["本文へスキップ", "TechScope", "ホーム", "日刊", "週刊", "検索"]) expect(seen.some((s) => s.includes(label))).toBe(true);
  });

  test("theme toggle switches and persists", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(BASE);
    const toggle = page.locator("#theme-toggle");
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe("rgb(18, 23, 29)");
  });

  test("dark color scheme is honored by default", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(BASE);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(18, 23, 29)");
  });
});
