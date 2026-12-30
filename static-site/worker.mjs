/**
 * Serves the saved copy of islam-24.com. On the live domain (LIVE=1) anything the
 * copy does not hold goes on to the normal server: the newsletter, the editor's
 * preview, CMS notices, pages published after the last build and older files.
 */
import { fileFor } from "./address.mjs";
import redirects from "./redirects.json";

const TABLE = redirects.map((r) => ({ ...r, re: new RegExp(r.regex) }));
const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};
const PAGE_CACHE = "public, max-age=0, must-revalidate";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const send = (body, status, headers = {}) => {
      const h = new Headers({ ...SECURITY, ...headers });
      if (url.pathname.startsWith("/apps/")) h.set("X-Frame-Options", "SAMEORIGIN"); // app pages frame their own app
      if (env.TEST_COPY === "1") {
        h.set("X-Robots-Tag", "noindex, nofollow"); // the test address stays out of search
        // ...and out of the site's visitor statistics (Google Tag Manager is not loaded).
        if (!url.pathname.startsWith("/apps/")) h.set("Content-Security-Policy", "script-src 'self' 'unsafe-inline'");
      }
      return new Response(request.method === "HEAD" ? null : body, { status, headers: h });
    };
    const stored = async (file, type, status = 200, extra = {}) => {
      const r = await env.ASSETS.fetch(new Request(new URL(`/_pages${file}`, url.origin), { headers: request.headers.has("If-None-Match") ? { "If-None-Match": request.headers.get("If-None-Match") } : {} }));
      const etag = r.headers.get("ETag");
      if (r.status === 304 && status === 200) return send(null, 304, { ETag: etag ?? "", "Cache-Control": PAGE_CACHE, ...extra });
      if (r.status !== 200) return null;
      return send(r.body, status, { "Content-Type": type, "Cache-Control": PAGE_CACHE, ...(etag && status === 200 ? { ETag: etag } : {}), ...extra });
    };
    const server = () => (env.ORIGIN ? fetch(new Request(env.ORIGIN + url.pathname + url.search, request), { redirect: "manual" }) : fetch(request));
    const live = env.LIVE === "1";
    const missing = async () => (live && !url.pathname.startsWith("/_pages")) ? server() : (await stored("/404.html", "text/html; charset=utf-8", 404)) ?? send("Not found", 404);

    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return send("Bad request", 400); }

    if (live && (/^\/api\/(newsletter|revalidate|preview)(\/|$)/.test(path) || /__prerender_bypass=/.test(request.headers.get("Cookie") ?? ""))) return server();
    if (path === "/api/newsletter" && request.method === "POST") {
      return send(JSON.stringify({ error: "الاشتراك متوقف في النسخة التجريبية" }), 503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    }
    if (request.method !== "GET" && request.method !== "HEAD") return send("Method not allowed", 405, { Allow: "GET, HEAD" });
    if (path.startsWith("/_pages")) return missing();
    if (/^\/(jobs|en)(\/|$)/.test(path)) return send("Gone", 410, { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" });

    // Real files (scripts, images, app files). Files of an older release are not in the copy: the server has them.
    if (/^\/_next\/|\.[a-z0-9]{2,5}$/i.test(path)) {
      const r = await env.ASSETS.fetch(request);
      if (![200, 206, 304].includes(r.status)) return missing();
      const extra = Object.fromEntries(["Content-Type", "ETag", "Cache-Control"].map((k) => [k, r.headers.get(k)]).filter(([, v]) => v));
      if (path.startsWith("/_next/static/")) extra["Cache-Control"] = "public, max-age=31536000, immutable";
      return send(r.status === 304 ? null : r.body, r.status, extra);
    }

    for (const r of TABLE) {
      const m = r.re.exec(url.pathname);
      if (!m) continue;
      const to = r.destination.replace(/:[a-z]+\+?/i, m[1] ?? "");
      if (to.startsWith("//")) return missing();
      return send(null, r.statusCode, { Location: to + url.search });
    }
    if (path === "/blog" && url.searchParams.get("page") === "1") {
      url.searchParams.delete("page");
      return send(null, 308, { Location: `/blog${url.search}` });
    }

    // Public by design (browser key); set as a Worker variable, never in the repo.
    if (path === "/api/firebase-web-key") return send(JSON.stringify({ apiKey: env.FIREBASE_WEB_API_KEY ?? "" }), 200, { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" });
    if (path === "/api/firebase-web-key/script") return send(`window.__FIREBASE_WEB_KEY__=${JSON.stringify(env.FIREBASE_WEB_API_KEY ?? "")};`, 200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=300" });

    const ref = /^\/api\/reference\/[a-z]+\/[a-z0-9-]+$/i.test(path);
    if (ref) return (await stored(`${path}.json`, "application/json", 200, { "X-Robots-Tag": "noindex" })) ?? send('{"error":"not_found"}', 404, { "Content-Type": "application/json" });
    if (path.startsWith("/api/")) return missing();
    if (path.endsWith("/opengraph-image")) return (await stored(`${path}.png`, "image/png")) ?? missing();

    const file = fileFor(path, url.searchParams);
    const vary = { Vary: "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch" };
    if (request.headers.get("RSC") === "1") return (await stored(`${file}.rsc`, "text/x-component", 200, vary)) ?? missing();
    return (await stored(`${file}.html`, "text/html; charset=utf-8", 200, vary)) ?? missing();
  },
};
