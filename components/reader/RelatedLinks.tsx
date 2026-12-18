import type { EditorialLink, SourceRef } from "@/lib/content/types";
import { KIND_LABEL, linkHref, RELATION_LABEL, targetTitle } from "@/lib/reader/links";
import { safeHref } from "@/lib/safe/url";

/** Owner-approved links only (already filtered by policy). Omitted when empty. */
export function RelatedLinks({ links, heading = "مرتبط بهذا" }: { links: EditorialLink[]; heading?: string }) {
  if (!links.length) return null;
  return (
    <section aria-labelledby="related-h" style={{ marginBlockStart: "2.5rem" }}>
      <h2 id="related-h" className="r-h3">{heading}</h2>
      <ul className="r-list">
        {links.map((l, i) => (
          <li key={i}>
            <a className="r-list-link" href={linkHref(l)}>
              <span className="r-list-meta">{RELATION_LABEL[l.relationType]} · {KIND_LABEL[l.target.kind]}</span>
              <span className="r-list-title">{l.label ?? targetTitle(l.target)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SourceLine({ s }: { s: SourceRef }) {
  const href = s.url ? safeHref(s.url) : null;
  const parts = [s.author, s.edition, s.publisher, s.year].filter(Boolean).join("، ");
  return (
    <>
      {href ? <a href={href} rel="noopener noreferrer">{s.title}</a> : <span>{s.title}</span>}
      {parts && <span className="r-muted"> — {parts}</span>}
    </>
  );
}

export function SourcesList({ sources, heading = "المصادر" }: { sources: SourceRef[]; heading?: string }) {
  if (!sources.length) return null;
  return (
    <section aria-labelledby="sources-h" style={{ marginBlockStart: "2.5rem" }}>
      <h2 id="sources-h" className="r-h3">{heading}</h2>
      <ul className="r-citation" style={{ display: "grid", gap: "0.5rem", paddingInlineStart: "1.25rem" }}>
        {sources.map((s) => <li key={s.documentId}><SourceLine s={s} /></li>)}
      </ul>
    </section>
  );
}
