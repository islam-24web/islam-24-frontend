/**
 * Legacy CMS bodies are CKEditor HTML. Until a maintained allowlist sanitiser
 * is approved, they are NOT injected as HTML. This extracts their visible text
 * into plain structural blocks (heading / paragraph / list item / quote) that
 * React renders as escaped text, so no markup, attribute or URL from the CMS
 * can reach the DOM. Links inside legacy bodies therefore render as text.
 */

export type TextBlockKind = "h2" | "h3" | "p" | "li" | "quote";
export interface TextBlock {
  kind: TextBlockKind;
  text: string;
}

const DROP_WITH_CONTENT_RE =
  /<(script|style|template|noscript|iframe|object|embed|svg|math|head|title|textarea|select|button|form)\b[\s\S]*?<\/\1\s*>/gi;
const COMMENT_RE = /<!--[\s\S]*?-->|<![^>]*>|<\?[^>]*>/g;
const TOKEN_RE = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|([^<]+)|(<)/g;

const BLOCK_KIND: Record<string, TextBlockKind> = {
  h1: "h2", h2: "h2", h3: "h3", h4: "h3", h5: "h3", h6: "h3",
  p: "p", li: "li", blockquote: "quote", dd: "p", dt: "p", figcaption: "p",
};
const BREAKING = new Set(["div", "section", "article", "ul", "ol", "table", "tr", "td", "th", "br", "hr", "dl", "figure", "main", "aside", "header", "footer", "pre"]);

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (m, body: string) => {
    if (body[0] === "#") {
      const cp = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : "";
    }
    return NAMED[body.toLowerCase()] ?? m;
  });
}

export function legacyHtmlToBlocks(html: string | null | undefined, maxBlocks = 400): TextBlock[] {
  if (!html) return [];
  const src = html.replace(COMMENT_RE, " ").replace(DROP_WITH_CONTENT_RE, " ");
  const blocks: TextBlock[] = [];
  const stack: TextBlockKind[] = [];
  let buffer = "";

  const flush = () => {
    const text = decodeEntities(buffer).replace(/\s+/g, " ").trim();
    buffer = "";
    if (text && blocks.length < maxBlocks) blocks.push({ kind: stack[stack.length - 1] ?? "p", text });
  };

  for (const m of src.matchAll(TOKEN_RE)) {
    const [token, tagName, text, stray] = m;
    if (text !== undefined) { buffer += text; continue; }
    if (stray) { buffer += "<"; continue; }
    const tag = tagName.toLowerCase();
    const closing = token.startsWith("</");
    if (BLOCK_KIND[tag]) {
      flush();
      if (closing) stack.pop();
      else stack.push(BLOCK_KIND[tag]);
    } else if (BREAKING.has(tag)) {
      flush();
    }
    // Inline tags (a, strong, em, span…) are dropped; their text is kept.
  }
  flush();
  return blocks;
}

/** Plain text for summaries/search keys only (never for display of sacred text). */
export function legacyHtmlToText(html: string | null | undefined): string {
  return legacyHtmlToBlocks(html).map((b) => b.text).join("\n");
}
