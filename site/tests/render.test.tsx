import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_VIDEO } from "../src/config.ts";
import { render } from "../src/render.tsx";
import { DemoVideo } from "../src/sections/DemoVideo.tsx";

describe("the page as HTML", () => {
  const html = render();

  it("has no style attributes or inline handlers, which the security policy blocks", () => {
    expect(html).not.toMatch(/\sstyle=/);
    expect(html).not.toMatch(/\son[a-z]+=/);
  });

  it("shows the video only when there is one", () => {
    expect(html.includes("<video")).toBe(DEMO_VIDEO !== null);
  });

  it("links only to the public Hush Mono repo on GitHub", () => {
    expect(html.match(/https:\/\/github\.com\/[^"]+/g)).toEqual([
      "https://github.com/alexlwn123/hush-mono",
    ]);
  });

  it("keeps email addresses out of links", () => {
    expect(html).not.toContain("mailto:");
  });
});

describe("DemoVideo", () => {
  const html = renderToStaticMarkup(<DemoVideo src="/hush-mono.mp4" />);

  it("waits for a press of play", () => {
    expect(html).toContain('preload="none"');
    expect(html).toContain("controls");
    expect(html).toContain("playsInline");
    expect(html).not.toMatch(/autoplay/i);
  });

  it("uses the poster next to the video", () => {
    expect(html).toContain('poster="/hush-mono-poster.jpg"');
  });
});

describe.runIf(DEMO_VIDEO)("the video's files", () => {
  it("exist in public/", () => {
    const video = `public${DEMO_VIDEO}`;
    expect(existsSync(video)).toBe(true);
    expect(existsSync(video.replace(/\.\w+$/, "-poster.jpg"))).toBe(true);
  });
});
