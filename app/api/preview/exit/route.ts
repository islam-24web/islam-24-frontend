import { draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/** Leaves preview. Only same-site relative paths are accepted as the return target. */
export async function GET(req: NextRequest) {
  (await draftMode()).disable();
  const back = req.nextUrl.searchParams.get("to") ?? "/";
  const path = /^\/(?!\/)[A-Za-z0-9/_\-.%]*$/.test(back) ? back : "/";
  const res = NextResponse.redirect(new URL(path, req.nextUrl.origin), 307);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
