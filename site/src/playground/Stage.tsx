import { LockKeyhole } from "lucide-react";
import { type UIEvent, useEffect, useRef } from "react";
import { ExamplePicker } from "./ExamplePicker.tsx";
import { findExample } from "./examples.ts";
import { type ChangeLook, type Look, lineNumbers } from "./look.ts";
import { SecretText } from "./SecretText.tsx";
import { SurfacePicker } from "./SurfacePicker.tsx";
import { SurfaceSide } from "./SurfaceSide.tsx";
import { SurfaceTop } from "./SurfaceTop.tsx";
import { TextSettings } from "./TextSettings.tsx";
import { useFontStatus } from "./useFontStatus.ts";

const OWN_TEXT_NOTE = "Use fake credentials here. Copying keeps the original text.";

interface Props {
  readonly look: Look;
  readonly onChange: ChangeLook;
}

/** The settings, and one text area that stays put while the mock surface around it changes. */
export function Stage({ look, onChange }: Props) {
  const font = useFontStatus();
  const surface = useRef<HTMLDivElement>(null);
  const numbers = useRef<HTMLPreElement>(null);

  // Set from a script because the security policy blocks style attributes in the HTML.
  useEffect(() => {
    surface.current?.style.setProperty("--text-size", `${look.size}px`);
  }, [look.size]);

  const followScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const top = event.currentTarget.scrollTop;
    numbers.current?.style.setProperty("transform", `translateY(${-top}px)`);
  };

  return (
    <>
      <div className="stage">
        <div className="toolbar">
          <SurfacePicker chosen={look.surface} onChange={onChange} />
          <label className="switch">
            <input
              type="checkbox"
              // biome-ignore lint/a11y/useAriaPropsForRole: a native checkbox already reports its state.
              role="switch"
              checked={look.masking}
              onChange={(event) => onChange({ masking: event.currentTarget.checked })}
            />
            <span>Hide secrets</span>
          </label>
        </div>
        <div className="surface" data-surface={look.surface} data-font={font} ref={surface}>
          <SurfaceTop surface={look.surface} masking={look.masking} />
          <SurfaceSide surface={look.surface} masking={look.masking} />
          <div className="gutter" aria-hidden="true">
            <pre ref={numbers}>{lineNumbers(look.text)}</pre>
          </div>
          <SecretText key="text" look={look} onChange={onChange} onScroll={followScroll} />
        </div>
        <div className="settings">
          <ExamplePicker examples={look.examples} text={look.text} onChange={onChange} />
          <TextSettings look={look} onChange={onChange} />
        </div>
      </div>
      {font === "failed" && (
        <p className="alert" role="alert">
          Hush Mono did not load, so nothing here is hidden. Reload the page to try again.
        </p>
      )}
      <div className="notes">
        <p>{findExample(look.text)?.note ?? OWN_TEXT_NOTE}</p>
        <p id="privacy">
          <LockKeyhole size={14} aria-hidden="true" /> Your text stays in this tab.
        </p>
      </div>
    </>
  );
}
