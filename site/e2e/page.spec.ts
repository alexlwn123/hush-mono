import { expect, test } from "@playwright/test";
import { DEMO_VIDEO } from "../src/config.ts";
import { EXAMPLES, WIDE_EXAMPLES, WIDE_VIEW } from "../src/playground/examples.ts";
import { SURFACES } from "../src/playground/surfaces.ts";
import { SNIPPET } from "../src/sections/snippet.ts";

/** Firefox warns that seven of the font's copied spaces are empty. Spaces are. */
const EMPTY_SPACE_GLYPH = /downloadable font: glyf: empty gid/;
/** Playwright's WebKit has no icons for the video controls when it imitates an iPhone. */
const MISSING_VIDEO_ICON = /^Button failed to load, iconName = /;

test("loads with no errors, and typing sends and stores nothing", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if ([EMPTY_SPACE_GLYPH, MISSING_VIDEO_ICON].some((known) => known.test(message.text()))) return;
    problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/", { waitUntil: "networkidle" });

  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  const text = page.getByLabel("Text in Hush Mono");
  await text.fill("");
  await text.pressSequentially("password=hunter2");
  await expect(text).toHaveValue("password=hunter2");
  await page.waitForTimeout(500);

  expect(requests).toEqual([]);
  expect(problems).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test("never scrolls sideways, in any surface", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 360, 768, 1080, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const { label } of SURFACES) {
      await page.getByLabel(label, { exact: true }).check();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${label} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test("long lines scroll inside the text area and never wrap", async ({ page }) => {
  await page.goto("/");
  const text = page.getByLabel("Text in Hush Mono");
  await text.fill(`password=${"x".repeat(400)}`);
  await expect(text).toHaveCSS("white-space", "pre");
  expect(await text.evaluate((area) => area.scrollWidth > area.clientWidth)).toBe(true);
});

test("examples fill the text, and changing surface keeps what you typed", async ({ page }) => {
  await page.goto("/");
  const text = page.getByLabel("Text in Hush Mono");
  const wide = await page.evaluate((query) => matchMedia(query).matches, WIDE_VIEW);
  for (const example of wide ? WIDE_EXAMPLES : EXAMPLES) {
    await page.getByRole("button", { name: example.label, exact: true }).click();
    await expect(text).toHaveValue(example.text);
    await expect(page.getByText(example.note)).toBeVisible();
  }
  await text.fill("mine");
  for (const { label } of SURFACES) {
    await page.getByLabel(label, { exact: true }).check();
    await expect(text).toHaveValue("mine");
  }
});

test("the size slider changes the text and its line numbers", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(".env file").check();
  await page.getByLabel("Size").fill("30");
  await expect(page.getByLabel("Text in Hush Mono")).toHaveCSS("font-size", "30px");
  await expect(page.locator(".gutter pre")).toHaveCSS("font-size", "30px");
});

test("works from the keyboard", async ({ page, isMobile, browserName }) => {
  test.skip(isMobile || browserName === "webkit", "Safari tabs past links and buttons by default");
  await page.goto("/");
  await page.getByLabel("Text box").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel(".env file")).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Hide secrets")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Hide secrets")).not.toBeChecked();
  for (const label of [
    "Text in Hush Mono",
    ...EXAMPLES.map((item) => item.label),
    "Regular",
    "Size",
  ]) {
    await page.keyboard.press("Tab");
    const control = EXAMPLES.some((item) => item.label === label)
      ? page.getByRole("button", { name: label, exact: true })
      : page.getByLabel(label);
    await expect(control).toBeFocused();
  }
});

test("copies the CSS", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Copy CSS" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SNIPPET);
});

test("says so when the font does not load", async ({ page }) => {
  await page.route("**/*.woff2", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("did not load");
});

test("publishes the site icons and a shared social preview", async ({ page, request }) => {
  await page.goto("/");
  const icons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  expect(icons).toContain("/favicon.ico");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/site.webmanifest");
  const manifest = await (await request.get("/site.webmanifest")).json();
  for (const icon of manifest.icons) icons.push(icon.src);

  const preview = "https://hushmono.lwn.lol/social.png";
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", preview);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", preview);
  for (const path of [...icons, new URL(preview).pathname]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toMatch(/^image\//);
  }
});

test("every download is there", async ({ page, request }) => {
  await page.goto("/");
  const links = await page
    .locator('a[href^="/download/"]')
    .evaluateAll((all) => [...new Set(all.map((link) => link.getAttribute("href") ?? ""))]);
  expect(links.toSorted()).toEqual([
    "/download/HushMono-Bold.woff2",
    "/download/HushMono.woff2",
    "/download/OFL.txt",
    "/download/hush-mono.zip",
  ]);
  for (const link of links) {
    const response = await request.get(link);
    expect(response.status(), link).toBe(200);
    expect((await response.body()).length, link).toBeGreaterThan(4000);
  }
});

test("the headline and the switch control the same preview", async ({ page }) => {
  await page.goto("/");
  const text = page.getByLabel("Text in Hush Mono");
  await page.evaluate(() => document.fonts.ready);
  const original = await text.inputValue();
  const toggle = page.getByRole("switch");
  await page.getByRole("button", { name: "Reveal sample text" }).click();
  await expect(text).toHaveAttribute("data-masking", "off");
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page.getByRole("button", { name: "Reveal sample text" })).toBeVisible();
  await expect(text).toHaveAttribute("data-masking", "on");
  await expect(text).toHaveValue(original);
});

test("the opening sample fits without scrolling", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page
      .getByLabel("Text in Hush Mono")
      .evaluate(
        (area) => area.scrollWidth <= area.clientWidth && area.scrollHeight <= area.clientHeight,
      ),
  ).toBe(true);
});

test("the navigation reaches the CSS instructions", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("link", { name: "Install" }).click();
  await expect(page.locator("#use")).toBeInViewport();
  await page.getByText("View CSS").click();
  await expect(page.locator("pre code")).toHaveText(SNIPPET);
});

test("changing the color scheme leaves the sample and masking intact", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  const text = page.getByLabel("Text in Hush Mono");
  await text.fill("password=sample");
  await page.getByRole("button", { name: "Toggle color scheme" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(text).toHaveValue("password=sample");
  await expect(text).toHaveAttribute("data-masking", "on");
});

test("the poster waits for play and hands off to native controls", async ({ page }) => {
  test.skip(!DEMO_VIDEO, "No video configured");
  await page.goto("/");
  const video = page.locator("video");
  await expect(video).toHaveJSProperty("paused", true);
  // Avoid depending on a particular video codec to check the play button.
  await video.evaluate((player: HTMLVideoElement) => {
    player.play = () => {
      player.dataset.playRequested = "true";
      return Promise.resolve();
    };
  });
  await page.getByRole("button", { name: "Play demo" }).click();
  await expect(video).toHaveAttribute("data-play-requested", "true");
  await expect(video).toHaveJSProperty("controls", true);
  await expect(page.getByRole("button", { name: "Play demo" })).toHaveCount(0);
});
