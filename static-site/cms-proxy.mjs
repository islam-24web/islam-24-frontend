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

// The build asks for many things at once: a few at a time, same question once,
// and three tries, so a short network drop does not become a missing page.
let free = 6; const waiting = []; const answers = new Map(); let failures = 0;
const slot = () => (free > 0 ? (free--, Promise.resolve()) : new Promise((r) => waiting.push(r)));
const release = () => { const next = waiting.shift(); if (next) next(); else free++; };
async function ask(target) {
  await slot();
  try {
    for (let n = 1; ; n++) {
      try {
        const r = await fetch(new URL(target, CMS), { headers: { Accept: "application/json", Authorization: `Bearer ${TOKEN}` }, redirect: "error", signal: AbortSignal.timeout(15000) });
        const body = await r.text();
        if (r.status >= 500 || r.status === 429) throw new Error(`status ${r.status}`);
        return { status: r.status, body };
      } catch (e) {
        if (n === 3) throw e;
        await new Promise((r) => setTimeout(r, n * 700));
      }
    }
  } finally { release(); }
}

http.createServer(async (req, res) => {
  const end = (status, body) => res.writeHead(status, { "Content-Type": "application/json" }).end(body);
  if (req.url === "/failures") return end(200, String(failures));
  const url = new URL(req.url, CMS);
  const type = /^\/api\/([a-z-]+)(\/[A-Za-z0-9_-]+)?$/.exec(url.pathname)?.[1];
  if (req.method !== "GET" || !TYPES.has(type) || url.searchParams.get("status") === "draft") return end(403, "{}");
  const key = url.pathname + url.search;
  if (!answers.has(key)) answers.set(key, ask(key));
  try {
    const { status, body } = await answers.get(key);
    if (status >= 400 && status !== 404) { failures++; console.error(status, url.pathname); }
    end(status, body);
  } catch (e) {
    answers.delete(key); failures++;
    console.error("failed", url.pathname, e.cause?.code ?? e.message);
    end(502, "{}");
  }
}).listen(Number(process.env.PORT || 14337), "127.0.0.1");
