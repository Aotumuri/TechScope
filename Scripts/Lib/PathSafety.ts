// Path-safety helpers: resolve content-relative paths without escaping their base directory or following symbolic links.
import fs from "node:fs";
import path from "node:path";

/**
 * Checks that a content-relative path is syntactically safe (relative, posix, no traversal, no control characters).
 *
 * @param rel - The relative path string from content.
 * @returns A reason string when unsafe, or null when the path is acceptable.
 */
export function FindUnsafePathReason(rel: string): string | null {
  if (rel.length === 0) return "empty path";
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(rel)) return "control character in path";
  if (rel.includes("\\")) return "backslash in path";
  if (rel.startsWith("/") || /^[A-Za-z]:/.test(rel)) return "absolute path";
  let decoded = rel;
  try {
    decoded = decodeURIComponent(rel);
  } catch {
    return "invalid percent-encoding in path";
  }
  const segments = decoded.split("/");
  if (segments.some((s) => s === ".." || s === "." || s === "")) return "path traversal or empty segment";
  return null;
}

/**
 * Resolves a relative path inside a base directory.
 *
 * @param baseDir - Absolute base directory.
 * @param rel - Relative posix path.
 * @returns The absolute path, or null if the path is unsafe or leaves baseDir.
 */
export function ResolveInsideDir(baseDir: string, rel: string): string | null {
  if (FindUnsafePathReason(rel) !== null) return null;
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, rel);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) return null;
  return resolved;
}

/**
 * Tests whether a path exists and is a regular file that is not a symbolic link.
 *
 * @param absolutePath - Absolute path.
 * @returns True for a plain regular file.
 */
export function IsPlainFile(absolutePath: string): boolean {
  try {
    return fs.lstatSync(absolutePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Lists all files below a directory recursively as sorted posix relative paths, rejecting symbolic links and special files.
 *
 * @param dir - Absolute directory.
 * @param problems - Receives a message for every symbolic link or special entry found (these are skipped).
 * @returns Sorted relative file paths (UTF-16 code unit order).
 */
export function ListFilesRecursive(dir: string, problems: string[] = []): string[] {
  const result: string[] = [];
  const walk = (current: string, prefix: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) problems.push(`${rel}: symbolic links are not allowed`);
      else if (entry.isDirectory()) walk(path.join(current, entry.name), rel);
      else if (entry.isFile()) result.push(rel);
      else problems.push(`${rel}: unsupported file type`);
    }
  };
  walk(dir, "");
  return result.sort();
}
