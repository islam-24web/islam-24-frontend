import type { AudioTrack } from "@/components/media/AudioProvider";
import type { AudioRecording } from "@/lib/content/types";

export function trackOf(a: AudioRecording): AudioTrack | null {
  if (!a.file?.url) return null;
  return { slug: a.slug, title: a.title, src: a.file.url, durationSeconds: a.durationSeconds, chapters: a.chapters };
}
