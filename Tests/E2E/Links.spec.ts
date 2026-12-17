// E2E: crawls every internal link, asset, feed and sitemap URL of the built site under /TechScope/ and fails on any 404 or off-base link.
import { expect, test } from "@playwright/test";
import { BASE, ListInternalLinks, SITE_ORIGIN } from "./Helpers.ts";

test("crawl: all internal links resolve and stay under the base path", async ({ page, baseURL, request }) => {
  const origin = baseURL as string;
  const queue = [`${origin}${BASE}`, `${origin}${BASE}404.html`];
  const seen = new Set<string>();
  const bad: string[] = [];
  const off: string[] = [];
  while (queue.length > 0) {
    const url = queue.shift() as string;
    if (seen.has(url)) continue;
    seen.add(url);
    const res = await request.get(url);
    if (res.status() !== 200) {
      bad.push(`${res.status()} ${url}`);
      continue;
    }
    if (!/text\/html/.test(res.headers()["content-type"] ?? "")) continue;
    await page.goto(url);
    for (const link of await ListInternalLinks(page, origin)) {
      if (!new URL(link).pathname.startsWith(BASE)) off.push(`${url} -> ${link}`);
      if (!seen.has(link)) queue.push(link);
    }
  }
  expect(bad, "non-200 responses").toEqual([]);
  expect(off, "links outside the base path").toEqual([]);
  expect(seen.size).toBeGreaterThan(20);
});

test("sitemap URLs are absolute under the site base and exist locally", async ({ request, baseURL }) => {
  const xml = await (await request.get(`${BASE}sitemap.xml`)).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] as string);
  expect(locs.length).toBeGreaterThan(10);
  for (const loc of locs) {
    expect(loc.startsWith(`${SITE_ORIGIN}${BASE}`)).toBe(true);
    expect((await request.get(`${baseURL}${new URL(loc).pathname}`)).status()).toBe(200);
  }
});

test("content outside the base path is not served (no root-relative leakage)", async ({ request, baseURL }) => {
  expect((await request.get(`${baseURL}/daily/2026-12-16/`)).status()).toBe(404);
});

test("issue/article/prev-next/related links resolve", async ({ page }) => {
  await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
  await page.getByRole("link", { name: "【架空】フィクト DB 4.2 がリリース" }).first().click();
  await expect(page).toHaveURL(`${BASE}articles/fx-20261216-fictdb-42/`);
  await page.getByRole("link", { name: /前の記事/ }).click();
  await expect(page).toHaveURL(`${BASE}articles/fx-20261216-nova-one-eval/`);
  await page.getByRole("link", { name: /次の記事/ }).click();
  await expect(page).toHaveURL(`${BASE}articles/fx-20261216-fictdb-42/`);
});

test("citations link to the source entry and sources open external https URLs", async ({ page }) => {
  await page.goto(`${BASE}articles/fx-20261216-nova-one-eval/`);
  const citation = page.locator("a.citation").first();
  await expect(citation).toHaveAttribute("href", "#src-S1");
  await citation.click();
  await expect(page.locator("#src-S1")).toBeInViewport();
  const external = page.locator("#src-S1 a.external");
  await expect(external).toHaveAttribute("href", "https://example.com/fictional/nova-one-report");
  await expect(external).toHaveAttribute("rel", /noopener/);
});

test("weekly links the daily and article links across issues", async ({ page }) => {
  await page.goto(`${BASE}weekly/2026-W51/`);
  await page
    .getByRole("link", { name: /日刊 2026-12-16/ })
    .first()
    .click();
  await expect(page).toHaveURL(`${BASE}daily/2026-12-16/`);
  await expect(page.getByRole("heading", { name: "関連する号" })).toBeVisible();
  await page.goto(`${BASE}articles/fx-2026w51-eval-trends/`);
  await page.locator(".prose a", { hasText: "ノーヴァ・ワンの記事" }).click();
  await expect(page).toHaveURL(`${BASE}articles/fx-20261216-nova-one-eval/`);
  await expect(page.getByRole("heading", { name: "この記事を関連として挙げている記事" })).toBeVisible();
});
