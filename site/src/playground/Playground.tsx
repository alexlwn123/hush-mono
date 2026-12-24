import { Eye, EyeOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { WIDE_EXAMPLES, WIDE_VIEW } from "./examples.ts";
import { type ChangeLook, FIRST_LOOK, SIZE } from "./look.ts";
import { Stage } from "./Stage.tsx";

export function Playground() {
  const [look, setLook] = useState(FIRST_LOOK);
  const change: ChangeLook = useCallback((part) => setLook((now) => ({ ...now, ...part })), []);

  useEffect(() => {
    // Pick the sample once. Resizing the window must never replace the user's edits.
    if (window.matchMedia(WIDE_VIEW).matches) {
      change({ text: WIDE_EXAMPLES[0].text, examples: WIDE_EXAMPLES });
    } else if (window.matchMedia("(max-width: 640px)").matches) {
      change({ size: SIZE.phone });
    }
  }, [change]);

  const action = look.masking ? "Reveal sample text" : "Mask sample text";

  return (
    <section className="first">
      <div className="intro">
        <h1 aria-label="The font that hides your secrets">
          The font that hides{" "}
          <span>
            your{" "}
            <button
              type="button"
              className="reveal"
              aria-label={action}
              title={action}
              onClick={() => change({ masking: !look.masking })}
            >
              <span className="word" data-masked={look.masking}>
                secrets
              </span>
              {look.masking ? <EyeOff /> : <Eye />}
            </button>
          </span>
        </h1>
        <p>
          Hush Mono is a free monospaced font that masks API keys, passwords, and tokens as you
          type. You can still copy the original text.
        </p>
      </div>
      <Stage look={look} onChange={change} />
    </section>
  );
}
