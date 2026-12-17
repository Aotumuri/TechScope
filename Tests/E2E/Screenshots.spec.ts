// E2E: saves reference screenshots of key pages (desktop and mobile, light and dark) to SHOTS_DIR (default /tmp/shots) for visual inspection.
import fs from "node:fs";
import { test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

const DIR = process.env.SHOTS_DIR ?? "/tmp/shots";
const PAGES: [string, string][] = [
  ["home", ""],
  ["daily-archive", "daily/"],
  ["daily-issue", "daily/2026-12-16/"],
  ["weekly-issue", "weekly/2026-W51/"],
  ["article-nova", "articles/fx-20261216-nova-one-eval/"],
  ["article-db", "articles/fx-20261216-fictdb-42/"],
  ["article-v2-infer", "articles/fx-20261217-fict-infer/"],
  ["article-v2-patch", "articles/fx-20261217-fict-patch/"],
  ["article-corrected", "articles/fx-20261216-fict-chip/"],
  ["daily-issue-v2", "daily/2026-12-17/"],
  ["search", "search/?q=評価"],
];

for (const scheme of ["light", "dark"] as const) {
  for (const [name, path] of PAGES) {
    test(`screenshot ${name} ${scheme}`, async ({ page }, info) => {
      fs.mkdirSync(DIR, { recursive: true });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState("networkidle");
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      for (const view of await page.locator(".chart-view").all()) {
        await view.scrollIntoViewIfNeeded();
        await view.and(page.locator("[data-state=ready]")).waitFor({ timeout: 20_000 });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${DIR}/${info.project.name}-${name}-${scheme}.png`, fullPage: true });
    });
  }
}
