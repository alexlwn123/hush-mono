import { describe, expect, it } from "vitest";
import { EXAMPLES, findExample } from "../src/playground/examples.ts";
import { FIRST_LOOK, lineNumbers, SIZE } from "../src/playground/look.ts";
import { SURFACES } from "../src/playground/surfaces.ts";

describe("examples", () => {
  it("finds an example only while its text is untouched", () => {
    for (const example of EXAMPLES) {
      expect(findExample(example.text)).toBe(example);
      expect(findExample(`${example.text} `)).toBeUndefined();
    }
  });

  it("starts with the first example, masked", () => {
    expect(findExample(FIRST_LOOK.text)?.id).toBe("secrets");
    expect(FIRST_LOOK.masking).toBe(true);
  });
});

describe("surfaces", () => {
  it("has one tab per preview, including the initial view", () => {
    const ids = SURFACES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(FIRST_LOOK.surface);
  });
});

describe("look", () => {
  it("numbers every line, including empty ones", () => {
    expect(lineNumbers("")).toBe("1");
    expect(lineNumbers("a\n\nb\n")).toBe("1\n2\n3\n4");
  });

  it("starts at a size the slider can reach", () => {
    for (const size of [SIZE.phone, SIZE.desktop]) {
      expect(size).toBeGreaterThanOrEqual(SIZE.min);
      expect(size).toBeLessThanOrEqual(SIZE.max);
      expect((size - SIZE.min) % SIZE.step).toBe(0);
    }
  });
});
