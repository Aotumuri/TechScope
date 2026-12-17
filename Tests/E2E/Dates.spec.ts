// E2E: JST date display independent of the browser time zone (tests run in America/Los_Angeles), half-open periods and date-only precision.
import { expect, test } from "@playwright/test";
import { BASE } from "./Helpers.ts";

test.describe("date display (JST)", () => {
  test("browser time zone is not Tokyo", async ({ page }) => {
    await page.goto(BASE);
    expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe("America/Los_Angeles");
  });

  test("daily period is shown as the covered JST day with a half-open note", async ({ page }) => {
    await page.goto(`${BASE}daily/2026-12-16/`);
    const meta = page.locator("dl.meta-list").first();
    await expect(meta).toContainText("2026-12-16 (JST)");
    await expect(meta).toContainText("2026-12-16T00:00:00+09:00");
    await expect(meta).toContainText("2026-12-17T00:00:00+09:00");
    await expect(meta).toContainText("終了時刻を含まない半開区間");
    await expect(meta.locator("time").nth(0)).toHaveAttribute("datetime", "2026-12-16T00:00:00+09:00");
  });

  test("weekly period spans Monday to Sunday and ISO week key is in the URL", async ({ page }) => {
    await page.goto(`${BASE}weekly/2026-W51/`);
    await expect(page.locator("dl.meta-list").first()).toContainText("2026-12-14 〜 2026-12-20 (JST)");
  });

  test("date-time is converted to JST, date-only keeps its precision note, unknown is explicit", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-fict-advisory/`);
    await expect(page.locator("dl.meta-list").first()).toContainText("2026-12-16 15:30 JST");
    await expect(page.locator("dl.meta-list").first()).toContainText("不明");
    await expect(page.locator("dl.meta-list").first()).toContainText("推測で補っていません");
    await expect(page.getByText("初めて報じられた")).toBeVisible();
    await page.goto(`${BASE}articles/fx-20261216-fictdb-42/`);
    await expect(page.locator("dl.meta-list").first()).toContainText("2026-12-16 （日付のみ・時刻は不明）");
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    await expect(page.locator("dl.meta-list").first()).toContainText("2026-12-16 10:00 JST");
  });

  test("publication target of the issue shows 07:00 JST of the next day", async ({ page }) => {
    await page.goto(`${BASE}daily/2026-12-16/`);
    // Publication times are administrative information and live in the collapsed section.
    const admin = page.getByTestId("admin-details");
    await expect(admin.locator("dl.meta-list").first()).toBeHidden();
    await admin.locator("summary").click();
    await expect(admin.locator("dl.meta-list").first()).toContainText("2026-12-17 07:00 JST");
  });
});
