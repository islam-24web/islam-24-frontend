/**
 * Local, read-only door to the CMS for building the static copy.
 * It adds the read-only token itself, so the build never sees it, and answers
 * only for the public content types listed here (never subscribers or users).
 */
import http from "node:http";

const CMS = process.env.CMS_ORIGIN;
const TOKEN = process.env.STRAPI_API_TOKEN;
if (!CMS || !TOKEN) throw new Error("CMS_ORIGIN and STRAPI_API_TOKEN are required");
const TYPES = new Set(["articles", "audio-recordings", "categories", "divine-names", "footer", "homepage", "journeys", "navigation", "pages", "quran-passages", "quran-surahs", "reading-home", "reference-sources", "videos"]);

http.createServer(async (req, res) => {
  const end = (status, body) => res.writeHead(status, { "Content-Type": "application/json" }).end(body);
  const url = new URL(req.url, CMS);
  const type = /^\/api\/([a-z-]+)(\/[A-Za-z0-9_-]+)?$/.exec(url.pathname)?.[1];
  if (req.method !== "GET" || !TYPES.has(type) || url.searchParams.get("status") === "draft") return end(403, "{}");
  try {
    const r = await fetch(new URL(url.pathname + url.search, CMS), { headers: { Accept: "application/json", Authorization: `Bearer ${TOKEN}` }, redirect: "error" });
    if (!r.ok && r.status !== 404) console.error(r.status, url.pathname);
    end(r.status, await r.text());
  } catch (e) { console.error("failed", url.pathname, e.name); end(502, "{}"); }
}).listen(Number(process.env.PORT || 14337), "127.0.0.1");
