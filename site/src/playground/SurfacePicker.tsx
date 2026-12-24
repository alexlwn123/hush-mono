import type { ChangeLook } from "./look.ts";
import { SURFACES, type SurfaceId } from "./surfaces.ts";

interface Props {
  readonly chosen: SurfaceId;
  readonly onChange: ChangeLook;
}

export function SurfacePicker({ chosen, onChange }: Props) {
  return (
    <fieldset className="picker picker-surface">
      <legend>Preview in</legend>
      <div className="options">
        {SURFACES.map(({ id, label, icon: Icon }) => (
          <label className="option" title={label} key={id}>
            <input
              type="radio"
              name="surface"
              checked={id === chosen}
              onChange={() => onChange({ surface: id })}
            />
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
