// E2E: rules revision 2 display: inline claim label badges, two-way arrows, nested stat cards and the extra administrative review details.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { BASE, V2_ARTICLE, V2_PATCH_ARTICLE } from "./Helpers.ts";

test.describe("inline claim labels", () => {
  test("a label at the start of a paragraph is a badge with a glyph and a border style, and keeps its text", async ({ page }) => {
    await page.goto(`${BASE}${V2_PATCH_ARTICLE}`);
    const label = page.locator(".prose .claim-label").first();
    await expect(label).toBeVisible();
    await expect(label).toHaveText("発表元の主張");
    await expect(label).toHaveAttribute("data-claim", "vendor-claim");
    expect(await label.evaluate((el) => getComputedStyle(el, "::before").content)).toContain("◆");
    expect(await label.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe("solid");
    const analysis = page.locator(".prose .claim-label[data-claim=analysis]").first();
    await expect(analysis).toHaveText("TechScopeの考察");
    expect(await analysis.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe("dashed");
    expect(await analysis.evaluate((el) => getComputedStyle(el, "::before").content)).toContain("✎");
    // The bracketed marker text is replaced by the badge and the heading badges still work.
    await expect(page.locator("main")).not.toContainText("【発表元の主張】");
    await expect(page.locator("h2.claim-heading")).toHaveCount(2);
  });
});

test.describe("two-way arrows", () => {
  test("a bidirectional edge has arrowheads at both ends and reads as A ⇄ B in the text alternative", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const figure = page.locator("[data-diagram-id=fx-infer-architecture]");
    const edge = figure.locator("svg:visible path[data-bidirectional=true]");
    await expect(edge).toHaveCount(1);
    await expect(edge).toHaveAttribute("marker-start", /url\(#/);
    await expect(edge).toHaveAttribute("marker-end", /url\(#/);
    await expect(figure.locator("svg:visible .dg-edge path:not([data-bidirectional])").first()).not.toHaveAttribute("marker-start", /.+/);
    await figure.locator("summary").click();
    await expect(figure.locator("[data-exchange]").first()).toContainText("ワーカー ⇄ 共有 KV キャッシュ");
    await expect(figure.locator("[data-exchange]").nth(1)).toContainText("共有 KV キャッシュ ⇄ ワーカー");
  });
});

test.describe("nested stat cards", () => {
  test("a card with partOf is nested under its parent with a visible 'of which' relation", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const figure = page.locator("[data-diagram-id=fx-infer-investment]");
    await expect(figure).toBeVisible();
    const parent = figure.locator("li.stat-card[data-card-id=additional]");
    const part = parent.locator("ul.stat-parts > li.stat-card--part[data-card-id=factory]");
    await expect(part).toBeVisible();
    await expect(part.locator(".stat-relation")).toContainText("「追加投資」のうち");
    await expect(part.locator(".stat-relation")).toContainText("内数");
    // The independent card is not nested and the included one is not a top-level card.
    await expect(figure.locator("ul.stat-cards > li.stat-card")).toHaveCount(2);
    const [p, c] = [await parent.boundingBox(), await part.boundingBox()];
    expect(c?.x ?? 0).toBeGreaterThan(p?.x ?? 0);
    expect((c?.x ?? 0) + (c?.width ?? 0)).toBeLessThanOrEqual((p?.x ?? 0) + (p?.width ?? 0) + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  });
});

test.describe("administrative details of rules revision 2", () => {
  test("article page shows revision, final check, minor counts, reasons, private record note, and the time basis and comprehension checks on the major article", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261217-fict-board-chip/`);
    const admin = page.getByTestId("admin-details");
    await admin.locator("summary").click();
    await expect(admin.getByTestId("rules-revision")).toHaveText("2");
    await expect(admin.getByTestId("final-checked-at")).toContainText("2026");
    await expect(admin.getByTestId("minor-counts").first()).toContainText("指摘件数: 軽微");
    await expect(admin.getByTestId("minor-counts").first()).toContainText("うち公開記録");
    await expect(admin.getByTestId("minor-counts").first()).toContainText("非公開記録");
    await expect(admin.getByTestId("reason-not-addressed")).toContainText("対応しない理由");
    await expect(admin.getByTestId("private-record-note")).toContainText("非公開の運営記録");
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await page.getByTestId("admin-details").locator("summary").click();
    await expect(page.getByTestId("time-basis")).toBeVisible();
    const checks = page.getByTestId("comprehension-checks");
    await expect(checks).toContainText("何が新しいか");
    await expect(checks).toContainText("従来との違い");
    await expect(checks).toContainText("何に使えるか");
    await expect(checks).toContainText("KV キャッシュを共有し");
  });

  test("minor counts show listed plus omitted in Japanese", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await page.getByTestId("admin-details").locator("summary").click();
    const counts = page.getByTestId("minor-counts");
    await expect(counts).toHaveCount(3);
    await expect(counts.nth(2)).toHaveText("指摘件数: 軽微 4件 うち公開記録 2件・非公開記録 2件");
  });

  test("published-style issue without the new fields renders without them", async ({ page }) => {
    await page.goto(`${BASE}daily/2026-12-16/`);
    await page.getByTestId("admin-details").locator("summary").click();
    await expect(page.getByTestId("rules-revision")).toHaveCount(0);
    await expect(page.getByTestId("minor-counts")).toHaveCount(0);
    await expect(page.getByTestId("comprehension-checks")).toHaveCount(0);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`axe on the touched article with details open (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${BASE}${V2_PATCH_ARTICLE}`);
      await page.getByTestId("admin-details").locator("summary").click();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
      expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
