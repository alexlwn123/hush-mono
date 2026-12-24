import { useEffect, useState } from "react";

export type FontStatus = "loading" | "ready" | "failed";

const FACES = ['400 16px "Hush Mono"', '700 16px "Hush Mono"'];
const UNMASKED_FACES = ['400 16px "Hush Mono Unmasked"', '700 16px "Hush Mono Unmasked"'];
/** One character from each half of the unmasked font. See fonts.css. */
const BOTH_HALVES = "ab";

async function loadFaces(): Promise<FontStatus> {
  try {
    const faces = await Promise.all(FACES.map((face) => document.fonts.load(face)));
    // The same files again, so this costs no download. It keeps the switch from flickering.
    await Promise.all(UNMASKED_FACES.map((face) => document.fonts.load(face, BOTH_HALVES)));
    return faces.every((found) => found.length > 0) ? "ready" : "failed";
  } catch (error) {
    console.error("Hush Mono did not load:", error);
    return "failed";
  }
}

/**
 * Whether the font is there to hide anything. It starts as "ready" so the page also works
 * without scripts, where the browser itself holds the text back while the font loads.
 */
export function useFontStatus(): FontStatus {
  const [status, setStatus] = useState<FontStatus>("ready");

  useEffect(() => {
    let current = true;
    if (!FACES.every((face) => document.fonts.check(face))) setStatus("loading");
    loadFaces().then((loaded) => {
      if (current) setStatus(loaded);
    });
    return () => {
      current = false;
    };
  }, []);

  return status;
}
