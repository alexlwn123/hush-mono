import type { UIEvent } from "react";
import type { ChangeLook, Look } from "./look.ts";

interface Props {
  readonly look: Look;
  readonly onChange: ChangeLook;
  readonly onScroll: (event: UIEvent<HTMLTextAreaElement>) => void;
}

/** Plain text in Hush Mono. The font does the masking, so there is no code for it here. */
export function SecretText({ look, onChange, onScroll }: Props) {
  return (
    <textarea
      className="secret-text"
      aria-label="Text in Hush Mono"
      aria-describedby="privacy"
      placeholder="Type a fake secret."
      wrap="off"
      spellCheck={false}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      // Writing assistants would send the text to their own servers.
      data-gramm="false"
      data-enable-grammarly="false"
      data-masking={look.masking ? "on" : "off"}
      data-weight={look.weight}
      value={look.text}
      onChange={(event) => onChange({ text: event.currentTarget.value })}
      onScroll={onScroll}
    />
  );
}
