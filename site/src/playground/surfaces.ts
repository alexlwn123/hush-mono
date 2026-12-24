import {
  CodeXml,
  FileText,
  type LucideIcon,
  SquareTerminal,
  TextCursorInput,
  Video,
} from "lucide-react";

export type SurfaceId = "box" | "env" | "editor" | "terminal" | "call";

export interface Surface {
  readonly id: SurfaceId;
  readonly label: string;
  readonly icon: LucideIcon;
}

export const SURFACES: readonly Surface[] = [
  { id: "box", label: "Text box", icon: TextCursorInput },
  { id: "env", label: ".env file", icon: FileText },
  { id: "editor", label: "Code editor", icon: CodeXml },
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
  { id: "call", label: "Video call", icon: Video },
];
