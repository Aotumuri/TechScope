// CLI: publishes one issue. Default is a dry run; --push commits and pushes. Usage: pnpm publish:issue daily 2026-12-16 [--push]
import path from "node:path";
import { PublishError, PublishIssue } from "./Lib/Publisher.ts";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";

function Main(argv: string[]): number {
  const positional = argv.filter((a) => !a.startsWith("--"));
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  const [edition, id] = positional;
  const usage = "Usage: Publish.ts (daily YYYY-MM-DD | weekly YYYY-Www) [--dry-run | --push]";
  if (!edition || !id || positional.length !== 2 || !["daily", "weekly"].includes(edition) || [...flags].some((f) => !["--dry-run", "--push"].includes(f))) {
    console.error(usage);
    return 2;
  }
  if (flags.has("--push") && flags.has("--dry-run")) {
    console.error("--push and --dry-run are mutually exclusive");
    return 2;
  }
  try {
    const result = PublishIssue({ repoDir: path.resolve(REPOSITORY_ROOT), issueId: `${edition}-${id}`, push: flags.has("--push"), log: (m) => console.log(`[publish] ${m}`) });
    console.log(`[publish] result: ${result.status}${result.commit ? ` ${result.commit}` : ""}`);
    return 0;
  } catch (e) {
    console.error(`[publish] FAILED: ${(e as Error).message}`);
    return e instanceof PublishError ? 1 : 3;
  }
}

process.exit(Main(process.argv.slice(2)));
