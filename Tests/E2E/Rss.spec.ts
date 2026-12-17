// E2E: RSS feeds are well-formed, use immutable issue IDs as GUID, absolute links under the site base and match served pages.
import { expect, test } from "@playwright/test";
import { BASE, SITE_ORIGIN } from "./Helpers.ts";

const FEEDS = [
  { path: "rss.xml", guids: ["daily-2026-12-17", "daily-2026-12-16", "weekly-2026-W51"] },
  { path: "daily/rss.xml", guids: ["daily-2026-12-17", "daily-2026-12-16"] },
  { path: "weekly/rss.xml", guids: ["weekly-2026-W51"] },
];

test.describe("rss", () => {
  for (const feed of FEEDS) {
    test(`valid RSS 2.0: ${feed.path}`, async ({ page, baseURL }) => {
      const res = await page.request.get(`${BASE}${feed.path}`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toMatch(/xml/);
      const xml = await res.text();
      const parsed = await page.evaluate((text) => {
        const doc = new DOMParser().parseFromString(text, "application/xml");
        if (doc.querySelector("parsererror")) return { error: doc.querySelector("parsererror")?.textContent };
        const text1 = (el: Element, sel: string) => el.querySelector(sel)?.textContent ?? null;
        const channel = doc.querySelector("channel") as Element;
        return {
          root: doc.documentElement.tagName,
          version: doc.documentElement.getAttribute("version"),
          channel: { title: text1(channel, ":scope > title"), link: text1(channel, ":scope > link"), description: text1(channel, ":scope > description"), self: channel.getElementsByTagName("atom:link")[0]?.getAttribute("href") ?? null },
          items: [...doc.querySelectorAll("item")].map((i) => ({ title: text1(i, "title"), link: text1(i, "link"), guid: text1(i, "guid"), permalink: i.querySelector("guid")?.getAttribute("isPermaLink"), pubDate: text1(i, "pubDate"), description: text1(i, "description") })),
        };
      }, xml);
      expect(parsed).not.toHaveProperty("error");
      expect(parsed.root).toBe("rss");
      expect(parsed.version).toBe("2.0");
      expect(parsed.channel?.title).toBeTruthy();
      expect(parsed.channel?.link).toBe(`${SITE_ORIGIN}${BASE}`);
      expect(parsed.channel?.self).toBe(`${SITE_ORIGIN}${BASE}${feed.path}`);
      expect((parsed.items ?? []).map((i) => i.guid).sort()).toEqual([...feed.guids].sort());
      for (const item of parsed.items ?? []) {
        expect(item.permalink).toBe("false");
        expect(item.link).toMatch(new RegExp(`^${SITE_ORIGIN}${BASE}(daily|weekly)/[^/]+/$`));
        expect(item.pubDate).toMatch(/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} \+0900$/);
        expect(Number.isNaN(Date.parse(item.pubDate ?? ""))).toBe(false);
        expect(item.description).toBeTruthy();
        expect(item.description).toContain(item.link);
        // The absolute link maps to a real page of this build.
        const local = await page.request.get(`${baseURL}${new URL(item.link as string).pathname}`);
        expect(local.status()).toBe(200);
      }
    });
  }

  test("feeds are advertised for autodiscovery with the base path", async ({ page }) => {
    await page.goto(BASE);
    const hrefs = await page.locator('link[rel=alternate][type="application/rss+xml"]').evaluateAll((ls) => ls.map((l) => l.getAttribute("href")));
    expect(hrefs).toEqual([`${BASE}rss.xml`, `${BASE}daily/rss.xml`, `${BASE}weekly/rss.xml`]);
  });
});
