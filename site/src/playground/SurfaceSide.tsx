import { Face } from "./Face.tsx";
import type { SurfaceId } from "./surfaces.ts";

const FILES = [".env", "login.ts", "package.json", "README.md", "scratch.txt"];
const OPEN_FILE = "scratch.txt";

interface Props {
  readonly surface: SurfaceId;
  readonly masking: boolean;
}

/** What sits beside the text: the editor's files, or the people watching the call. */
export function SurfaceSide({ surface, masking }: Props) {
  if (surface === "editor") {
    return (
      <ul className="files" aria-hidden="true">
        {FILES.map((file) => (
          <li key={file} data-open={file === OPEN_FILE}>
            {file}
          </li>
        ))}
      </ul>
    );
  }
  if (surface === "call") {
    return (
      <div className="people" aria-hidden="true">
        <Face who="boss" name="Your boss" awake={!masking} />
        <Face who="intern" name="The intern" awake={!masking} />
        <Face who="recorder" name="The recording" awake={!masking} />
      </div>
    );
  }
  return null;
}
