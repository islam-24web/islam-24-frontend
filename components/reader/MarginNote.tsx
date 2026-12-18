import type { EditorialLink } from "@/lib/content/types";
import { chapterAt, KIND_LABEL, linkHref, RELATION_LABEL, targetTitle } from "@/lib/reader/links";
import { StarNode } from "@/components/chrome/FrameOrnament";
import { formatTimeServer } from "@/lib/reader/time";

/** One reference in the margin: a real link (full-page fallback) plus data for the panel. */
export default function MarginNote({ link, section }: { link: EditorialLink; section?: string }) {
  const chapter = chapterAt(link);
  return (
    <div className="r-note">
      <StarNode className="r-note-star" />
      <span className="r-note-kind">{RELATION_LABEL[link.relationType]} · {KIND_LABEL[link.target.kind]}</span>
      <a
        href={linkHref(link)}
        data-ref-kind={link.target.kind}
        data-ref-slug={link.target.ref.slug}
        data-ref-section={section}
        data-ref-start={link.startSeconds ?? undefined}
      >
        <span className="r-note-label">{link.label ?? targetTitle(link.target)}</span>
        {(chapter || link.startSeconds !== null) && (
          <span className="r-note-sub">
            {chapter}{link.startSeconds !== null && <> <span className="r-time">{formatTimeServer(link.startSeconds)}</span></>}
          </span>
        )}
      </a>
    </div>
  );
}
