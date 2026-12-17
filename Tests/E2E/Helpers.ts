// Shared helpers for the E2E suite: base path handling, link crawling and console-error collection.
import type { Page } from "@playwright/test";

/** The sub-path under which the site is served in tests. */
export const BASE = "/TechScope/";

/** Production site origin used in absolute feed links. */
export const SITE_ORIGIN = "https://aotumuri.github.io";

/** Article IDs of the fictional daily fixture. */
export const FIXTURE_ARTICLES = ["fx-20261216-nova-one-eval", "fx-20261216-fictdb-42", "fx-20261216-fict-advisory", "fx-20261216-fict-chip", "fx-20261216-fict-protocol"];

/**
 * Collects console errors and uncaught page errors of a page.
 *
 * @param page - The page to observe.
 * @returns A live array that receives error texts.
 */
export function CollectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/**
 * Lists the same-site hrefs of a page (resolved, without fragments).
 *
 * @param page - The page to read.
 * @param origin - Origin of the preview server.
 * @returns Absolute URLs on the same origin.
 */
export async function ListInternalLinks(page: Page, origin: string): Promise<string[]> {
  const hrefs = await page.$$eval("a[href], link[href], img[src], script[src]", (nodes) => nodes.map((n) => (n as HTMLAnchorElement).href || (n as HTMLImageElement).src).filter(Boolean));
  return [...new Set(hrefs.filter((h) => h.startsWith(origin)).map((h) => h.split("#")[0] as string))];
}
