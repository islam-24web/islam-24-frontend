/**
 * URL guards for values that come from the CMS. Anything that is not an
 * absolute http(s) URL or a same-site path is dropped, so a pasted
 * "javascript:" or "data:" link can never reach an href or src.
 */

const SITE_PATH_RE = /^\/(?!\/)[^\s\\]*$/;

/** Same-site path ("/asma-allah/x#y") or absolute http(s) URL, else null. */
export function safeHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > 2048) return null;
  if (SITE_PATH_RE.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** True for absolute http(s) URLs only (used to mark external links). */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/** Section anchors are editor-supplied; keep them to a safe, stable alphabet. */
const ANCHOR_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
export function safeAnchor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase();
  return ANCHOR_RE.test(value) ? value : null;
}
