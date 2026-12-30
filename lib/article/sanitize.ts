/**
 * Strips document-level HTML wrappers and head-only tags from article body
 * content. Strapi editors occasionally paste a full HTML document (with
 * <html>, <head>, <title>, <meta>, <style>, etc.) into the body — when that
 * goes through dangerouslySetInnerHTML it produces duplicate <title> tags,
 * orphan <meta> declarations, and other things Ahrefs/Google read as
 * page-level signals. This sanitizer keeps only what's safe in <main>.
 *
 * Pure string transform. Intentionally conservative — we don't try to be a
 * general HTML sanitizer (we trust the CMS authors for the body); we just
 * remove the structural tags that cannot legally appear inside <body>.
 */

const MARKDOWN_FENCE_OPEN_RE = /^\s*```[a-zA-Z]*\s*\n/;
const MARKDOWN_FENCE_CLOSE_RE = /\n```\s*$/;

const DOCTYPE_RE = /<!doctype[^>]*>/gi;
const HTML_TAG_RE = /<\/?html\b[^>]*>/gi;
const HEAD_BLOCK_RE = /<head\b[^>]*>[\s\S]*?<\/head>/gi;
const BODY_TAG_RE = /<\/?body\b[^>]*>/gi;
// Defensive: catch any of these that slip through outside a <head> block.
// Editors sometimes paste a JSON-LD block into the body. The page already
// emits validated schema, and these copies carry wrong URLs and incomplete
// publishers (Ahrefs: schema.org validation errors on every divine name).
const JSON_LD_RE = /<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi;
// The same block after a save in the Strapi rich-text editor: the <script> tag
// is dropped and its JSON stays as a normal paragraph that readers can see.
const Q = '(?:"|&quot;|&#34;)';
const GAP = "(?:\\s|&nbsp;|<br\\s*/?>)*";
const JSON_LD_TEXT_RE = new RegExp(
  `<p\\b[^>]*>${GAP}\\{${GAP}${Q}@(?:context|graph)${Q}${GAP}:(?:(?!</p>)[\\s\\S])*</p>`,
  "gi",
);
const LEGACY_LINKS: Array<[RegExp, string]> = [
  [/href="(https?:\/\/(www\.)?islam-24\.com)?\/apps\/sibaq-al-firdaws"/gi, 'href="/apps/sibaq"'],
];
const H1_OPEN_RE = /<h1(\s[^>]*)?>/gi;
const H1_CLOSE_RE = /<\/h1\s*>/gi;
const ORPHAN_HEAD_TAG_RE = /<(title|meta|link|base)\b[^>]*(?:\/>|>[\s\S]*?<\/\1>)/gi;

export function sanitizeArticleBody(html: string): string {
  if (!html) return "";
  const relinked = LEGACY_LINKS.reduce((out, [re, to]) => out.replace(re, to), html);
  return relinked
    .replace(MARKDOWN_FENCE_OPEN_RE, "")
    .replace(MARKDOWN_FENCE_CLOSE_RE, "")
    .replace(DOCTYPE_RE, "")
    .replace(HEAD_BLOCK_RE, "")
    .replace(HTML_TAG_RE, "")
    .replace(BODY_TAG_RE, "")
    .replace(ORPHAN_HEAD_TAG_RE, "")
    .replace(JSON_LD_RE, "")
    .replace(JSON_LD_TEXT_RE, "")
    // The article page renders the title as the page's only <h1>; body
    // headings pasted as <h1> become <h2> so each page keeps a single h1.
    .replace(H1_OPEN_RE, "<h2$1")
    .replace(H1_CLOSE_RE, "</h2>")
    .trim();
}
