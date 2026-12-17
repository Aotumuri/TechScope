// Issue asset handling: lists allowed files under an issue's Assets/ directory and rejects active content in SVG files.
import fs from "node:fs";
import path from "node:path";
import { IsPlainFile } from "../../Scripts/Lib/PathSafety.ts";

/** Allowed asset file name pattern (matches the Markdown image rule). */
export const ASSET_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*\.(svg|webp|png|jpg|jpeg)$/;

/**
 * Checks SVG text for scripts, event handlers, external references and foreign objects.
 *
 * @param svg - SVG source text.
 * @returns A rejection reason, or null when the SVG looks inert.
 */
export function FindSvgProblem(svg: string): string | null {
  if (/<\s*script/i.test(svg)) return "script element";
  if (/<\s*foreignObject/i.test(svg)) return "foreignObject element";
  if (/\son[a-z]+\s*=/i.test(svg)) return "event handler attribute";
  if (/javascript:/i.test(svg)) return "javascript: URL";
  if (/(?:xlink:)?href\s*=\s*["']\s*(?!#)/i.test(svg)) return "external reference";
  if (/@import|url\(\s*["']?\s*(?!#)/i.test(svg)) return "external CSS reference";
  return null;
}

/**
 * Lists the asset files of an issue.
 *
 * @param issueDir - Absolute issue directory.
 * @returns File names (sorted) that match the allowed pattern and are regular files.
 */
export function ListIssueAssets(issueDir: string): string[] {
  const dir = path.join(issueDir, "Assets");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => ASSET_NAME.test(name) && IsPlainFile(path.join(dir, name)))
    .sort();
}

/**
 * Reads an asset, applying the SVG safety check.
 *
 * @param issueDir - Absolute issue directory.
 * @param name - Asset file name from ListIssueAssets.
 * @returns The file bytes.
 * @throws If the file is an SVG with active content.
 */
export function ReadIssueAsset(issueDir: string, name: string): Buffer {
  const bytes = fs.readFileSync(path.join(issueDir, "Assets", name));
  if (name.endsWith(".svg")) {
    const problem = FindSvgProblem(bytes.toString("utf8"));
    if (problem !== null) throw new Error(`Unsafe SVG asset ${name}: ${problem}`);
  }
  return bytes;
}
