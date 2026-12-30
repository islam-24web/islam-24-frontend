/**
 * Saves the running site (`next build` + `next start`) as static files.
 * Every page keeps its address, HTML and in-app navigation data (RSC).
 *   node static-site/snapshot.mjs http://localhost:3421 static-site/out
 * Fails when a sitemap page is not 200, so a broken copy is never published.
 */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileFor } from "./address.mjs";
import { normalizeArabic } from "../lib/arabic/normalize.ts";

const [origin, out] = process.argv.slice(2);
if (path.basename(out ?? "") !== "out") throw new Error("the output folder must be named out");
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://islam-24.com").replace(/\/$/, "");
const text = (u) => fetch(origin + u).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status} ${u}`))));
async function save(file, body) {
  const f = path.resolve(out, file.replace(/^\//, ""));
  if (!f.startsWith(path.resolve(out) + path.sep)) throw new Error(`unsafe path ${file}`);
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, body);
}
async function pool(list, n, fn) { while (list.length) await Promise.all(list.splice(0, n).map(fn)); }

await rm(out, { recursive: true, force: true });
await cp("public", out, { recursive: true });
await cp(".next/static", path.join(out, "_next/static"), { recursive: true });

const listed = [...(await text("/sitemap.xml")).matchAll(/<loc>([^<]*)/g)].map((m) => m[1].replaceAll("&amp;", "&").replace(site, "") || "/");
const queue = [...new Set([...listed, "/", "/blog", "/search", "/saved", "/apps/sibaq"])];
const seen = new Set(queue);
const bad = [], broken = [], pages = [], images = new Set();
const isPage = (p) => !/^\/(_next|api|jobs|en)(\/|$)/.test(p) && !/\.[a-z0-9]{2,5}($|\?)/i.test(p) && !p.startsWith("/search?");

await pool(queue, 8, async (p) => {
  // This visitor name makes Next put title and meta tags in <head>, not after the content.
  const r = await fetch(origin + p, { redirect: "manual", headers: { "User-Agent": "Twitterbot/1.0" } });
  if (r.status >= 300 && r.status < 400) return; // the Worker's redirect table answers these
  const html = await r.text();
  if (r.status !== 200) { (listed.includes(p) ? bad : broken).push(`${r.status} ${p}`); return; }
  const rsc = await fetch(origin + p, { headers: { RSC: "1" } });
  if (!(rsc.headers.get("content-type") || "").includes("x-component")) throw new Error(`no RSC for ${p}`);
  const u = new URL(p, site);
  const f = fileFor(decodeURIComponent(u.pathname), u.searchParams);
  await save(`_pages${f}.html`, html);
  await save(`_pages${f}.rsc`, Buffer.from(await rsc.arrayBuffer()));
  pages.push(p);
  for (const m of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
    // ?t= (start time) is read in the browser: it is the same page, not another one.
    const l = m[1].replaceAll("&amp;", "&").split("#")[0].replace(/\?t=\d+$/, "") || "/";
    if (!l.startsWith("//") && !seen.has(l) && isPage(l)) { seen.add(l); queue.push(l); }
  }
  for (const m of html.matchAll(/https?:\/\/[^"'\s<>\\]*\/opengraph-image[^"'\s<>\\]*/g)) images.add(new URL(m[0].replaceAll("&amp;", "&")).pathname);
});

await pool([...images], 6, async (p) => {
  const r = await fetch(origin + p);
  if (r.ok) await save(`_pages${p}.png`, Buffer.from(await r.arrayBuffer()));
  else bad.push(`${r.status} ${p}`);
});
for (const f of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"]) await save(f, await text(f));
const nf = await fetch(`${origin}/static-404-check/x`);
if (nf.status !== 404) throw new Error("404 page expected");
await save("_pages/404.html", await nf.text());

// Reader side panel and saved items: the same public JSON the site serves.
const KIND = { "asma-allah": "name", article: "article", quran: "passage", audio: "audio", videos: "video", journeys: "journey" };
const refs = pages.map((p) => p.split("?")[0].split("/")).filter(([, a, b, c]) => KIND[a] && b && !c).map(([, a, b]) => `${KIND[a]}/${b}`);
let saved = 0;
await pool(refs, 8, async (k) => {
  const r = await fetch(`${origin}/api/reference/${k}`);
  if (r.ok) { await save(`_pages/api/reference/${k}.json`, await r.text()); saved++; }
});

// Search index: names and articles, from the public CMS API.
const cms = process.env.STRAPI_INTERNAL_URL || process.env.NEXT_PUBLIC_STRAPI_URL;
const all = async (q) => (await (await fetch(`${cms}/api/${q}&pagination[pageSize]=100`)).json()).data;
const articles = await all("articles?sort[0]=published_date:desc&populate[featured_image][fields][0]=url&populate[featured_image][fields][1]=alternativeText&populate[category][fields][0]=name&populate[category][fields][1]=slug");
const names = await all("divine-names?sort[0]=number:asc&fields[0]=slug&fields[1]=arabic&fields[2]=transliteration");
const plain = (h) => String(h ?? "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
const index = {
  names: names.filter((n) => pages.includes(`/asma-allah/${n.slug}`)).map((n) => ({ title: n.arabic, href: `/asma-allah/${n.slug}`, meta: n.transliteration ?? null })),
  articles: articles.filter((a) => pages.includes(`/article/${a.slug}`)).map((a) => ({
    article: { id: a.id, title: a.title, slug: a.slug, excerpt: a.excerpt, featured_image: a.featured_image && { url: a.featured_image.url, alternativeText: a.featured_image.alternativeText }, category: a.category && { name: a.category.name, slug: a.category.slug }, author_name: a.author_name, published_date: a.published_date, reading_time: a.reading_time },
    text: normalizeArabic(plain([a.title, a.excerpt, a.quickAnswer, a.category?.name, a.content].join(" "))),
  })),
};
await save("search-index.json", JSON.stringify(index));

// Headers for files the Worker does not touch. TEST_COPY keeps the test address out of search.
await save("_headers", [
  "/*", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Strict-Transport-Security: max-age=31536000; includeSubDomains",
  ...(process.env.TEST_COPY === "1" ? ["  X-Robots-Tag: noindex, nofollow"] : []),
  "/_next/static/*", "  Cache-Control: public, max-age=31536000, immutable", "",
].join("\n"));
const { redirects } = JSON.parse(await readFile(".next/routes-manifest.json", "utf8"));
await writeFile("static-site/redirects.json", JSON.stringify(redirects.map(({ regex, destination, statusCode }) => ({ regex, destination, statusCode })), null, 1));
console.log(JSON.stringify({ sitemap: listed.length, pages: pages.length, images: images.size, refs: saved, names: index.names.length, articles: index.articles.length, broken }, null, 1));
if (bad.length) { console.error("NOT SAVED:", bad); process.exit(1); }
