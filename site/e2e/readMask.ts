import type { Page } from "@playwright/test";

const SIZE = 20;
const LINE = 40;
const ADVANCE = SIZE * 0.6;
const PROBE_ID = "mask-probe";

/** Gives the page's own text area a fixed size and no padding, so characters sit on a grid. */
async function putOnGrid(page: Page) {
  await page.evaluate(
    ([id, size, line]) => {
      const text = document.querySelector<HTMLTextAreaElement>(".secret-text");
      if (!text) throw new Error("No text area on the page");
      const probe = text.cloneNode() as HTMLTextAreaElement;
      probe.id = id;
      for (const [name, value] of Object.entries({
        position: "fixed",
        inset: "0 auto auto 0",
        "z-index": "9",
        width: "1200px",
        height: `${line}px`,
        padding: "0",
        overflow: "hidden",
        background: "#fff",
        color: "#000",
        "font-size": `${size}px`,
        "line-height": `${line}px`,
      })) {
        probe.style.setProperty(name, value, "important");
      }
      document.body.append(probe);
    },
    [PROBE_ID, SIZE, LINE] as const,
  );
}

/** One string of black and white pixels for each character drawn. */
async function drawnCells(page: Page, blank: Page, text: string): Promise<string[]> {
  const probe = page.locator(`#${PROBE_ID}`);
  await probe.fill(text);
  const png = (await probe.screenshot({ scale: "css" })).toString("base64");
  // Read in a blank page: the site's own security policy rightly refuses data: images.
  return blank.evaluate(
    async ([source, count, width, height]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No 2D canvas");
      context.drawImage(image, 0, 0);
      return Array.from({ length: count }, (_, index) => {
        const { data } = context.getImageData(index * width, 0, width, height);
        return Array.from({ length: data.length / 4 }, (_, pixel) =>
          (data[pixel * 4] ?? 255) < 128 ? "1" : "0",
        ).join("");
      });
    },
    [png, text.length, ADVANCE, LINE] as const,
  );
}

/** What a masked character looks like, whether or not masking is on right now. */
async function drawnDot(page: Page, blank: Page) {
  const setMasking = (value: string) =>
    page.locator(`#${PROBE_ID}`).evaluate((probe, masking) => {
      const before = probe.dataset.masking ?? "";
      probe.dataset.masking = masking;
      return before;
    }, value);
  const before = await setMasking("on");
  const dot = (await drawnCells(page, blank, "password=aaaa")).at(-1);
  await setMasking(before);
  return dot;
}

/** Reads lines off the screen as the font draws them, with "•" for each masked character. */
export async function readMask(page: Page, lines: readonly string[]): Promise<string[]> {
  await page.setViewportSize({ width: 1280, height: 720 });
  const blank = await page.context().newPage();
  await page.bringToFront();
  await putOnGrid(page);
  const dot = await drawnDot(page, blank);

  const read: string[] = [];
  for (const line of lines) {
    const cells = await drawnCells(page, blank, line);
    read.push(cells.map((cell, index) => (cell === dot ? "•" : line[index])).join(""));
  }
  await page.locator(`#${PROBE_ID}`).evaluate((probe) => probe.remove());
  await blank.close();
  return read;
}
