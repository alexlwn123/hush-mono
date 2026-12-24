const LIMITS = [
  {
    name: "Copying and sharing",
    detail:
      "Anyone with the original text can copy, search, or read it with a screen reader. The dots also reveal the length of a secret.",
  },
  {
    name: "Pattern matching",
    detail:
      "Unfamiliar keys can stay visible, and ordinary code can look like a secret. Test with the formats you use.",
  },
  {
    name: "Typing a key",
    detail:
      "A standalone key like sk-… stays visible until you type 16 characters after the prefix. Pasting the whole key avoids that delay.",
  },
  {
    name: "Line breaks",
    detail:
      "If a value wraps, the rest can appear in plain text on the next line. Keep word wrap off.",
  },
] as const;

export function Limits() {
  return (
    <section className="limits" id="limits">
      <div>
        <h2>Limitations</h2>
        <p>
          Masking only changes what’s on screen. Remove real secrets before sharing a file or log.
        </p>
      </div>
      <dl>
        {LIMITS.map(({ name, detail }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
