import { defineConfig } from "@playwright/test";

/** Not tests: this draws the social image and icons with the real font. Run "pnpm images". */
export default defineConfig({
  testDir: ".",
  testMatch: "images.ts",
  reporter: "line",
  use: { browserName: "chromium" },
});
