import { EXAMPLES, type Example } from "./examples.ts";
import type { SurfaceId } from "./surfaces.ts";

export type Weight = "regular" | "bold";

/** Everything the controls change. */
export interface Look {
  readonly surface: SurfaceId;
  readonly text: string;
  readonly examples: readonly Example[];
  readonly masking: boolean;
  readonly weight: Weight;
  readonly size: number;
}

export type ChangeLook = (change: Partial<Look>) => void;

export const SIZE = { min: 14, max: 44, step: 2, phone: 16, desktop: 20 } as const;

export const FIRST_LOOK: Look = {
  surface: "box",
  text: EXAMPLES[0].text,
  examples: EXAMPLES,
  masking: true,
  weight: "regular",
  size: SIZE.desktop,
};

export function lineNumbers(text: string): string {
  return text
    .split("\n")
    .map((_, index) => index + 1)
    .join("\n");
}
