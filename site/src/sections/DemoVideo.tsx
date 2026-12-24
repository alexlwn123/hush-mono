import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  /** The video's path. Its poster sits next to it: "/a.mp4" goes with "/a-poster.jpg". */
  readonly src: string;
}

export function DemoVideo({ src }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [showPoster, setShowPoster] = useState(false);

  // Keep native controls in the static HTML for visitors without JavaScript.
  useEffect(() => {
    if (video.current?.paused && !video.current.currentTime) setShowPoster(true);
  }, []);

  const play = () => {
    setShowPoster(false);
    const player = video.current;
    if (!player) return;
    // Leave the native player available if the browser declines playback.
    const focus = () => player.focus({ preventScroll: true });
    player.play().then(focus, focus);
  };

  return (
    <section className="demo" aria-label="Demo video">
      {/* biome-ignore lint/a11y/useMediaCaption: everything said in the video is on screen as text. */}
      <video
        ref={video}
        src={src}
        poster={src.replace(/\.\w+$/, "-poster.jpg")}
        width={1920}
        height={1080}
        controls={!showPoster}
        playsInline
        preload="none"
      />
      {showPoster && (
        <button type="button" className="play" onClick={play}>
          <span>
            <Play size={14} fill="currentColor" /> Play demo
          </span>
        </button>
      )}
    </section>
  );
}
