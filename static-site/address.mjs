/** Which stored file answers an address. Shared by the snapshot and the Worker. */
export function fileFor(pathname, params) {
  const base = pathname === "/" ? "/index" : pathname.replace(/\/$/, "");
  const q = ["category", "page"].filter((k) => params.get(k)).map((k) => `${k}=${params.get(k)}`).join("&");
  if (!q || !/^\/(blog$|category\/|audio$|videos$|quran$)/.test(base)) return base;
  return `${base}__${[...new TextEncoder().encode(q)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
