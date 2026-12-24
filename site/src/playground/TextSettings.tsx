import { type ChangeLook, type Look, SIZE, type Weight } from "./look.ts";

const WEIGHTS: readonly { id: Weight; label: string }[] = [
  { id: "regular", label: "Regular" },
  { id: "bold", label: "Bold" },
];

interface Props {
  readonly look: Look;
  readonly onChange: ChangeLook;
}

export function TextSettings({ look, onChange }: Props) {
  return (
    <div className="type">
      <fieldset className="weights">
        <legend className="quiet">Weight</legend>
        {WEIGHTS.map(({ id, label }) => (
          <label key={id} data-weight={id}>
            <input
              type="radio"
              name="weight"
              checked={id === look.weight}
              onChange={() => onChange({ weight: id })}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="size">
        <span className="quiet">Size</span>
        <input
          type="range"
          min={SIZE.min}
          max={SIZE.max}
          step={SIZE.step}
          value={look.size}
          aria-valuetext={`${look.size} pixels`}
          onChange={(event) => onChange({ size: event.currentTarget.valueAsNumber })}
        />
        <span aria-hidden="true">{look.size}px</span>
      </label>
    </div>
  );
}
