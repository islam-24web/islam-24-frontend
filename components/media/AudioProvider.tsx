"use client";
/**
 * One <audio> element for the whole site, mounted in the root layout so it
 * survives client navigation. Never autoplays: playback starts only from a
 * user action. Starting a video pauses audio (and vice versa) via a window
 * event, so two recordings never play at once.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getResume, saveResume } from "@/lib/reader/storage";

export interface AudioChapter { title: string; startSeconds: number; anchor: string | null }
export interface AudioTrack {
  slug: string;
  title: string;
  src: string;
  durationSeconds: number | null;
  chapters: AudioChapter[];
}

interface AudioState {
  track: AudioTrack | null;
  playing: boolean;
  time: number;
  duration: number;
  rate: number;
  error: boolean;
  play: (track: AudioTrack, startSeconds?: number | null) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  setRate: (rate: number) => void;
  close: () => void;
}

const Ctx = createContext<AudioState | null>(null);
export const MEDIA_EVENT = "i24:media-play";

export function useAudio(): AudioState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAudio outside AudioProvider");
  return v;
}

export { formatTime } from "@/lib/reader/time";

export default function AudioProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);
  const [error, setError] = useState(false);
  const lastSaved = useRef(0);

  useEffect(() => {
    document.body.dataset.player = track ? "on" : "off";
  }, [track]);

  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== "audio") ref.current?.pause();
    };
    window.addEventListener(MEDIA_EVENT, onOther);
    return () => window.removeEventListener(MEDIA_EVENT, onOther);
  }, []);

  const play = useCallback((next: AudioTrack, startSeconds?: number | null) => {
    const el = ref.current;
    if (!el) return;
    setError(false);
    const start = startSeconds ?? getResume(`/audio/${next.slug}`)?.t ?? 0;
    if (!track || track.src !== next.src) {
      setTrack(next);
      el.src = next.src;
      el.playbackRate = rate;
      const onReady = () => {
        el.currentTime = start;
        el.play().catch(() => setPlaying(false));
      };
      el.addEventListener("loadedmetadata", onReady, { once: true });
      el.load();
    } else {
      el.currentTime = start;
      el.play().catch(() => setPlaying(false));
    }
    window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: "audio" }));
  }, [track, rate]);

  const value = useMemo<AudioState>(() => ({
    track, playing, time, duration, rate, error, play,
    toggle: () => {
      const el = ref.current;
      if (!el || !track) return;
      if (el.paused) {
        window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: "audio" }));
        el.play().catch(() => setPlaying(false));
      } else el.pause();
    },
    seek: (s) => { if (ref.current) ref.current.currentTime = Math.max(0, s); },
    setRate: (r) => { setRateState(r); if (ref.current) ref.current.playbackRate = r; },
    close: () => {
      const el = ref.current;
      if (el) { el.pause(); el.removeAttribute("src"); el.load(); }
      setTrack(null); setPlaying(false); setTime(0); setDuration(0);
    },
  }), [track, playing, time, duration, rate, error, play]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio
        ref={ref}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => { if (track) { setError(true); setPlaying(false); } }}
        onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setTime(t);
          if (track && Math.abs(t - lastSaved.current) > 5) {
            lastSaved.current = t;
            saveResume({ path: `/audio/${track.slug}`, t });
          }
        }}
      />
    </Ctx.Provider>
  );
}
