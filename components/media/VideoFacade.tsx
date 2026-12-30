"use client";
/**
 * Click-to-load YouTube player. Nothing is requested from YouTube/Google
 * until the reader presses play (no thumbnail fetch either: the poster is
 * the owner's uploaded image or a neutral panel). Starting the video pauses
 * site audio; starting audio unloads the iframe, so two never play at once.
 */
import { useEffect, useState } from "react";
import { MEDIA_EVENT, formatTime } from "./AudioProvider";
import { startFromAddress } from "@/lib/media/start-time";
import { youTubeEmbedUrl, youTubeWatchUrl } from "@/lib/media/youtube";

export default function VideoFacade({
  youtubeId, title, posterUrl, start, duration,
}: { youtubeId: string; title: string; posterUrl?: string | null; start?: number | null; duration?: number | null }) {
  const [on, setOn] = useState(false);
  const [at, setAt] = useState<number>(start ?? 0);

  // The static copy saves one page per video, so it reads ?t= in the browser.
  useEffect(() => {
    const t = startFromAddress(duration);
    if (t !== null) setAt(t);
  }, [duration]);

  useEffect(() => {
    const onOther = (e: Event) => { if ((e as CustomEvent).detail !== "video") setOn(false); };
    window.addEventListener(MEDIA_EVENT, onOther);
    return () => window.removeEventListener(MEDIA_EVENT, onOther);
  }, []);

  // Chapter links on the same page (?t=) restart the player at that time.
  useEffect(() => {
    const onSeek = (e: Event) => {
      const t = Number((e as CustomEvent).detail);
      if (Number.isFinite(t) && t >= 0) { setAt(t); setOn(true); window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: "video" })); }
    };
    window.addEventListener("i24:video-seek", onSeek);
    return () => window.removeEventListener("i24:video-seek", onSeek);
  }, []);

  const startPlayback = () => {
    window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: "video" }));
    setOn(true);
  };

  return (
    <div>
      <div className="r-video">
        {on ? (
          <iframe
            key={at}
            src={youTubeEmbedUrl(youtubeId, at)}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
          />
        ) : (
          <button type="button" className="r-video-play" onClick={startPlayback} aria-label={`تشغيل: ${title}${at ? ` من ${formatTime(at)}` : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative poster from the owner's media host */}
            {posterUrl ? <img src={posterUrl} alt="" loading="lazy" decoding="async" /> : null}
            <span aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
              تشغيل{at ? ` من ${formatTime(at)}` : ""}
            </span>
          </button>
        )}
      </div>
      <p className="r-citation" style={{ marginBlockStart: "0.5rem" }}>
        {on ? "يُعرض عبر يوتيوب بوضع الخصوصية المحسّن." : "لن يُحمَّل شيء من يوتيوب قبل الضغط على التشغيل."}{" "}
        <a href={youTubeWatchUrl(youtubeId, at)} rel="noopener noreferrer" target="_blank">افتح على يوتيوب</a>
      </p>
    </div>
  );
}
