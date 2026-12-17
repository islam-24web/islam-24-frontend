// QA-ONLY mock of the Strapi 5 REST API subset used by the frontend.
// Usage: FIXTURE_SET=populated|empty|one|many node qa/mock-strapi/server.mjs
// Control: GET /__stats, POST /__reset, POST /__mode?state=ok|down|slow|error, POST /__set?name=empty
// Binds to 127.0.0.1 only. Serves a generated WAV tone with HTTP Range support.
import http from "node:http";
import { SETS, QA_MARKER } from "./fixtures.mjs";

const PORT = Number(process.env.MOCK_PORT || 1338);
const PREVIEW_TOKEN = process.env.QA_PREVIEW_TOKEN || "qa-preview-token";
let setName = process.env.FIXTURE_SET || "populated";
let db = SETS[setName]();
let state = "ok";
const stats = new Map();

const SINGLE = new Set(["reading-home", "navigation", "footer", "homepage"]);

function wav(seconds = 60, rate = 8000) {
  const samples = seconds * rate;
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    // A quiet tone whose pitch changes every 20 s, so chapter seeks are audible.
    const f = 220 * (1 + Math.floor(i / rate / 20) * 0.5);
    buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * f * i) / rate) * 3000), 44 + i * 2);
  }
  return buf;
}
const TONE = wav();
const POSTER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><rect width="1280" height="720" fill="#1e4d3b"/><text x="640" y="380" font-size="64" fill="#f7f2e8" text-anchor="middle" font-family="sans-serif">QA poster — ${QA_MARKER}</text></svg>`;

const byId = (collection, id) => (db[collection] || []).find((r) => r.documentId === id) ?? (db.single[collection]?.documentId === id ? db.single[collection] : null);

function isPublished(r) { return Boolean(r && r.publishedAt); }

/** Resolve {$ref} relations; unpublished targets disappear under status=published, like Strapi 5. */
function resolve(value, status, depth = 0) {
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => resolve(v, status, depth + 1)).filter((v) => v !== undefined);
  if (value.$ref) {
    const target = byId(value.$ref, value.id);
    if (!target || (status === "published" && !isPublished(target))) return null;
    // One level of relation data, like a narrow populate.
    const { sections, marginLinks, links, steps, sequence, content, transcript, body, ...shallow } = target;
    return resolve(shallow, status, depth + 1);
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = resolve(v, status, depth + 1);
  return out;
}

function get(obj, path) {
  return path.reduce((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    if (Array.isArray(acc)) return acc.flatMap((x) => { const v = x?.[key]; return v === undefined ? [] : [v]; });
    return acc[key];
  }, obj);
}

function matches(record, filters) {
  return filters.every(({ path, op, value }) => {
    let v = get(record, path);
    const list = Array.isArray(v) ? v.flat() : [v];
    return list.some((x) => {
      if (x === undefined || x === null) return false;
      const s = String(x);
      if (op === "$eq") return s === value;
      if (op === "$ne") return s !== value;
      if (op === "$containsi") return s.toLowerCase().includes(value.toLowerCase());
      if (op === "$in") return value.split(",").includes(s);
      if (op === "$lte") return Number(x) <= Number(value);
      if (op === "$gte") return Number(x) >= Number(value);
      return false;
    });
  });
}

function parseQuery(url) {
  const filters = []; const fields = []; const sort = [];
  let page = 1; let pageSize = 25;
  for (const [k, v] of url.searchParams) {
    const fm = /^filters((?:\[[^\]]+\])+)$/.exec(k);
    if (fm) {
      const parts = fm[1].slice(1, -1).split("][");
      const op = parts.pop();
      if (parts[0] === "$or") continue; // legacy $or filters: ignored (returns superset)
      filters.push({ path: parts, op, value: v });
    } else if (/^fields\[\d+\]$/.test(k)) fields.push(v);
    else if (/^sort\[\d+\]$/.test(k)) sort.push(v.split(":"));
    else if (k === "pagination[page]") page = Math.max(1, Number(v) || 1);
    else if (k === "pagination[pageSize]") pageSize = Math.min(Math.max(1, Number(v) || 25), 1000);
  }
  return { filters, fields, sort, page, pageSize, status: url.searchParams.get("status") || "published" };
}

function project(r, fields) {
  if (!fields.length) return r;
  const out = { id: r.id ?? 1, documentId: r.documentId };
  for (const [k, v] of Object.entries(r)) if (fields.includes(k) || typeof v === "object") out[k] = v;
  return out;
}

function send(res, code, body, headers = {}) {
  const payload = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", ...headers });
  res.end(payload);
}

function serveMedia(req, res, name) {
  if (name === "qa-poster.svg") return send(res, 200, POSTER, { "content-type": "image/svg+xml", "cache-control": "no-store" });
  if (name !== "qa-tone-60s.wav") return send(res, 404, "not found", { "content-type": "text/plain" });
  const total = TONE.length;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  const base = { "content-type": "audio/wav", "accept-ranges": "bytes", "cache-control": "no-store" };
  if (!range) { res.writeHead(200, { ...base, "content-length": total }); return res.end(TONE); }
  let start = range[1] === "" ? total - Number(range[2]) : Number(range[1]);
  let end = range[1] !== "" && range[2] !== "" ? Number(range[2]) : total - 1;
  if (start >= total || start < 0 || end < start) { res.writeHead(416, { ...base, "content-range": `bytes */${total}` }); return res.end(); }
  end = Math.min(end, total - 1);
  res.writeHead(206, { ...base, "content-range": `bytes ${start}-${end}/${total}`, "content-length": end - start + 1 });
  res.end(TONE.subarray(start, end + 1));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/__stats") return send(res, 200, { set: setName, state, requests: Object.fromEntries(stats) });
  if (url.pathname === "/__reset" && req.method === "POST") { stats.clear(); return send(res, 200, { ok: true }); }
  if (url.pathname === "/__mode" && req.method === "POST") { state = url.searchParams.get("state") || "ok"; return send(res, 200, { state }); }
  if (url.pathname === "/__set" && req.method === "POST") {
    const name = url.searchParams.get("name");
    if (!SETS[name]) return send(res, 400, { error: "unknown set" });
    setName = name; db = SETS[name](); stats.clear(); return send(res, 200, { set: name });
  }
  if (url.pathname.startsWith("/uploads/")) return serveMedia(req, res, url.pathname.slice(9));

  const m = /^\/api\/([a-z-]+)$/.exec(url.pathname);
  if (!m) return send(res, 404, { data: null, error: { status: 404 } });
  const key = `${req.method} ${url.pathname}${url.searchParams.get("status") === "draft" ? " [draft]" : ""}`;
  stats.set(key, (stats.get(key) || 0) + 1);

  if (state === "down") { req.socket.destroy(); return; }
  if (state === "error") return send(res, 503, { error: { status: 503, message: "QA simulated outage" } });
  if (state === "slow") await new Promise((r) => setTimeout(r, 2500));

  const q = parseQuery(url);
  if (q.status === "draft" && req.headers.authorization !== `Bearer ${PREVIEW_TOKEN}`) {
    return send(res, 403, { data: null, error: { status: 403, message: "Forbidden" } });
  }
  const name = m[1];
  if (SINGLE.has(name)) {
    const r = db.single[name];
    if (!r || (q.status === "published" && !isPublished(r))) return send(res, 404, { data: null, error: { status: 404 } });
    return send(res, 200, { data: resolve(r, q.status), meta: {} });
  }
  const rows = db[name];
  if (!rows) return send(res, 404, { data: null, error: { status: 404, message: "Not Found" } });

  let list = rows.filter((r) => q.status === "draft" || isPublished(r)).map((r) => resolve(r, q.status));
  list = list.filter((r) => matches(r, q.filters));
  for (const [field, dir] of [...q.sort].reverse()) {
    list.sort((a, b) => {
      const x = a[field] ?? ""; const y = b[field] ?? "";
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return dir === "desc" ? -c : c;
    });
  }
  const total = list.length;
  const pageCount = Math.ceil(total / q.pageSize);
  const data = list.slice((q.page - 1) * q.pageSize, q.page * q.pageSize).map((r) => project(r, q.fields));
  send(res, 200, { data, meta: { pagination: { page: q.page, pageSize: q.pageSize, pageCount, total } } });
});

server.listen(PORT, "127.0.0.1", () => console.log(`mock-strapi ready on http://127.0.0.1:${PORT} set=${setName}`));
