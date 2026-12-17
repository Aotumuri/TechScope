// Vitest configuration: unit tests live in Tests/Unit; Playwright E2E tests are excluded.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["Tests/Unit/**/*.test.ts"],
    environment: "node",
    testTimeout: 30000,
  },
});
