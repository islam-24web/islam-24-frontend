import Link from "next/link";
import type { ReactNode } from "react";
import type { BlockNode, InlineNode } from "@/lib/content/blocks";
import { isExternalHref, safeHref } from "@/lib/safe/url";

/**
 * Renders Strapi "blocks" JSON as React elements. Only known node types are
 * rendered; text is escaped by React; links pass the protocol allowlist;
 * images in rich text are not rendered (media has dedicated fields).
 */
function Inline({ nodes }: { nodes: InlineNode[] | undefined }): ReactNode {
  if (!Array.isArray(nodes)) return null;
  return nodes.map((n, i) => {
    if (n?.type === "text") {
      let el: ReactNode = n.text;
      if (n.code) el = <code key={i}>{el}</code>;
      if (n.bold) el = <strong key={i}>{el}</strong>;
      if (n.italic) el = <em key={i}>{el}</em>;
      if (n.underline) el = <u key={i}>{el}</u>;
      if (n.strikethrough) el = <s key={i}>{el}</s>;
      return <span key={i}>{el}</span>;
    }
    if (n?.type === "link") {
      const href = safeHref(n.url);
      if (!href) return <span key={i}><Inline nodes={n.children} /></span>;
      return isExternalHref(href)
        ? <a key={i} href={href} rel="noopener noreferrer nofollow" className="r-link"><Inline nodes={n.children} /></a>
        : <Link key={i} href={href} className="r-link"><Inline nodes={n.children} /></Link>;
    }
    return null;
  });
}

export function RichBlocks({ blocks, idPrefix }: { blocks: BlockNode[]; idPrefix?: string }) {
  let p = 0;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "paragraph": {
            p += 1;
            const id = idPrefix ? `${idPrefix}-p${p}` : undefined;
            return <p key={i} id={id}><Inline nodes={b.children} /></p>;
          }
          case "heading":
            return b.level <= 2 ? <h3 key={i}><Inline nodes={b.children} /></h3> : <h4 key={i}><Inline nodes={b.children} /></h4>;
          case "quote":
            return <blockquote key={i}><Inline nodes={b.children} /></blockquote>;
          case "list": {
            const items = b.children.map((li, j) => li.type === "list-item" ? <li key={j}><Inline nodes={li.children} /></li> : null);
            return b.format === "ordered" ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>;
          }
          case "code":
            return <pre key={i}><code><Inline nodes={b.children} /></code></pre>;
          default:
            return null;
        }
      })}
    </>
  );
}
