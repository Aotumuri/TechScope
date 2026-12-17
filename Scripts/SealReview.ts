// CLI for fixtures and tooling: recomputes the review digest of an issue directory and writes it into its Review.json. Usage: tsx Scripts/SealReview.ts <issueDir>
import fs from "node:fs";
import path from "node:path";
import { ComputeIssueDigest } from "./Lib/Digest.ts";

/**
 * Rewrites draftDigest in <issueDir>/Review.json with the current digest. Real reviews must be produced by independent reviewers; this only seals test fixtures.
 *
 * @param issueDir - Issue directory.
 * @returns The new digest.
 */
export function SealReview(issueDir: string): string {
  const reviewPath = path.join(issueDir, "Review.json");
  const review = JSON.parse(fs.readFileSync(reviewPath, "utf8")) as Record<string, unknown>;
  review.draftDigest = ComputeIssueDigest(issueDir);
  fs.writeFileSync(reviewPath, `${JSON.stringify(review, null, 2)}\n`);
  return review.draftDigest as string;
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: tsx Scripts/SealReview.ts <issueDir>");
    process.exit(2);
  }
  console.log(SealReview(path.resolve(dir)));
}
