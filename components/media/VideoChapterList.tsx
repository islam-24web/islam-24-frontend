"use client";
import { formatTime } from "./AudioProvider";
import type { Chapter } from "@/lib/content/types";

/** Real ?t= links (shareable); on this page they restart the facade at that time. */
export default function VideoChapterList({ slug, chapters }: { slug: string; chapters: Chapter[] }) {
  if (!chapters.length) return null;
  return (
    <ol className="r-chapters" aria-label="فصول الفيديو">
      {chapters.map((c, i) => (
        <li key={`${c.startSeconds}-${i}`}>
          <a
            href={`/videos/${slug}?t=${c.startSeconds}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              history.replaceState(history.state, "", `/videos/${slug}?t=${c.startSeconds}`);
              window.dispatchEvent(new CustomEvent("i24:video-seek", { detail: c.startSeconds }));
              document.querySelector(".r-video")?.scrollIntoView({ block: "nearest" });
            }}
          >
            <span className="r-time">{formatTime(c.startSeconds)}</span>
            <span className="r-chapter-title">{c.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
