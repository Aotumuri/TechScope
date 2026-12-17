// E2E: reader-first article and issue pages: takeaway first, inline figures at their directive lines, collapsed administrative details, Japanese review info, correction notices, claim labels, glossary and table of contents.
import { expect, test, type Page } from "@playwright/test";
import { BASE, V2_ARTICLE, V2_PATCH_ARTICLE, ScrollThrough } from "./Helpers.ts";

/** Top coordinate of an element in document coordinates. */
async function Top(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, `${selector} is rendered`).not.toBeNull();
  return (box?.y ?? 0) + (await page.evaluate(() => window.scrollY));
}

test.describe("article page order", () => {
  test("title, takeaway, body, sources, notices, navigation, then administrative details", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const tops = [await Top(page, "h1"), await Top(page, "[data-testid=takeaway]"), await Top(page, ".article-main .prose h2"), await Top(page, "#source-details"), await Top(page, "#related"), await Top(page, "a[rel=next]"), await Top(page, "[data-testid=admin-details]")];
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    await expect(page.getByTestId("takeaway")).toContainText("リクエスト間で計算済みの途中結果を共有すること");
    await expect(page.getByTestId("audience-note")).toContainText("想定読者");
    expect(await Top(page, "[data-testid=takeaway]")).toBeLessThan(900);
  });

  test("administrative metadata is collapsed by default and holds times, IDs and the Japanese review", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const admin = page.getByTestId("admin-details");
    await expect(admin).not.toHaveAttribute("open", "");
    await expect(admin.locator("summary")).toHaveText("管理情報・審査詳細");
    await expect(page.getByTestId("review-details")).toBeHidden();
    await expect(page.getByText("取得日時")).toBeHidden();
    await admin.locator("summary").click();
    await expect(page.getByTestId("review-details")).toBeVisible();
    await expect(admin).toContainText("fx-20261217-fict-infer");
    await expect(admin).toContainText("取得日時");
    await expect(admin).toContainText("公開目標");
    // Reviewer roles with Japanese improvement points.
    for (const role of ["事実・出典の審査", "技術・図表・権利の審査", "読者としての審査"]) await expect(admin).toContainText(role);
    await expect(admin).toContainText("KV キャッシュが説明前に使われていた。");
    await expect(admin).toContainText("用語集に追加し、変化の節の直後に比較図を置く。");
    await expect(admin).toContainText("対応済み");
    await expect(admin).not.toContainText("KV cache was used before it was explained.");
  });

  test("version 1 article keeps its old review fields in the collapsed section and has no takeaway", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    await expect(page.getByTestId("takeaway")).toHaveCount(0);
    const admin = page.getByTestId("admin-details");
    await admin.locator("summary").click();
    await expect(admin).toContainText("審査方法");
    await expect(admin.locator("[data-role]")).toHaveCount(0);
  });

  test("fixture banner is neutral test wording", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await expect(page.getByTestId("fixture-banner")).toHaveText("テスト用コンテンツ（公開データではありません）");
    await expect(page.locator(".banner--site")).toHaveText("テスト用コンテンツ（公開データではありません）");
  });
});

test.describe("inline figures", () => {
  test("directive lines become figures placed in reading order and are never printed", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await expect(page.locator("main")).not.toContainText("{{");
    const sequence = await page.locator(".article-main > h2, .article-main > .prose > h2, .article-main > figure").evaluateAll((nodes) =>
      nodes.map((n) =>
        n.tagName === "FIGURE"
          ? `fig:${n.getAttribute("data-diagram-id") ?? n.getAttribute("data-table-id") ?? n.getAttribute("data-chart-id")}`
          : (n.textContent ?? "")
              .replace(/\s+/g, " ")
              .trim()
              .replace(/ (発表元|第三者|TechScope)$/, ""),
      ),
    );
    const at = (key: string) => sequence.findIndex((s) => s.includes(key));
    expect(at("今回の変化")).toBeLessThan(at("fig:fx-infer-before-after"));
    expect(at("fig:fx-infer-before-after")).toBeLessThan(at("なぜ可能になったか"));
    expect(at("なぜ可能になったか")).toBeLessThan(at("fig:fx-infer-pipeline"));
    expect(at("fig:fx-infer-pipeline")).toBeLessThan(at("何に使えるか"));
    expect(at("発表元の主張")).toBeLessThan(at("fig:fx-infer-stats"));
    expect(at("fig:fx-infer-stats")).toBeLessThan(at("独立した検証・反証"));
    expect(at("独立した検証・反証")).toBeLessThan(at("fig:fx-infer-conditions"));
    expect(at("fig:fx-infer-conditions")).toBeLessThan(at("fig:fx-infer-throughput"));
    expect(at("fig:fx-infer-throughput")).toBeLessThan(at("TechScopeの考察"));
  });

  test("a figure listed but not placed renders after the body, not inside it", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const unplaced = page.getByTestId("unplaced-figures");
    await expect(unplaced.locator("[data-diagram-id=fx-infer-architecture]")).toBeVisible();
    await expect(unplaced.locator("[data-diagram-id=fx-infer-investment]")).toBeVisible();
    await expect(unplaced.locator("figure")).toHaveCount(2);
    expect(await Top(page, "[data-testid=unplaced-figures]")).toBeGreaterThan(await Top(page, "[data-chart-id=fx-infer-throughput]"));
    expect(await Top(page, "[data-testid=unplaced-figures]")).toBeLessThan(await Top(page, "#source-details"));
  });

  test("claim sections carry a visible label and a distinct border style, not color alone", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const kinds = { "vendor-claim": "発表元", "independent-verification": "第三者", analysis: "TechScope" } as const;
    const styles = new Set<string>();
    for (const [kind, label] of Object.entries(kinds)) {
      const heading = page.locator(`h2[data-claim=${kind}]`);
      await expect(heading.locator(".claim-badge")).toHaveText(label);
      styles.add(await heading.evaluate((el) => getComputedStyle(el).borderLeftStyle));
      expect(await heading.evaluate((el) => getComputedStyle(el, "::before").content)).not.toBe("none");
    }
    expect(styles.size).toBe(3);
  });

  test("glossary: first use of a term links to its definition and the glossary block lists it", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await ScrollThrough(page);
    await page.waitForFunction(() => window.scrollY === 0);
    const term = page.locator("a.term", { hasText: "KV キャッシュ" });
    await expect(term).toHaveCount(1);
    await expect(term).toHaveAttribute("href", "#glossary-0");
    await expect(page.getByTestId("glossary")).toContainText("言語モデルが文章を生成する途中で作る内部の計算結果");
    await term.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#glossary-0$/);
    await expect(page.locator("#glossary-0")).toBeInViewport();
  });

  test("citations and source entries give direct access to the sources", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await page.locator("a.citation", { hasText: "[S3]" }).first().click();
    await expect(page.locator("#src-S3")).toBeInViewport();
    const link = page.locator("#src-S3 a.external");
    await expect(link).toHaveAttribute("href", "https://example.com/fictional/independent-infer-benchmark");
    await expect(page.locator("#src-S3")).toContainText("参照箇所");
    // Retrieval times are administrative.
    await expect(page.locator("#src-S3")).not.toContainText("取得日時");
    await expect(page.locator("[data-diagram-id=fx-infer-stats] .figure-sources a").first()).toHaveAttribute("href", "#src-S1");
  });
});

test.describe("table of contents", () => {
  test("is sticky beside the article on wide screens and collapsed on phones", async ({ page, isMobile }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const toc = page.getByTestId("toc");
    await expect(toc).toBeVisible();
    const details = toc.locator("details");
    if (isMobile) {
      await expect(details).not.toHaveAttribute("open", "");
      await toc.locator("summary").click();
      await expect(toc.getByRole("link", { name: "何が起きたか" })).toBeVisible();
    } else {
      await expect(details).toHaveAttribute("open", "");
      expect(await toc.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
      await page.evaluate(() => window.scrollTo(0, 2500));
      await expect(toc).toBeInViewport();
      await toc.getByRole("link", { name: "限界・不確実性" }).click();
      await expect(page).toHaveURL(/#sec-\d+$/);
    }
  });
});

test.describe("corrections", () => {
  test("a past article shows a visible notice derived from the later issue", async ({ page }) => {
    await page.goto(`${BASE}articles/fx-20261216-fict-chip/`);
    const notice = page.getByTestId("correction-notices");
    await expect(notice).toBeVisible();
    await expect(notice.getByRole("heading", { name: "訂正・補足" })).toBeVisible();
    await expect(notice).toContainText("2026-12-18");
    await expect(notice).toContainText("補足");
    await expect(notice).toContainText("第三者機関による独立測定が公表された");
    const link = notice.getByRole("link", { name: /訂正を掲載した号/ });
    await expect(link).toHaveAttribute("href", `${BASE}daily/2026-12-17/#corrections`);
    await link.click();
    await expect(page).toHaveURL(`${BASE}daily/2026-12-17/#corrections`);
    await expect(page.locator("#corrections")).toBeInViewport();
  });

  test("an article without corrections shows no notice, and the issue lists its own corrections", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await expect(page.getByTestId("correction-notices")).toHaveCount(0);
    await page.goto(`${BASE}daily/2026-12-17/`);
    const notice = page.getByTestId("correction-notices");
    await expect(notice.getByRole("heading", { name: "この号の訂正・補足" })).toBeVisible();
    await expect(notice.locator("li")).toHaveCount(2);
    await expect(notice.getByRole("link", { name: /ゼロ・テスト|チップ/ }).first()).toBeVisible();
    await expect(notice).toContainText("軽微な訂正");
    await expect(notice).toContainText("遅延の単位表記が訂正された");
  });

  test("the past issue page itself is not modified by the later correction", async ({ page }) => {
    await page.goto(`${BASE}daily/2026-12-16/`);
    await expect(page.getByTestId("correction-notices")).toHaveCount(0);
  });
});

test.describe("scanning pages", () => {
  test("issue page lists article summaries and keeps administrative data collapsed", async ({ page }) => {
    await page.goto(`${BASE}daily/2026-12-17/`);
    await expect(page.locator("[data-article-id=fx-20261217-fict-infer] .card-summary")).toContainText("リクエスト間で計算済みの途中結果");
    await expect(page.locator("[data-article-id=fx-20261217-fict-patch] .card-summary")).toContainText("修正版 120");
    const admin = page.getByTestId("admin-details");
    await expect(admin).not.toHaveAttribute("open", "");
    await admin.locator("summary").click();
    await expect(admin.getByTestId("review-details")).toContainText("読者としての審査");
    // Version 1 issue still shows summaries taken from the 概要 section.
    await page.goto(`${BASE}daily/2026-12-16/`);
    await expect(page.locator("[data-article-id=fx-20261216-nova-one-eval] .card-summary")).not.toBeEmpty();
  });

  test("home page cards show summaries", async ({ page }) => {
    await page.goto(BASE);
    await expect(page.locator("[data-issue-id=daily-2026-12-17] p", { hasText: "スキーマ v2 のテスト用日刊号" }).first()).toBeVisible();
    await expect(page.locator("#major-topics ~ ul [data-article-id=fx-20261217-fict-infer] .card-summary")).toContainText("架空の推論エンジン 2.0");
  });

  test("previous and next article links lead between neighbours", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await page.getByRole("link", { name: /次の記事/ }).click();
    await expect(page).toHaveURL(`${BASE}${V2_PATCH_ARTICLE}`);
    await page.getByRole("link", { name: /前の記事/ }).click();
    await expect(page).toHaveURL(`${BASE}${V2_ARTICLE}`);
  });

  test("version 2 page content stays inside the viewport width (no horizontal page scroll)", async ({ page }) => {
    for (const path of [V2_ARTICLE, V2_PATCH_ARTICLE, "daily/2026-12-17/"]) {
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState("networkidle");
      await ScrollThrough(page);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
    }
  });
});
