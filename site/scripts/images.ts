import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Page, test } from "@playwright/test";
import pngToIco from "png-to-ico";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}/${path}`);

const HOME_SCREEN_ICONS = [
  { path: "apple-touch-icon.png", size: 180 },
  { path: "icon-192.png", size: 192 },
  { path: "icon-512.png", size: 512 },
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

test("favicons", async ({ page }) => {
  await page.setContent(
    `<style>body { margin: 0 } svg { display: block }</style>${read("public/favicon.svg")}`,
  );
  const icons = [];
  for (const size of [16, 32, 48]) {
    await page.setViewportSize({ width: size, height: size });
    const png = await page.screenshot({ omitBackground: true });
    if (size === 48) writeFileSync(`${ROOT}/public/favicon.png`, png);
    icons.push(png);
  }
  writeFileSync(`${ROOT}/public/favicon.ico`, await pngToIco(icons));
});

for (const { path, size } of HOME_SCREEN_ICONS) {
  test(path, async ({ page }) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>body { margin: 0; padding: 18%; background: #f8faf8 } svg { display: block }</style>${read("public/favicon.svg")}`,
    );
    await page.screenshot({ path: `${ROOT}/public/${path}` });
  });
}
