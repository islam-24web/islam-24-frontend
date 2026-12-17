import Link from "next/link";
import { formatTimeServer } from "@/lib/reader/time";

export interface MediaListItem { href: string; title: string; summary: string | null; durationSeconds: number | null; kind: "audio" | "video" }

export default function MediaList({ items }: { items: MediaListItem[] }) {
  return (
    <ul className="r-list">
      {items.map((it) => (
        <li key={it.href}>
          <Link className="r-list-link" href={it.href}>
            <span className="r-list-meta">
              {it.kind === "audio" ? "تسجيل صوتي" : "فيديو"}
              {it.durationSeconds ? <> · <span className="r-time">{formatTimeServer(it.durationSeconds)}</span></> : null}
            </span>
            <span className="r-list-title">{it.title}</span>
            {it.summary && <span className="r-muted" style={{ display: "block" }}>{it.summary}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
