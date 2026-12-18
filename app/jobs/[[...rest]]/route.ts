// The jobs section (Verified Remote) was removed permanently.
// 410 tells search engines to drop these URLs from their index.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("Gone", {
    status: 410,
    headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
  });
}
