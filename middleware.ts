import { NextRequest, NextResponse } from "next/server";

/**
 * Draft Mode (owner preview) responses must never be cached by a CDN or
 * indexed. Next sets the __prerender_bypass cookie while preview is on.
 */
export function middleware(req: NextRequest) {
  if (!req.cookies.has("__prerender_bypass")) return NextResponse.next();
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
