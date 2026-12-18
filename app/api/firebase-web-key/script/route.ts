// Classic-script variant of /api/firebase-web-key. A plain <script src> runs
// synchronously before the page's module script, so code that waits for
// DOMContentLoaded keeps working (an async fetch would finish too late).
export const dynamic = "force-dynamic";

export function GET() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY ?? "";
  return new Response(`window.__FIREBASE_WEB_KEY__=${JSON.stringify(apiKey)};`, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
