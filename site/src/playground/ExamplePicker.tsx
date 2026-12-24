import type { Example } from "./examples.ts";
import type { ChangeLook } from "./look.ts";

interface Props {
  readonly text: string;
  readonly examples: readonly Example[];
  readonly onChange: ChangeLook;
}

export function ExamplePicker({ text, examples, onChange }: Props) {
  return (
    <fieldset className="picker picker-example">
      <legend>Examples</legend>
      <div className="options">
        {examples.map((example) => (
          <button
            type="button"
            className="example"
            key={example.id}
            aria-pressed={example.text === text}
            onClick={() => onChange({ text: example.text })}
          >
            {example.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
