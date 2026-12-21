// CLI: the pre-publish gate. Validates an issue directory exactly as CI would (merged into a copy of the real Content/) and exits non-zero on any error. Usage: tsx Scripts/Preflight.ts <issueDir>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";

/**
 * Maps an issue ID to its path below Content/.
 *
 * @param issueId - For example daily-2026-12-20 or weekly-2026-W51.
 * @returns The relative path, for example Daily/2026/12/20, or null when the ID is malformed.
 */
export function ResolveIssuePath(issueId: string): string | null {
  const daily = /^daily-(\d{4})-(\d{2})-(\d{2})$/.exec(issueId);
  if (daily) return path.posix.join("Daily", daily[1]!, daily[2]!, daily[3]!);
  const weekly = /^weekly-(\d{4})-(W\d{2})$/.exec(issueId);
  if (weekly) return path.posix.join("Weekly", weekly[1]!, weekly[2]!);
  return null;
}

/**
 * Copies the real Content/ and the issue into a scratch root, then runs the validator on it.
 *
 * @param issueDir - Directory holding the exact files that will be committed.
 * @returns The validator's exit code.
 */
export function RunPreflight(issueDir: string): number {
  const metadata = JSON.parse(fs.readFileSync(path.join(issueDir, "Metadata.json"), "utf8")) as { issueId?: string };
  const relPath = ResolveIssuePath(metadata.issueId ?? "");
  if (!relPath) {
    console.error(`Preflight: malformed issueId in Metadata.json: ${String(metadata.issueId)}`);
    return 1;
  }
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "TechScopePreflight"));
  try {
    fs.cpSync(path.join(REPOSITORY_ROOT, "Content"), scratch, { recursive: true });
    fs.rmSync(path.join(scratch, relPath), { recursive: true, force: true });
    fs.cpSync(issueDir, path.join(scratch, relPath), { recursive: true });
    const result = spawnSync("pnpm", ["exec", "tsx", "Scripts/Validate.ts", "--content", scratch], { cwd: REPOSITORY_ROOT, stdio: "inherit" });
    return result.status ?? 1;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: tsx Scripts/Preflight.ts <issueDir>");
    process.exit(2);
  }
  const code = RunPreflight(path.resolve(dir));
  console.log(code === 0 ? "PREFLIGHT PASS" : "PREFLIGHT FAIL: do not publish");
  process.exit(code);
}
