import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo/site";

/** One place that builds canonical/OG/robots for the reading routes. */
export function pageMeta(input: {
  path: string; title: string; description?: string | null; image?: string | null; noindex?: boolean; type?: "website" | "article" | "video.other" | "music.song";
}): Metadata {
  const url = `${getSiteUrl()}${input.path}`;
  const description = input.description ? clampText(input.description) : undefined;
  return {
    title: input.title,
    description,
    alternates: { canonical: url },
    robots: input.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: input.type === "article" ? "article" : "website",
      url, title: input.title, description,
      images: [input.image ? { url: input.image } : { ...DEFAULT_OG_IMAGE }],
    },
  };
}

export function clampText(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export function pageParam(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
}
