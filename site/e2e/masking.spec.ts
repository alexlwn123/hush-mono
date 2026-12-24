import { expect, type Page, test } from "@playwright/test";
import { EXAMPLES, WIDE_SECRETS } from "../src/playground/examples.ts";
import { SURFACES } from "../src/playground/surfaces.ts";
import { readMask } from "./readMask.ts";

/** ⟦brackets⟧ mark what the font should hide in each sample. */
const MASKED = {
  secrets: `PORT=3000
API_KEY=sk-⟦1a2b3c4d5e6f7g8h⟧
DB_PASSWORD="⟦hunter2⟧"
TOKEN=ghp_⟦1234abcdefgh5678⟧
DB=postgres://dev:⟦demo⟧@db`,
  wide: `PORT=3000
OPENAI_API_KEY=sk-proj-⟦EXAMPLEabc123def456⟧
DB_PASSWORD="⟦correct horse battery⟧"
GITHUB_TOKEN=ghp_⟦EXAMPLEabcdefghij0123456789⟧
DATABASE_URL=postgres://admin:⟦hunter2⟧@localhost:5432/app`,
  logs: `connected to postgres://admin:⟦hunter2⟧@localhost:5432/app
pushed with ghp_⟦EXAMPLEabcdefghij0123456789⟧
signed in as AKIA⟦IOSFODNN7EXAMPLE⟧
{"clientSecret": "⟦it is here⟧", "retries": 3}
deploy complete`,
};

const example = (id: string) =>
  id === "wide" ? WIDE_SECRETS.text : (EXAMPLES.find((one) => one.id === id)?.text ?? "");
const linesOf = (text: string) => text.split("\n").filter(Boolean);
const textArea = (page: Page) => page.getByLabel("Text in Hush Mono");

async function open(page: Page) {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
}

for (const [id, source] of Object.entries(MASKED)) {
  test(`the "${id}" example hides every secret and nothing else`, async ({ page }) => {
    await open(page);
    expect(source.replace(/[⟦⟧]/g, "")).toBe(example(id));
    const expected = source.replace(/⟦(.*?)⟧/g, (_, secret: string) => "•".repeat(secret.length));
    expect(await readMask(page, linesOf(example(id)))).toEqual(linesOf(expected));
  });
}

for (const id of ["readable", "misses"]) {
  test(`the "${id}" example stays readable, as its caption says`, async ({ page }) => {
    await open(page);
    const lines = linesOf(example(id));
    expect(await readMask(page, lines)).toEqual(lines);
  });
}

for (const { id, label } of SURFACES) {
  test(`${label}: two passwords of one length look the same until masking is off`, async ({
    page,
  }) => {
    await open(page);
    await page.getByLabel(label, { exact: true }).check();
    await expect(page.locator(".surface")).toHaveAttribute("data-surface", id);
    const shoot = async (text: string) => {
      await textArea(page).fill(text);
      return textArea(page).screenshot();
    };

    expect((await shoot('password="hunter2"')).equals(await shoot('password="Xq9!zR4"'))).toBe(
      true,
    );
    await page.getByLabel("Hide secrets").uncheck();
    expect((await shoot('password="hunter2"')).equals(await shoot('password="Xq9!zR4"'))).toBe(
      false,
    );
  });
}

test("everything shows with masking off", async ({ page }) => {
  await open(page);
  await page.getByLabel("Hide secrets").uncheck();
  for (const weight of ["Regular", "Bold"]) {
    await page.getByLabel(weight).check();
    const lines = [
      ...linesOf(example("secrets")),
      "password=hunter2",
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIi",
    ];
    expect(await readMask(page, lines), weight).toEqual(lines);
  }
});

test("bold masks too", async ({ page }) => {
  await open(page);
  await page.getByLabel("Bold").check();
  await expect(textArea(page)).toHaveCSS("font-weight", "700");
  expect(await readMask(page, ["token=abc123", "token = getToken()"])).toEqual([
    "token=••••••",
    "token = getToken()",
  ]);
});

test("a loose sk- key hides at 16 characters after its prefix", async ({ page }) => {
  await open(page);
  expect(await readMask(page, ["sk-abcdefghij12345", "sk-abcdefghij123456"])).toEqual([
    "sk-abcdefghij12345",
    "sk-••••••••••••••••",
  ]);
});

test("typing a key masks it before Space or Enter, just like pasting", async ({ page }) => {
  // Leave room for the whole line and the caret, even in phone projects.
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const text = textArea(page);
  for (const weight of ["Regular", "Bold"]) {
    await page.getByLabel(weight).check();
    for (const [prefix, suffix] of [
      ["sk-proj-", ""],
      ["Bearer ", ""],
      ['password = "', '"'],
    ] as const) {
      const payload = "abc123def456ghi789abc";
      // A different payload of the same length must give exactly the same dots.
      await text.fill(prefix + "X".repeat(payload.length) + suffix);
      const masked = await text.screenshot();
      await text.fill("");
      // fill() alone bypasses Chrome's incremental shaping optimization.
      const typed = prefix + payload + suffix;
      await text.pressSequentially(typed);
      expect((await text.screenshot()).equals(masked), prefix).toBe(true);
      await text.press("Space");
      await expect(text).toHaveValue(`${typed} `);
      expect((await text.screenshot()).equals(masked), prefix).toBe(true);
      await text.press("Backspace");
      await text.press("Enter");
      await expect(text).toHaveValue(`${typed}\n`);
      expect((await text.screenshot()).equals(masked), prefix).toBe(true);
    }
  }
});

test("the font masks with JavaScript off", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(textArea(page)).toHaveValue(example("secrets"));
  const shoot = async (text: string) => {
    await textArea(page).fill(text);
    return textArea(page).screenshot();
  };
  await shoot("warm up the font");
  await page.waitForTimeout(500);
  expect((await shoot("password=hunter2")).equals(await shoot("password=Xq9!zR4"))).toBe(true);
  expect((await shoot("passport=hunter2")).equals(await shoot("passport=Xq9!zR4"))).toBe(false);
  await context.close();
});
