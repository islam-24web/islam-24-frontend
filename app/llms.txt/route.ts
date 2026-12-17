// Built from owner-approved CMS data only (see lib/seo/llms.ts).
// ISR: a CMS failure throws, so the last good file keeps being served.
import { buildLlms } from "@/lib/seo/llms";

export const revalidate = 3600;

export async function GET(): Promise<Response> {
  const body = await buildLlms(false);
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
