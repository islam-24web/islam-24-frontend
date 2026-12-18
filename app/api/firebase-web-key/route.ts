import { NextResponse } from "next/server";

// The Firebase web key is public by design, but it is kept out of the repo
// (secret scanners flag it). It is set as FIREBASE_WEB_API_KEY on the host and
// protected by website restrictions in Google Cloud.
export const dynamic = "force-dynamic";

export function GET() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY ?? "";
  return NextResponse.json(
    { apiKey },
    { headers: { "Cache-Control": "public, max-age=300" } }
  );
}
