// E2E: Pagefind search for Japanese words, English terms, abbreviations and original titles, under the /TechScope/ sub-path.
import { expect, test, type Page } from "@playwright/test";
import { BASE, CollectErrors } from "./Helpers.ts";

async function Search(page: Page, query: string): Promise<void> {
  await page.goto(`${BASE}search/`);
  await page.getByRole("searchbox", { name: "検索語" }).fill(query);
  await page.getByRole("button", { name: "検索", exact: true }).click();
}

test.describe("search", () => {
  const cases: { query: string; expectUrl: string; note: string }[] = [
    { query: "評価", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "Japanese common noun" },
    { query: "ノーヴァ", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "Japanese proper noun (katakana)" },
    { query: "ノーヴァ・ワン", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "Japanese proper noun with middle dot" },
    { query: "脆弱性", expectUrl: "articles/fx-20261216-fict-advisory/", note: "Japanese tag/term" },
    { query: "Nova One", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "English term" },
    { query: "FICT-2026-0001", expectUrl: "articles/fx-20261216-fict-advisory/", note: "identifier" },
    { query: "FictQA", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "English abbreviation in body" },
    { query: "LLM", expectUrl: "articles/fx-20261216-nova-one-eval/", note: "abbreviation in tags" },
    { query: "Fictional DB 4.2 Release Notes", expectUrl: "articles/fx-20261216-fictdb-42/", note: "original title" },
    { query: "Draft-Fict-07", expectUrl: "articles/fx-20261216-fict-protocol/", note: "title token" },
  ];
  for (const c of cases) {
    test(`finds "${c.query}" (${c.note})`, async ({ page }) => {
      const errors = CollectErrors(page);
      await Search(page, c.query);
      const results = page.getByTestId("search-results");
      await expect(results).toBeVisible();
      const hrefs = await results.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      expect(hrefs, `results for ${c.query}`).toContain(`${BASE}${c.expectUrl}`);
      expect(errors).toEqual([]);
    });
  }

  test("result links honor the base path and open the page", async ({ page }) => {
    await Search(page, "評価");
    const first = page.getByTestId("search-results").locator("a").first();
    expect((await first.getAttribute("href"))?.startsWith(BASE)).toBe(true);
    await first.click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(new URL(page.url()).pathname.startsWith(BASE)).toBe(true);
  });

  test("home search form hands the query to the search page", async ({ page }) => {
    await page.goto(BASE);
    await page.getByRole("searchbox", { name: "検索語" }).fill("Nova");
    await page.getByRole("button", { name: "検索", exact: true }).click();
    await expect(page).toHaveURL(`${BASE}search/?q=Nova`);
    await expect(page.getByTestId("search-results")).toBeVisible();
  });

  test("no hit shows a message and no all-articles JSON is requested", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (r) => requests.push(r.url()));
    await Search(page, "存在しない語zzzqqq");
    await expect(page.getByTestId("search-status")).toContainText("一致するページはありません");
    expect(requests.filter((u) => /articles?\.json|all.*\.json/i.test(u))).toEqual([]);
  });

  test("type filter limits to issues", async ({ page }) => {
    await page.goto(`${BASE}search/?q=評価`);
    await expect(page.getByTestId("search-results")).toBeVisible();
    await page.getByLabel("種類").selectOption("issue");
    const hrefs = () =>
      page
        .getByTestId("search-results")
        .locator("a")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    await expect.poll(async () => (await hrefs()).length > 0 && (await hrefs()).every((h) => /\/(daily|weekly)\/[^/]+\/$/.test(h))).toBe(true);
  });
});
