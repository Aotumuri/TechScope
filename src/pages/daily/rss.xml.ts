// Route /daily/rss.xml: RSS feed of daily issues.
import type { APIRoute } from "astro";
import { RenderFeed } from "../../Lib/Feed.ts";
import { LoadSite } from "../../Lib/Site.ts";

/** Serves the daily feed. */
export const GET: APIRoute = () => new Response(RenderFeed("daily", LoadSite().daily), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
