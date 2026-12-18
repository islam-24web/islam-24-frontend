import { legacyHtmlToBlocks } from "@/lib/content/legacy-text";

/** Legacy CMS HTML shown as structured plain text (no HTML injection). */
export default function LegacyText({ html }: { html: string }) {
  const blocks = legacyHtmlToBlocks(html);
  const items: React.ReactNode[] = [];
  let list: string[] = [];
  const flushList = (key: number) => {
    if (list.length) items.push(<ul key={`l${key}`}>{list.map((t, i) => <li key={i}>{t}</li>)}</ul>);
    list = [];
  };
  blocks.forEach((b, i) => {
    if (b.kind === "li") { list.push(b.text); return; }
    flushList(i);
    if (b.kind === "h2") items.push(<h2 key={i}>{b.text}</h2>);
    else if (b.kind === "h3") items.push(<h3 key={i}>{b.text}</h3>);
    else if (b.kind === "quote") items.push(<blockquote key={i}>{b.text}</blockquote>);
    else items.push(<p key={i}>{b.text}</p>);
  });
  flushList(blocks.length);
  return <>{items}</>;
}
