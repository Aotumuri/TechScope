// E2E: glossary tooltip: hover, keyboard focus, Escape, tap on touch devices, hoverable content, viewport containment and flip, reduced motion, and the no-script fallback.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { BASE, V2_ARTICLE, ScrollThrough } from "./Helpers.ts";

const TERM = "a.term >> nth=0";

test.describe("glossary tooltip (pointer and keyboard)", () => {
  test.skip(({ isMobile }) => isMobile, "pointer behavior is covered on the desktop project");

  test("hover shows term, reading, original term and definition above the term; leaving hides it", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const term = page.locator(TERM);
    const tip = page.locator("#glossary-tooltip");
    await expect(tip).toBeHidden();
    await term.hover();
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute("role", "tooltip");
    await expect(tip).toContainText("KV キャッシュ");
    await expect(tip).toContainText("ケーブイキャッシュ");
    await expect(tip).toContainText("key-value cache");
    await expect(tip).toContainText("言語モデルが文章を生成する途中で作る内部の計算結果");
    await expect(term).toHaveAttribute("aria-describedby", "glossary-tooltip");
    await expect(tip).toHaveAttribute("data-side", "top");
    await page.waitForTimeout(400);
    const firstTop = await term.evaluate((el) => (el.getClientRects()[0] as DOMRect).top);
    const g = await tip.boundingBox();
    expect((g?.y ?? 0) + (g?.height ?? 0)).toBeLessThanOrEqual(firstTop + 1);
    // The native title is removed once the script runs so the browser does not show a second bubble.
    await expect(term).not.toHaveAttribute("title", /.+/);
    await page.mouse.move(5, 5);
    await expect(tip).toBeHidden();
    await expect(term).toHaveAttribute("aria-describedby", /glossary-0-def/);
  });

  test("the pointer can move onto the tooltip without it disappearing, and it causes no layout shift", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const term = page.locator(TERM);
    const tip = page.locator("#glossary-tooltip");
    await ScrollThrough(page);
    const before = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
    await term.scrollIntoViewIfNeeded();
    const next = await term.evaluate((el) => (el.nextElementSibling ?? el.parentElement)?.getBoundingClientRect().top ?? 0);
    await term.hover();
    await expect(tip).toBeVisible();
    const box = await tip.boundingBox();
    await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + (box?.height ?? 0) / 2, { steps: 8 });
    await page.waitForTimeout(400);
    await expect(tip).toBeVisible();
    const after = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
    expect(after.w).toBe(before.w);
    expect(after.h).toBe(before.h);
    expect(await term.evaluate((el) => (el.nextElementSibling ?? el.parentElement)?.getBoundingClientRect().top ?? 0)).toBe(next);
    await page.mouse.move(5, 5);
    await expect(tip).toBeHidden();
  });

  test("keyboard focus shows it and Escape dismisses it without moving focus", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const term = page.locator(TERM);
    const tip = page.locator("#glossary-tooltip");
    await term.focus();
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(term).toBeFocused();
    // Enter still follows the link to the glossary entry.
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#glossary-0$/);
  });

  test("hover tooltip flips below the term when there is no room above", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const term = page.locator(TERM);
    await term.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, 0));
    // Put the term at the very top of the viewport.
    const y = await term.evaluate((el) => el.getBoundingClientRect().top);
    await page.evaluate((dy) => window.scrollBy(0, dy), y - 2);
    await term.hover();
    const tip = page.locator("#glossary-tooltip");
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute("data-side", "bottom");
    await page.waitForTimeout(400);
    // The term may wrap over lines: the tooltip is placed relative to its first line box.
    const firstLine = await term.evaluate((el) => {
      const r = el.getClientRects()[0] as DOMRect;
      return r.top + r.height;
    });
    expect((await tip.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(firstLine);
  });

  test("reduced motion removes the slide transition", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const duration = await page.locator("#glossary-tooltip").evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration).toMatch(/^0s(, 0s)*$/);
  });

  test("normal motion slides and fades in (transition declared)", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const style = await page.locator("#glossary-tooltip").evaluate((el) => getComputedStyle(el).transitionProperty);
    expect(style).toContain("transform");
    expect(style).toContain("opacity");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`axe: no serious or critical violations with the tooltip open (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${BASE}${V2_ARTICLE}`);
      await page.locator(TERM).hover();
      await expect(page.locator("#glossary-tooltip")).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
      expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});

test.describe("glossary tooltip (touch)", () => {
  test.skip(({ isMobile }) => !isMobile, "touch behavior needs a touch project");

  test("a tap opens the tooltip instead of navigating; tapping elsewhere closes it; it stays inside the viewport", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const tip = page.locator("#glossary-tooltip");
    const term = page.locator(TERM);
    await term.scrollIntoViewIfNeeded();
    await term.tap();
    await expect(tip).toBeVisible();
    expect(page.url()).not.toContain("#glossary-0");
    await expect(tip.locator(".term-tooltip-more")).toHaveAttribute("href", "#glossary-0");
    const box = await tip.boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // A second tap on the term closes it; a tap elsewhere closes it too.
    await term.tap();
    await expect(tip).toBeHidden();
    await term.tap();
    await expect(tip).toBeVisible();
    await page.locator("h1").tap();
    await expect(tip).toBeHidden();
  });

  test("the tooltip never leaves the viewport for any term", async ({ page }) => {
    await page.goto(`${BASE}${V2_ARTICLE}`);
    const count = await page.locator("a.term").count();
    for (let i = 0; i < count; i++) {
      const term = page.locator("a.term").nth(i);
      await term.scrollIntoViewIfNeeded();
      await term.tap();
      const tip = page.locator("#glossary-tooltip");
      await expect(tip).toBeVisible();
      const box = await tip.boundingBox();
      const view = await page.evaluate(() => ({ w: document.documentElement.clientWidth, h: window.innerHeight }));
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(view.w);
      expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(view.h);
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
    }
  });
});
