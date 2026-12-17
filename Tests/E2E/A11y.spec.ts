// E2E: axe-core scans of every page type in light and dark mode; serious and critical violations fail the test.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

const PAGES = ["", "daily/", "weekly/", "daily/2026-12-16/", "weekly/2026-W51/", "articles/fx-20261216-nova-one-eval/", "articles/fx-20261216-fictdb-42/", "articles/fx-20261216-fict-advisory/", "articles/fx-20261216-fict-chip/", "articles/fx-2026w51-eval-trends/", "daily/2026-12-17/", "articles/fx-20261217-fict-infer/", "articles/fx-20261217-fict-patch/", "articles/fx-20261217-fict-board-chip/", "search/?q=評価", "feeds/", "categories/ai-ml/", "404.html"];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe (${scheme})`, () => {
    test("v2 article with the administrative details expanded", async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${BASE}articles/fx-20261217-fict-infer/`);
      await page.waitForLoadState("networkidle");
      await page.locator(".admin-details > summary").click();
      await page.locator(".diagram-text > summary").first().click();
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 50));
        }
      });
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(
        blocking.map(
          (v) =>
            `${v.id}: ${v.help} (${v.nodes
              .map((n) => n.target.join(" "))
              .slice(0, 3)
              .join("; ")})`,
        ),
      ).toEqual([]);
    });

    for (const path of PAGES) {
      test(`no serious or critical violations: ${path || "home"}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`${BASE}${path}`);
        await page.waitForLoadState("networkidle");
        // Scroll through the page so lazily hydrated islands (charts, tables) render before scanning.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 400) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 50));
          }
        });
        await page.waitForTimeout(500);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
        const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(
          blocking.map(
            (v) =>
              `${v.id}: ${v.help} (${v.nodes
                .map((n) => n.target.join(" "))
                .slice(0, 3)
                .join("; ")})`,
          ),
        ).toEqual([]);
      });
    }
  });
}
