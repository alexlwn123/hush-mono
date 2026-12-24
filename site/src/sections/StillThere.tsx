export function StillThere() {
  return (
    <section className="explanation">
      <h2>How it works</h2>
      <p>
        Hush Mono uses OpenType rules to spot familiar key formats and names like{" "}
        <code>password</code> or <code>token</code>. The font draws a dot for each character it
        hides. The underlying text stays the same.
      </p>
      <p className="specimen">password="hunter2"</p>
      <p className="hint">
        Copy this line into a text editor with a different font to see the password.
      </p>
    </section>
  );
}
