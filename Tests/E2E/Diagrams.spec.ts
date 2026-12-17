// E2E: declarative diagrams (flowchart, architecture, before/after, timeline, stat cards): labels for nature, text alternatives, narrow-screen behavior, table format kinds and chart/table nature badges.
import { expect, test } from "@playwright/test";
import { BASE, V2_ARTICLE, V2_PATCH_ARTICLE, ScrollThrough } from "./Helpers.ts";

test.describe("nature labels", () => {
  test("illustrative diagram shows a prominent label; conceptual shows its own; sourced ones a small badge", async ({ page }) => {
    await page.goto(`${BASE}${V2_PATCH_ARTICLE}`);
    const illustrative = page.locator("[data-diagram-id=fx-patch-example]");
    await expect(illustrative.locator(".nature-note--illustrative")).toBeVisible();
    await expect(illustrative.locator(".nature-note")).toContainText("説明用の例（実測ではありません）");
    const reported = page.locator("[data-diagram-id=fx-patch-timeline]");
    await expect(reported.locator(".nature-note")).toHaveCount(0);
    await expect(reported.locator(".nature-badge")).toHaveText("報告値");
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await expect(page.locator("[data-diagram-id=fx-infer-pipeline] .nature-note--conceptual")).toContainText("概念図");
  });

  test("tables and charts show their nature as a badge", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await expect(page.locator("[data-table-id=fx-infer-conditions] .nature-badge")).toHaveText("報告値");
    await expect(page.locator("[data-chart-id=fx-infer-throughput] .nature-badge")).toHaveText("報告値");
    // Version 1 figures carry no nature label.
    await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
    await expect(page.locator("[data-chart-id=fx-accuracy-bar] .nature-badge, [data-chart-id=fx-accuracy-bar] .nature-note")).toHaveCount(0);
  });
});

test.describe("diagram content and text alternatives", () => {
  test("flowchart: SVG with an accessible name and a text list of steps and branches", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const figure = page.locator("[data-diagram-id=fx-infer-pipeline]");
    const svg = figure.locator("svg[role=img]:visible");
    await expect(svg).toHaveCount(1);
    await expect(svg).toHaveAttribute("aria-label", /共有キャッシュ/);
    await expect(figure.locator("svg:visible .dg-node")).toHaveCount(5);
    const text = figure.locator("details.diagram-text");
    await expect(text.locator("ol")).toBeHidden();
    await text.locator("summary").click();
    await expect(text.locator("ol li")).toHaveCount(5);
    await expect(text.locator("ol li").nth(1)).toContainText("共有キャッシュに一致？");
    await expect(text.locator("ol li").nth(1)).toContainText("はい");
    await expect(figure.locator(".diagram-legend")).toContainText("判断");
  });

  test("architecture: groups, nodes and connections in SVG and in text", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const figure = page.locator("[data-diagram-id=fx-infer-architecture]");
    await expect(figure.locator("svg:visible .dg-group")).toHaveCount(3);
    await expect(figure.locator("svg:visible .dg-node")).toHaveCount(4);
    await figure.locator("summary").click();
    await expect(figure.locator("details.diagram-text")).toContainText("受付層");
    await expect(figure.locator("details.diagram-text")).toContainText("スケジューラ");
    await expect(figure.locator("details.diagram-text")).toContainText("割り当て");
  });

  test("before/after, timeline and stat cards are real lists", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const ba = page.locator("[data-diagram-id=fx-infer-before-after]");
    await expect(ba.locator("section.ba-side")).toHaveCount(2);
    await expect(ba.locator("section.ba-side--before li")).toHaveCount(3);
    await expect(ba.locator("section.ba-side--after")).toContainText("リクエスト間でキャッシュを共有する");
    const cards = page.locator("[data-diagram-id=fx-infer-stats] ul.stat-cards > li");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("約1.6");
    await expect(cards.first()).toContainText("倍");
    await page.goto(`${BASE}${V2_PATCH_ARTICLE}`);
    const items = page.locator("[data-diagram-id=fx-patch-timeline] ol.timeline > li");
    await expect(items).toHaveCount(2);
    await expect(items.first().locator("time")).toHaveAttribute("datetime", "2026-12-17T09:00:00+09:00");
    await expect(items.first()).toContainText("勧告 FICT-2026-0002 公表");
  });

  test("every diagram names its sources with links to the source entries; an invented example says it has none", async ({ page }) => {
    await page.goto(`${BASE}${V2_PATCH_ARTICLE}`);
    const links = page.locator("[data-diagram-id=fx-patch-timeline] > .figure-sources a");
    expect(await links.count()).toBe(2);
    const href = await links.first().getAttribute("href");
    await expect(page.locator(href as string)).toHaveCount(1);
    await expect(page.locator("[data-diagram-id=fx-patch-example] > .figure-sources")).toContainText("出典なし");
  });

  test("table format kinds render as code, badge and check marks with text", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const table = page.locator("[data-table-id=fx-infer-conditions]");
    await table.scrollIntoViewIfNeeded();
    await expect(table.locator("tbody tr").first().locator("td").first().locator(".badge")).toHaveText("Infer 2.0");
    await expect(table.locator("tbody tr").first().locator("code")).toHaveText("kv_cache=shared");
    const check = table.locator("tbody tr").first().locator(".check-mark");
    await expect(check).toHaveText("✓");
    await expect(table.locator("tbody tr").first()).toContainText("はい");
  });
});

test.describe("narrow screens", () => {
  test("diagrams never widen the page; wide drawings scroll inside a focusable region", async ({ page, isMobile }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    await ScrollThrough(page);
    const viewport = page.viewportSize()?.width ?? 0;
    for (const figure of await page.locator("figure.diagram").all()) {
      const box = await figure.boundingBox();
      expect(box && box.x + box.width <= viewport + 1, (await figure.getAttribute("data-diagram-id")) ?? undefined).toBe(true);
    }
    for (const region of await page.locator(".diagram-scroll:visible").all()) {
      await expect(region).toHaveAttribute("tabindex", "0");
      await expect(region).toHaveAttribute("role", "region");
    }
    if (isMobile) {
      // The stacked variant of the pipeline is shown and fits the phone without scrolling.
      const scroll = page.locator("[data-diagram-id=fx-infer-pipeline] .diagram-scroll:visible");
      expect(await scroll.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
  });

  test("node labels are never clipped inside their shapes", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    for (const node of await page.locator("figure.diagram svg:visible .dg-node").all()) {
      const shape = await node.locator("rect, polygon").first().boundingBox();
      const label = await node.locator("text").boundingBox();
      expect(shape && label && label.x >= shape.x - 1 && label.x + label.width <= shape.x + shape.width + 1 && label.y >= shape.y - 1 && label.y + label.height <= shape.y + shape.height + 1).toBe(true);
    }
  });
});
