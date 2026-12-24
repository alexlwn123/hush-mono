import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SNIPPET } from "../src/sections/snippet.ts";
import vercel from "../vercel.json" with { type: "json" };

const FONTS = ["HushMono.woff2", "HushMono-Bold.woff2"];
const ZIP = "public/download/hush-mono.zip";
const unzip = (...args: string[]) => execFileSync("unzip", args);

describe("downloads", () => {
  it.each(FONTS)("%s is the same file on the page, on its own and in the zip", (name) => {
    const used = readFileSync(`src/fonts/${name}`);
    expect(used.equals(readFileSync(`public/download/${name}`))).toBe(true);
    expect(used.equals(unzip("-p", ZIP, `Hush Mono/${name}`))).toBe(true);
  });

  it("packs both TTFs and the license, and nothing unexpected", () => {
    const names = unzip("-Z1", ZIP).toString().trim().split("\n");
    expect(names.toSorted()).toEqual(
      ["", ...FONTS, "HushMono.ttf", "HushMono-Bold.ttf", "OFL.txt"]
        .map((name) => `Hush Mono/${name}`)
        .toSorted(),
    );
  });

  it("names the files in the CSS as they are in the zip", () => {
    for (const name of FONTS) expect(SNIPPET).toContain(`/fonts/${name}`);
  });
});

describe("vercel.json", () => {
  const headers = vercel.headers.flatMap((rule) => rule.headers);
  const policy = headers.find(({ key }) => key === "Content-Security-Policy")?.value ?? "";

  it("limits analytics scripts and requests to the site's origin", () => {
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'self';");
    expect(policy).toContain("connect-src 'self';");
    expect(policy).toContain("form-action 'none'");
    expect(policy).not.toMatch(/unsafe|https?:|\*/);
    expect(headers).toContainEqual({ key: "Referrer-Policy", value: "strict-origin" });
  });
});
