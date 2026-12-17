// I18n entry point: selects the build-time locale and provides the typed translate function.
import { En } from "./En.ts";
import { Ja } from "./Ja.ts";
import type { MessageKey } from "./Ja.ts";

export type { MessageKey } from "./Ja.ts";

/** Supported UI locales. */
export type Locale = "ja" | "en";

/** The default locale of the site. */
export const DEFAULT_LOCALE: Locale = "ja";

/** All dictionaries by locale. */
export const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { ja: Ja, en: En };

/**
 * Resolves the locale from a raw value, falling back to the default.
 *
 * @param value - Raw locale string, for example from SITE_LOCALE.
 * @returns A supported locale.
 */
export function ResolveLocale(value: string | undefined): Locale {
  return value === "en" || value === "ja" ? value : DEFAULT_LOCALE;
}

/** The locale used for this build (SITE_LOCALE, default ja). */
export const CURRENT_LOCALE: Locale = ResolveLocale(typeof process !== "undefined" ? process.env.SITE_LOCALE : undefined);

/**
 * Translates a message key.
 *
 * @param key - The message key.
 * @param params - Values for `{name}` placeholders.
 * @param locale - Locale override (defaults to the build locale).
 * @returns The localized text.
 */
export function T(key: MessageKey, params: Record<string, string | number> = {}, locale: Locale = CURRENT_LOCALE): string {
  const text = DICTIONARIES[locale][key];
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}

/**
 * Builds a subset of messages for passing to client-side Vue islands.
 *
 * @param keys - Message keys to include.
 * @param locale - Locale override.
 * @returns A plain object of key to text.
 */
export function PickMessages<K extends MessageKey>(keys: readonly K[], locale: Locale = CURRENT_LOCALE): Record<K, string> {
  const result = {} as Record<K, string>;
  for (const key of keys) result[key] = DICTIONARIES[locale][key];
  return result;
}

/**
 * Fills `{name}` placeholders in an already-localized message (used inside islands).
 *
 * @param text - Message text with placeholders.
 * @param params - Placeholder values.
 * @returns The formatted text.
 */
export function Format(text: string, params: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}
