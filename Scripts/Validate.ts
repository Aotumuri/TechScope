// CLI: validates issue content and exits non-zero on any error. Usage: pnpm validate [--content <dir>] [--fixtures <dir>] [--partial]
import path from "node:path";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";
import { ValidateContentRoot } from "./Lib/Validator.ts";
import type { FixtureMode, Problem } from "./Lib/Types.ts";

function PrintProblems(label: string, problems: Problem[], mark: string): void {
  for (const p of problems) console.error(`${mark} [${label}] ${p.file}: ${p.message}`);
}

function Main(argv: string[]): number {
  const targets: { dir: string; mode: FixtureMode }[] = [];
  let partial = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--content") targets.push({ dir: path.resolve(argv[++i] ?? ""), mode: "forbid" });
    else if (arg === "--fixtures") targets.push({ dir: path.resolve(argv[++i] ?? ""), mode: "require" });
    else if (arg === "--partial") partial = true;
    else if (arg === "--help" || arg === "-h") {
      console.log("Usage: validate [--content <dir>]... [--fixtures <dir>]... [--partial]\n--partial: the directory holds only some issues (e.g. a private draft); unresolved correction targets then only warn.\nDefaults to Content/ (fixtures forbidden), Tests/Fixtures and Tests/Samples (fixtures required).");
      return 0;
    } else {
      console.error(`Unknown argument: ${String(arg)}`);
      return 2;
    }
  }
  if (targets.length === 0) {
    targets.push({ dir: path.join(REPOSITORY_ROOT, "Content"), mode: "forbid" });
    targets.push({ dir: path.join(REPOSITORY_ROOT, "Tests", "Fixtures"), mode: "require" });
    targets.push({ dir: path.join(REPOSITORY_ROOT, "Tests", "Samples"), mode: "require" });
  }
  let failed = false;
  for (const target of targets) {
    const label = `${path.relative(REPOSITORY_ROOT, target.dir) || "."} (${target.mode === "forbid" ? "real content" : "fixtures"})`;
    const report = ValidateContentRoot(target.dir, { fixtureMode: target.mode, partial });
    PrintProblems(label, report.warnings, "warning:");
    PrintProblems(label, report.errors, "ERROR:");
    console.log(`${report.ok ? "OK  " : "FAIL"} ${label}: ${report.issues.length} issue(s), ${report.errors.length} error(s), ${report.warnings.length} warning(s)`);
    if (!report.ok) failed = true;
  }
  return failed ? 1 : 0;
}

process.exit(Main(process.argv.slice(2)));
