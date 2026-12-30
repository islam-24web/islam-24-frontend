"use client";
import { useEffect, useState } from "react";
import { startFromAddress } from "@/lib/media/start-time";
import { formatTime, useAudio, type AudioTrack } from "./AudioProvider";

/** Starts (or resumes) a recording in the persistent player. Never autoplays. */
export function PlayAudioButton({ track, start: given, label, className }: {
  track: AudioTrack; start?: number | null; label?: string; className?: string;
}) {
  const a = useAudio();
  // The static copy saves one page per recording, so it reads ?t= in the browser.
  const [asked, setAsked] = useState<number | null>(null);
  useEffect(() => {
    if (window.location.pathname === `/audio/${track.slug}`) setAsked(startFromAddress(track.durationSeconds));
  }, [track.slug, track.durationSeconds]);
  const start = given ?? asked;
  const current = a.track?.slug === track.slug;
  const text = label ?? (current && a.playing ? "إيقاف مؤقت" : current ? "متابعة الاستماع" : "استمع");
  return (
    <button
      type="button"
      className={className ?? "r-button"}
      onClick={() => (current && start == null ? a.toggle() : a.play(track, start ?? null))}
      aria-pressed={current ? a.playing : undefined}
    >
      {text}{start ? <> <span className="r-time">{formatTime(start)}</span></> : null}
    </button>
  );
}

/** Chapters as real seek buttons; the current chapter is marked while playing. */
export function AudioChapterList({ track }: { track: AudioTrack }) {
  const a = useAudio();
  if (!track.chapters.length) return null;
  const current = a.track?.slug === track.slug;
  const activeIdx = current ? track.chapters.reduce((acc, c, i) => (a.time >= c.startSeconds ? i : acc), -1) : -1;
  return (
    <ol className="r-chapters" aria-label="فصول التسجيل">
      {track.chapters.map((c, i) => (
        <li key={`${c.startSeconds}-${i}`}>
          <button type="button" aria-current={i === activeIdx ? "true" : undefined} onClick={() => a.play(track, c.startSeconds)}>
            <span className="r-time">{formatTime(c.startSeconds)}</span>
            <span className="r-chapter-title">{c.title}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
