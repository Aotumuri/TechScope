// Playwright configuration: builds the fictional-fixture site and an empty-content site (Tests/EmptyContent), serves both under the /TechScope/ sub-path and runs desktop and narrow-mobile projects.
import fs from "node:fs";
import path from "node:path";
import { chromium, defineConfig } from "@playwright/test";

/**
 * Finds a Chromium executable. PW_CHROMIUM_EXECUTABLE wins; otherwise the revision Playwright expects is used when installed,
 * falling back to any chromium-* build found in PLAYWRIGHT_BROWSERS_PATH (for pre-provisioned sandboxes).
 *
 * @returns An executable path, or undefined to let Playwright decide.
 */
function FindChromium(): string | undefined {
  if (process.env.PW_CHROMIUM_EXECUTABLE) return process.env.PW_CHROMIUM_EXECUTABLE;
  if (fs.existsSync(chromium.executablePath())) return undefined;
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!root || !fs.existsSync(root)) return undefined;
  const dir = fs.readdirSync(root).find((name) => /^chromium-\d+$/.test(name));
  const candidate = dir ? path.join(root, dir, "chrome-linux64", "chrome") : "";
  return fs.existsSync(candidate) ? candidate : undefined;
}

const FIXTURE_PORT = 4331;
const EMPTY_PORT = 4332;

export default defineConfig({
  testDir: "Tests/E2E",
  outputDir: "test-results",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  use: { trace: "off", screenshot: "off", video: "off", locale: "ja-JP", timezoneId: "America/Los_Angeles", launchOptions: { executablePath: FindChromium() } },
  webServer: [
    {
      command: `pnpm build:fixtures && tsx Tests/E2E/StaticServer.ts dist-fixtures /TechScope/ ${FIXTURE_PORT}`,
      url: `http://localhost:${FIXTURE_PORT}/TechScope/`,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm build:empty && tsx Tests/E2E/StaticServer.ts dist-empty /TechScope/ ${EMPTY_PORT}`,
      url: `http://localhost:${EMPTY_PORT}/TechScope/`,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    { name: "desktop", testIgnore: /Empty\.spec\.ts/, use: { baseURL: `http://localhost:${FIXTURE_PORT}`, viewport: { width: 1280, height: 900 } } },
    { name: "mobile-320", testIgnore: [/Empty\.spec\.ts/, /Rss\.spec\.ts/, /Search\.spec\.ts/], use: { baseURL: `http://localhost:${FIXTURE_PORT}`, viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true } },
    { name: "mobile-375", testMatch: /(Layout|Charts)\.spec\.ts/, use: { baseURL: `http://localhost:${FIXTURE_PORT}`, viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
    { name: "empty", testMatch: /Empty\.spec\.ts/, use: { baseURL: `http://localhost:${EMPTY_PORT}`, viewport: { width: 1280, height: 900 } } },
  ],
});
