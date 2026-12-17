// Route /assets/<issueId>/<file>: serves vetted images from an issue's Assets/ directory.
import type { APIRoute, GetStaticPaths } from "astro";
import { ListIssueAssets, ReadIssueAsset } from "../../../Lib/Assets.ts";
import { LoadSite } from "../../../Lib/Site.ts";

/** Enumerates every asset of every issue. */
export const getStaticPaths = (() => LoadSite().issues.flatMap((issue) => ListIssueAssets(issue.loaded.dir).map((file) => ({ params: { issueId: issue.id, file }, props: { dir: issue.loaded.dir } })))) satisfies GetStaticPaths;

/** Serves one asset file. */
export const GET: APIRoute = ({ params, props }) => new Response(new Uint8Array(ReadIssueAsset(props.dir as string, params.file as string)));
