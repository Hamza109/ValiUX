import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command:
        "npm run build -w @ux-validator/shared-types && npm run build -w @ux-validator/figma-connector && npm run build -w @ux-validator/api && npm run start:prod -w @ux-validator/api",
      cwd: "../..",
      url: "http://localhost:3001/v1/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
      env: {
        FIGMA_CONNECTOR_MOCK: "true",
        FIGMA_TOKEN_ENCRYPTION_KEY:
          "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      },
    },
    {
      command: "npm run dev -w @ux-validator/web",
      cwd: "../..",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],
});
