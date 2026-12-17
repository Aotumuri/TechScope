// Route /rss.xml: RSS feed of all issues.
import type { APIRoute } from "astro";
import { RenderFeed } from "../Lib/Feed.ts";
import { LoadSite } from "../Lib/Site.ts";

/** Serves the all-issues feed. */
export const GET: APIRoute = () => new Response(RenderFeed("all", LoadSite().issues), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
