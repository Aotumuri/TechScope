// Route /sitemap.xml: lists every static page of the site with absolute URLs.
import type { APIRoute } from "astro";
import { EscapeXml } from "../Lib/Feed.ts";
import { AbsoluteUrl } from "../Lib/Paths.ts";
import { CATEGORIES, LoadSite } from "../Lib/Site.ts";

/** Serves the sitemap. */
export const GET: APIRoute = () => {
  const site = LoadSite();
  const paths = ["", "daily/", "weekly/", "search/", "feeds/", ...CATEGORIES.map((c) => `categories/${c}/`), ...site.issues.map((i) => i.path), ...site.articles.map((a) => a.path)];
  const body = paths.map((p) => `  <url><loc>${EscapeXml(AbsoluteUrl(p))}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
