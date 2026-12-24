import { DEMO_VIDEO } from "./config.ts";
import { Playground } from "./playground/Playground.tsx";
import { DemoVideo } from "./sections/DemoVideo.tsx";
import { Footer } from "./sections/Footer.tsx";
import { Header } from "./sections/Header.tsx";
import { Limits } from "./sections/Limits.tsx";
import { StillThere } from "./sections/StillThere.tsx";
import { Usage } from "./sections/Usage.tsx";
import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/playground.css";
import "./styles/controls.css";
import "./styles/surface.css";
import "./styles/mocks.css";
import "./styles/sections.css";

export function App() {
  return (
    <>
      <Header />
      <main>
        <Playground />
        <div className="overview" id="how">
          <StillThere />
          {DEMO_VIDEO && <DemoVideo src={DEMO_VIDEO} />}
        </div>
        <Usage />
        <Limits />
      </main>
      <Footer />
    </>
  );
}
