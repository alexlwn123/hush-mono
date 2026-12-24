type Who = "boss" | "intern" | "recorder";

interface Props {
  readonly who: Who;
  readonly name: string;
  /** Awake people stare at your screen. */
  readonly awake: boolean;
}

const HEADS: Readonly<Record<Who, React.ReactNode>> = {
  boss: (
    <>
      <path d="M26 130c0-22 20-32 54-32s54 10 54 32z" />
      <circle cx="80" cy="62" r="36" />
    </>
  ),
  intern: (
    <>
      <path d="M34 130c0-18 16-30 46-30s46 12 46 30z" />
      <path d="M48 50 44 22l16 10L72 14l12 16 14-14 2 18 16-8-4 26v26a32 32 0 0 1-64 0z" />
    </>
  ),
  recorder: (
    <>
      <path d="M72 100h16v30H72z" />
      <path d="M36 30h88v72H36z" />
    </>
  ),
};

const EYES: Readonly<Record<Who, readonly { x: number; y: number; r: number }[]>> = {
  boss: [
    { x: 66, y: 58, r: 10 },
    { x: 94, y: 58, r: 10 },
  ],
  intern: [
    { x: 66, y: 64, r: 10 },
    { x: 94, y: 64, r: 10 },
  ],
  recorder: [{ x: 80, y: 66, r: 24 }],
};

/** One person on the call. With masking on they doze. With masking off they look at your text. */
export function Face({ who, name, awake }: Props) {
  return (
    <div className="face" data-who={who} data-awake={awake}>
      <svg viewBox="0 0 160 130" aria-hidden="true">
        {HEADS[who]}
        {EYES[who].map(({ x, y, r }) => (
          <g className="eye" key={x}>
            <path className="eye-shut" d={`M${x - r} ${y}h${r * 2}`} />
            <circle className="eye-white" cx={x} cy={y} r={r} />
            <circle className="eye-pupil" cx={x - r * 0.45} cy={y} r={r * 0.45} />
          </g>
        ))}
      </svg>
      <span>{name}</span>
    </div>
  );
}
