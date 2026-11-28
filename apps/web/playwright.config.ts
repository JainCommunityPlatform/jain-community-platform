import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? "line" : "list",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: "http://tenant-a.localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/mock-api-server.mjs",
      url: "http://127.0.0.1:4318/health",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3000",
      url: "http://tenant-a.localhost:3000",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        JCP_API_BASE_URL: "http://127.0.0.1:4318/api",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
