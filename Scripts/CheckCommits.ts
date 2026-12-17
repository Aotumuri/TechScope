// CI helper: verifies that every non-merge commit in a range carries the required Co-Authored-By trailer. Usage: tsx Scripts/CheckCommits.ts <base>..<head> | --base <sha> --head <sha>
import { CheckCommitMessage, ReadCoauthor } from "./Lib/CommitMessage.ts";
import { RunGit } from "./Lib/Git.ts";
import { REPOSITORY_ROOT } from "./Lib/SchemaRegistry.ts";

/** One commit that failed the check. */
export interface CommitFailure {
  sha: string;
  subject: string;
  problems: string[];
}

/**
 * Checks all non-merge commits of a range.
 *
 * @param repoDir - Repository directory.
 * @param base - Exclusive base revision; empty or all zeros means "only check head".
 * @param head - Inclusive head revision.
 * @param coauthor - Required co-author, "Name <email>".
 * @returns The commits that violate the rules and the number checked.
 */
export function CheckCommitRange(repoDir: string, base: string, head: string, coauthor: string): { checked: number; failures: CommitFailure[] } {
  const isZero = base === "" || /^0+$/.test(base);
  const listing = isZero ? RunGit(repoDir, ["rev-list", "--parents", "-n", "1", head]) : RunGit(repoDir, ["rev-list", "--parents", `${base}..${head}`]);
  const failures: CommitFailure[] = [];
  let checked = 0;
  for (const line of listing.split("\n").filter(Boolean)) {
    const [sha, ...parents] = line.split(" ") as [string, ...string[]];
    if (parents.length > 1) continue; // merge commits are allowed
    checked++;
    const message = RunGit(repoDir, ["log", "-1", "--format=%B", sha]);
    const problems = CheckCommitMessage(message, coauthor);
    if (problems.length > 0) failures.push({ sha, subject: message.split("\n")[0] ?? "", problems });
  }
  return { checked, failures };
}

function Main(argv: string[]): number {
  let base = "";
  let head = "HEAD";
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    if (arg === "--base") base = argv[++i] ?? "";
    else if (arg === "--head") head = argv[++i] ?? "HEAD";
    else if (arg.includes("..")) [base, head] = arg.split("..") as [string, string];
    else {
      console.error("Usage: CheckCommits.ts <base>..<head> | --base <sha> --head <sha>");
      return 2;
    }
  }
  const coauthor = ReadCoauthor(REPOSITORY_ROOT);
  if (!coauthor) {
    console.error("No CLAUDE_COAUTHOR configured in the environment or .claude/settings.json");
    return 2;
  }
  const { checked, failures } = CheckCommitRange(REPOSITORY_ROOT, base, head, coauthor);
  for (const f of failures) console.error(`ERROR ${f.sha.slice(0, 10)} "${f.subject}": ${f.problems.join("; ")}`);
  console.log(`${failures.length === 0 ? "OK" : "FAIL"}: ${checked} commit(s) checked, ${failures.length} failure(s)`);
  return failures.length === 0 ? 0 : 1;
}

if (process.argv[1] && process.argv[1] === new URL(import.meta.url).pathname) process.exit(Main(process.argv.slice(2)));
