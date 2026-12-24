import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Page, test } from "@playwright/test";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}/${path}`);

const ICONS = [
  { path: "favicon.png", size: 48 },
  { path: "apple-touch-icon.png", size: 180 },
];

async function loadFonts(page: Page) {
  const font = read("src/fonts/HushMono-Bold.woff2").toString("base64");
  const sans = read(
    "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  ).toString("base64");
  await page.addStyleTag({
    content: `@font-face { font-family: "Hush Mono"; font-weight: 700; src: url(data:font/woff2;base64,${font}); }
      @font-face { font-family: Geist; font-weight: 100 900; src: url(data:font/woff2;base64,${sans}); }`,
  });
  await page.evaluate(() => document.fonts.ready);
}

test("social image", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(
    read("scripts/social.html")
      .toString()
      .replace("<!--logo-->", read("public/favicon.svg").toString()),
  );
  await loadFonts(page);
  await page.screenshot({ path: `${ROOT}/public/social.png` });
});

for (const { path, size } of ICONS) {
  test(path, async ({ page }) => {
    await page.setViewportSize({ width: size, height: size });
    const padding = size === 180 ? "18%" : "0";
    await page.setContent(
      `<style>body { margin: 0; padding: ${padding}; background:${size === 180 ? "#f8faf8" : "transparent"} } svg { display: block }</style>${read("public/favicon.svg")}`,
    );
    await page.screenshot({ path: `${ROOT}/public/${path}`, omitBackground: size === 48 });
  });
}
