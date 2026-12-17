// Route /weekly/rss.xml: RSS feed of weekly issues.
import type { APIRoute } from "astro";
import { RenderFeed } from "../../Lib/Feed.ts";
import { LoadSite } from "../../Lib/Site.ts";

/** Serves the weekly feed. */
export const GET: APIRoute = () => new Response(RenderFeed("weekly", LoadSite().weekly), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
