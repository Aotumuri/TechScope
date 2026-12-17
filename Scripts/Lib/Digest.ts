// Review digest: a fixed, documented SHA-256 definition over the reviewed content of one issue directory.
//
// Definition (version 1):
//   1. Take every file below the issue directory EXCEPT the root file Review.json.
//   2. Sort their posix relative paths in UTF-16 code unit order.
//   3. Compute a per-file hash:
//        - *.json: parse, delete mutable metadata keys (Metadata.json only: see MUTABLE_METADATA_KEYS),
//          then canonical JSON (keys sorted recursively, no whitespace); falls back to raw bytes if unparsable.
//        - *.md: UTF-8 text with BOM removed and CRLF/CR normalized to LF.
//        - everything else (assets): raw bytes.
//      The per-file hash is the lowercase hex SHA-256 of those bytes.
//   4. The digest is "sha256:" + hex SHA-256 of the UTF-8 manifest, one line per file: "<relative path>\0<file hash>\n".
// Symbolic links are never followed: they make digest computation fail.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ListFilesRecursive } from "./PathSafety.ts";

/** Top-level keys of Metadata.json that are mutable runtime records and therefore excluded from the digest. */
export const MUTABLE_METADATA_KEYS: readonly string[] = ["publishedAt"];

/** File at the issue root that holds the review result itself and is excluded from the digest. */
export const REVIEW_FILE_NAME = "Review.json";

/**
 * Serializes a JSON value canonically: object keys sorted recursively, no insignificant whitespace.
 *
 * @param value - Any JSON-compatible value.
 * @returns The canonical JSON text.
 */
export function CanonicalizeJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => CanonicalizeJson(v)).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${CanonicalizeJson(record[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function Sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function NormalizeFileBytes(relPath: string, bytes: Buffer): Buffer | string {
  if (relPath.endsWith(".json")) {
    try {
      const parsed = JSON.parse(bytes.toString("utf8")) as unknown;
      if (relPath === "Metadata.json" && parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        const copy = { ...(parsed as Record<string, unknown>) };
        for (const key of MUTABLE_METADATA_KEYS) delete copy[key];
        return CanonicalizeJson(copy);
      }
      return CanonicalizeJson(parsed);
    } catch {
      return bytes;
    }
  }
  if (relPath.endsWith(".md"))
    return bytes
      .toString("utf8")
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n");
  return bytes;
}

/**
 * Computes the review digest of an issue directory.
 *
 * @param issueDir - Absolute path of the issue directory.
 * @returns The digest string "sha256:<64 hex>".
 * @throws If the directory contains symbolic links or unsupported entries.
 */
export function ComputeIssueDigest(issueDir: string): string {
  const problems: string[] = [];
  const files = ListFilesRecursive(issueDir, problems).filter((f) => f !== REVIEW_FILE_NAME);
  if (problems.length > 0) throw new Error(`Cannot compute digest: ${problems.join("; ")}`);
  const manifest = files.map((rel) => `${rel}\0${Sha256Hex(NormalizeFileBytes(rel, fs.readFileSync(path.join(issueDir, rel))))}\n`).join("");
  return `sha256:${Sha256Hex(manifest)}`;
}
