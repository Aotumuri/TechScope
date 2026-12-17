// Astro configuration: static output, Vue islands, GitHub Pages sub-path base and an overridable output directory.
import { defineConfig } from "astro/config";
import vue from "@astrojs/vue";

/**
 * Normalizes a base path to the form "/name/" (or "/" for the site root).
 *
 * @param {string | undefined} value - Raw SITE_BASE value.
 * @returns {string} Base path with exactly one leading and one trailing slash.
 */
function normalizeBase(value) {
  const trimmed = (value ?? "/TechScope/").trim().replace(/^\/+|\/+$/g, "");
  return trimmed === "" ? "/" : `/${trimmed}/`;
}

export default defineConfig({
  site: process.env.SITE_URL ?? "https://aotumuri.github.io",
  base: normalizeBase(process.env.SITE_BASE),
  outDir: process.env.SITE_OUT_DIR ?? "dist",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [vue()],
  devToolbar: { enabled: false },
  vite: {
    build: { chunkSizeWarningLimit: 1500 },
  },
});
