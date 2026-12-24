import type { SurfaceId } from "./surfaces.ts";

interface Props {
  readonly surface: SurfaceId;
  readonly masking: boolean;
}

/** The strip above the text: a file tab, a title bar or the "you are sharing" banner. */
export function SurfaceTop({ surface, masking }: Props) {
  switch (surface) {
    case "box":
      return null;
    case "env":
      return (
        <div className="surface-top" aria-hidden="true">
          <span className="tab">.env</span>
        </div>
      );
    case "editor":
      return (
        <div className="surface-top" aria-hidden="true">
          <span className="tab">scratch.txt</span>
          <span className="tab tab-behind">login.ts</span>
        </div>
      );
    case "terminal":
      return (
        <div className="surface-top" aria-hidden="true">
          <span className="lights">
            <i />
            <i />
            <i />
          </span>
          <span>~/side-project</span>
          <span className="command">$ cat notes.txt</span>
        </div>
      );
    case "call":
      return (
        <div className="surface-top" aria-hidden="true">
          <span>You are sharing your screen.{masking ? "" : " All of it."}</span>
        </div>
      );
  }
}
