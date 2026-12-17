// URL helpers: every internal link, asset, feed and search URL of the site is built here so the configured base path is honored.

/** Builds site-relative and absolute URLs for a base path and site origin. */
export interface UrlBuilder {
  /** Base path with leading and trailing slash, e.g. /TechScope/. */
  readonly base: string;
  /** Site origin without trailing slash, e.g. https://aotumuri.github.io. */
  readonly site: string;
  /**
   * Builds a root-relative URL under the base path.
   *
   * @param path - Path relative to the site root, e.g. daily/2026-12-16/.
   * @returns For example /TechScope/daily/2026-12-16/.
   */
  Href(path: string): string;
  /**
   * Builds an absolute URL under the site and base path.
   *
   * @param path - Path relative to the site root.
   * @returns For example https://aotumuri.github.io/TechScope/daily/2026-12-16/.
   */
  Absolute(path: string): string;
}

/**
 * Normalizes a base path to "/name/" form.
 *
 * @param value - Raw base such as "/TechScope", "TechScope/" or "/".
 * @returns Base with exactly one leading and trailing slash ("/" for the root).
 */
export function NormalizeBase(value: string | undefined): string {
  const trimmed = (value ?? "/").trim().replace(/^\/+|\/+$/g, "");
  return trimmed === "" ? "/" : `/${trimmed}/`;
}

/**
 * Creates a URL builder.
 *
 * @param base - Base path (normalized internally).
 * @param site - Site origin; a trailing slash is removed.
 * @returns The builder.
 */
export function CreateUrlBuilder(base: string | undefined, site: string | undefined): UrlBuilder {
  const normalizedBase = NormalizeBase(base);
  const origin = (site ?? "https://aotumuri.github.io").replace(/\/+$/, "");
  const Href = (path: string): string => normalizedBase + path.replace(/^\/+/, "");
  return { base: normalizedBase, site: origin, Href, Absolute: (path) => origin + Href(path) };
}

/** The builder configured by Astro's `base` and `site` options. */
export const Urls: UrlBuilder = CreateUrlBuilder(import.meta.env?.BASE_URL, import.meta.env?.SITE);

/** Root-relative URL under the configured base path. */
export const Href = (path: string): string => Urls.Href(path);

/** Absolute URL under the configured site and base path. */
export const AbsoluteUrl = (path: string): string => Urls.Absolute(path);

/**
 * Returns the site-relative path of a daily issue page.
 *
 * @param date - Target date YYYY-MM-DD.
 * @returns For example daily/2026-12-16/.
 */
export function DailyPath(date: string): string {
  return `daily/${date}/`;
}

/**
 * Returns the site-relative path of a weekly issue page.
 *
 * @param isoWeek - ISO week key such as 2026-W51.
 * @returns For example weekly/2026-W51/.
 */
export function WeeklyPath(isoWeek: string): string {
  return `weekly/${isoWeek}/`;
}

/**
 * Returns the site-relative path of an article's permanent page.
 *
 * @param articleId - Stable article ID.
 * @returns For example articles/fx-20261216-nova-one-eval/.
 */
export function ArticlePath(articleId: string): string {
  return `articles/${articleId}/`;
}
