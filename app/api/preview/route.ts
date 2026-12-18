import { timingSafeEqual } from "node:crypto";
import { draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { cmsGet } from "@/lib/content/client";

/**
 * Owner preview: /api/preview?secret=…&type=name&slug=…
 * - constant-time secret check (PREVIEW_SECRET, server-only)
 * - the record must exist as a draft in the CMS (looked up with the
 *   server-only preview token)
 * - the redirect target is built here from type+slug, never taken from the
 *   query string (no open redirect)
 * Responses are private/no-store and noindex (also enforced in middleware).
 */

const TYPES = {
  name: { api: "/divine-names", path: (s: string) => `/asma-allah/${s}` },
  passage: { api: "/quran-passages", path: (s: string) => `/quran/${s}` },
  video: { api: "/videos", path: (s: string) => `/videos/${s}` },
  audio: { api: "/audio-recordings", path: (s: string) => `/audio/${s}` },
  journey: { api: "/journeys", path: (s: string) => `/journeys/${s}` },
  home: { api: "/reading-home", path: () => "/" },
} as const;
type PreviewType = keyof typeof TYPES;

const HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

function secretOk(given: string | null): boolean {
  const secret = process.env.PREVIEW_SECRET || "";
  if (!secret || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

function deny(status: number) {
  return new NextResponse(status === 401 ? "غير مصرّح" : "غير موجود", { status, headers: HEADERS });
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (!secretOk(q.get("secret"))) return deny(401);
  const type = q.get("type") as PreviewType | null;
  if (!type || !(type in TYPES)) return deny(404);
  const slug = q.get("slug") ?? "";
  const def = TYPES[type];
  if (type !== "home" && !/^[A-Za-z0-9_-]{1,200}$/.test(slug)) return deny(404);

  try {
    const json = (await cmsGet({
      path: def.api,
      params: type === "home" ? { "fields[0]": "documentId" } : { "filters[slug][$eq]": slug, "fields[0]": "slug", "pagination[pageSize]": "1" },
      preview: true,
    })) as { data?: unknown };
    const found = Array.isArray(json?.data) ? json.data.length > 0 : Boolean(json?.data);
    if (!found) return deny(404);
  } catch {
    return new NextResponse("تعذّر الوصول إلى نظام المحتوى", { status: 503, headers: HEADERS });
  }

  (await draftMode()).enable();
  const res = NextResponse.redirect(new URL(def.path(slug), req.nextUrl.origin), 307);
  for (const [k, v] of Object.entries(HEADERS)) res.headers.set(k, v);
  return res;
}
