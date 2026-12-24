import { Check, ChevronDown, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { SNIPPET } from "./snippet.ts";

type CopyResult = "idle" | "copied" | "failed";

const LABELS: Readonly<Record<CopyResult, string>> = {
  idle: "Copy CSS",
  copied: "Copied",
  failed: "Copy it by hand",
};

const RESET_AFTER_MS = 2000;

async function copy(text: string): Promise<CopyResult> {
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch (error) {
    console.error("Could not copy the CSS:", error);
    return "failed";
  }
}

export function Snippet() {
  const [result, setResult] = useState<CopyResult>("idle");

  const details = useRef<HTMLDetailsElement>(null);

  const handleCopy = async () => {
    const next = await copy(SNIPPET);
    if (next === "failed" && details.current) details.current.open = true;
    setResult(next);
    window.setTimeout(() => setResult("idle"), RESET_AFTER_MS);
  };

  return (
    <div className="snippet">
      <details ref={details}>
        <summary>
          <ChevronDown size={16} /> View CSS
        </summary>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, so keys must reach it. */}
        <pre tabIndex={0}>
          <code>{SNIPPET}</code>
        </pre>
        <p className="hint">
          Keep <code>white-space: pre</code> so long lines scroll sideways. To turn off masking in
          Chrome or Firefox, use <code>font-feature-settings: "ccmp" 0</code>. Safari ignores this
          setting.
        </p>
      </details>
      <button type="button" className="copy" onClick={handleCopy}>
        {result === "copied" ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{LABELS[result]}</span>
      </button>
    </div>
  );
}
