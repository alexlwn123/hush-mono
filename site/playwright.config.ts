import { defineConfig, devices } from "@playwright/test";

const PORT = 4184;
/** Set SITE_URL to run the same tests against a deployed site. */
const siteUrl = process.env.SITE_URL;
const desktop = { viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  use: {
    baseURL: siteUrl ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...desktop } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], ...desktop } },
    { name: "webkit", use: { ...devices["Desktop Safari"], ...desktop } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
  webServer: siteUrl
    ? undefined
    : {
        command: "pnpm build && pnpm preview",
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
      },
});
