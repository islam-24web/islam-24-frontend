/**
 * YouTube URL handling. The owner pastes a URL or a bare video ID in the CMS.
 * Only these exact hosts are accepted; the player URL is always rebuilt from
 * the validated ID, never from the pasted string. Kept identical to the backend copy in
 * backend src/editorial/youtube.ts so both sides agree on what is valid.
 */

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const WATCH_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);
const SHORT_HOSTS = new Set(["youtu.be"]);
const EMBED_HOSTS = new Set(["youtube-nocookie.com", "www.youtube-nocookie.com", ...WATCH_HOSTS]);
const PATH_PREFIXES = ["/embed/", "/shorts/", "/live/", "/v/"];

export function isYouTubeId(value: unknown): value is string {
  return typeof value === "string" && ID_RE.test(value);
}

/** Returns the 11-character video ID, or null for anything not allowlisted. */
export function parseYouTubeInput(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const input = raw.trim();
  if (!input || input.length > 300) return null;
  if (ID_RE.test(input)) return input;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || (url.port && url.port !== "443" && url.port !== "80")) return null;
  const host = url.hostname.toLowerCase();

  let candidate: string | null = null;
  if (SHORT_HOSTS.has(host)) {
    candidate = url.pathname.slice(1).split("/")[0] || null;
  } else if (WATCH_HOSTS.has(host) && url.pathname === "/watch") {
    candidate = url.searchParams.get("v");
  } else if (EMBED_HOSTS.has(host)) {
    const prefix = PATH_PREFIXES.find((p) => url.pathname.startsWith(p));
    if (prefix) candidate = url.pathname.slice(prefix.length).split("/")[0] || null;
  }
  return candidate && ID_RE.test(candidate) ? candidate : null;
}

/** Privacy-enhanced player URL built only from a validated ID. */
export function youTubeEmbedUrl(id: string, startSeconds?: number | null): string {
  if (!ID_RE.test(id)) throw new Error("Invalid YouTube ID");
  const params = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
  if (startSeconds && Number.isFinite(startSeconds) && startSeconds > 0) {
    params.set("start", String(Math.floor(startSeconds)));
  }
  params.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

/** Canonical watch URL for the accessible direct link and VideoObject.url. */
export function youTubeWatchUrl(id: string, startSeconds?: number | null): string {
  if (!ID_RE.test(id)) throw new Error("Invalid YouTube ID");
  const t = startSeconds && startSeconds > 0 ? `&t=${Math.floor(startSeconds)}s` : "";
  return `https://www.youtube.com/watch?v=${id}${t}`;
}
