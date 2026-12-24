import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { prerender } from "./scripts/prerender.ts";
import vercel from "./vercel.json" with { type: "json" };

/** The headers every page gets in production, so a local preview enforces the same policy. */
const pageHeaders = Object.fromEntries(
  vercel.headers
    .filter((rule) => rule.source === "/(.*)")
    .flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

export default defineConfig({
  plugins: [react(), prerender()],
  server: { port: 5184 },
  preview: { port: 4184, strictPort: true, headers: pageHeaders },
  build: {
    // The content security policy allows files from this site only, so nothing may be inlined.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
