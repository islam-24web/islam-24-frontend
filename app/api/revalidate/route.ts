import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { TAGS } from "@/lib/content/queries";

/**
 * Strapi webhook → on-demand revalidation (publish, unpublish/withdraw,
 * update, delete). Header: x-revalidation-secret. Relinking a record changes
 * the pages that link to it, so reading types also refresh the Name pages,
 * the home page, the sitemap and llms.txt.
 */

const SECRET = process.env.REVALIDATION_SECRET || "";

const MODEL_TAGS: Record<string, string[]> = {
  article: ["articles", TAGS.articles],
  category: ["categories"],
  page: ["pages"],
  navigation: ["navigation"],
  footer: ["footer"],
  homepage: ["homepage"],
  "divine-name": ["divine-names"],
  "quran-passage": [TAGS.passages, TAGS.names],
  "reference-source": [TAGS.sources, TAGS.passages, TAGS.names],
  video: [TAGS.videos, TAGS.names, TAGS.passages],
  "audio-recording": [TAGS.audio, TAGS.names, TAGS.passages],
  journey: [TAGS.journeys, TAGS.home],
  "reading-home": [TAGS.home],
  "quran-surah": [TAGS.surahs],
  "media-series": [TAGS.videos, TAGS.audio],
};

const READING_MODELS = new Set(["divine-name", "quran-passage", "reference-source", "video", "audio-recording", "journey", "reading-home", "quran-surah", "media-series", "article"]);

function secretOk(given: string | null): boolean {
  if (!SECRET || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!secretOk(request.headers.get("x-revalidation-secret"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let model = "";
  let slug: string | undefined;
  try {
    const body = (await request.json()) as { model?: unknown; entry?: { slug?: unknown } };
    model = typeof body.model === "string" ? body.model : "";
    slug = typeof body.entry?.slug === "string" && /^[A-Za-z0-9_-]{1,200}$/.test(body.entry.slug) ? body.entry.slug : undefined;
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const tags = MODEL_TAGS[model] ?? [...new Set(Object.values(MODEL_TAGS).flat())];
  for (const tag of tags) revalidateTag(tag);
  if (READING_MODELS.has(model) || !MODEL_TAGS[model]) {
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    revalidatePath("/llms-full.txt");
  }
  if (model === "divine-name") {
    revalidatePath("/asma-allah");
    if (slug) revalidatePath(`/asma-allah/${slug}`);
  }
  if (model === "navigation" || model === "footer" || model === "homepage" || model === "category") revalidatePath("/");
  return NextResponse.json({ revalidated: true, model: MODEL_TAGS[model] ? model : "all" });
}
