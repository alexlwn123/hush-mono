import { Snippet } from "./Snippet.tsx";

export function Usage() {
  return (
    <section className="usage" id="use">
      <h2>Install Hush Mono</h2>
      <div className="halves">
        <div>
          <h3>On your computer</h3>
          <ol>
            <li>
              <a href="/download/hush-mono.zip" download>
                Download the ZIP
              </a>{" "}
              and install both TTF files.
            </li>
            <li>Choose Hush Mono in your editor or terminal and turn off word wrap.</li>
            <li>
              Try a fake key before sharing your screen. Some apps draw text in pieces, which can
              break masking.
            </li>
          </ol>
        </div>
        <div>
          <h3>On a website</h3>
          <p>
            Save the{" "}
            <a href="/download/HushMono.woff2" download>
              regular
            </a>{" "}
            and{" "}
            <a href="/download/HushMono-Bold.woff2" download>
              bold
            </a>{" "}
            WOFF2 files in <code>/fonts/</code>. Add the CSS below to apply Hush Mono to code blocks
            and text areas.
          </p>
          <Snippet />
        </div>
      </div>
    </section>
  );
}
