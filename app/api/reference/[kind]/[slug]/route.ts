/**
 * Public JSON projection used by the reader's margin panel and saved items.
 * Same publication policy as the pages; unknown kinds and missing items 404,
 * CMS outages 503. Cached like the pages (ISR) — never serves drafts.
 */
import { NextResponse } from "next/server";
import { CmsUnavailableError } from "@/lib/content/client";
import { getArticleProjection } from "@/lib/content/articles";
import { getAudio, getJourney, getName, getPassage, getVideo, listSources, listSurahMeta } from "@/lib/content/queries";
import { blocksToPlainText } from "@/lib/content/blocks";
import { linkHref, passageCitation, RELATION_LABEL, targetTitle } from "@/lib/reader/links";

export const revalidate = 300;

const KINDS = new Set(["name", "passage", "article", "audio", "video", "source", "journey"]);
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/i;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": status === 200 ? "public, s-maxage=300, stale-while-revalidate=86400" : "no-store", "X-Robots-Tag": "noindex" },
  });
}

export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await ctx.params;
  if (!KINDS.has(kind) || !SLUG_RE.test(slug)) return json({ error: "not_found" }, 404);
  try {
    switch (kind) {
      case "passage": {
        const p = await getPassage(slug);
        if (!p) break;
        const surahs = await listSurahMeta();
        return json({
          kind, slug, href: `/quran/${p.slug}`,
          title: p.heading ?? passageCitation(p, surahs.get(p.surah)?.name),
          citation: passageCitation(p, surahs.get(p.surah)?.name),
          arabicText: p.arabicText,
          edition: p.textEdition ? { slug: p.textEdition.slug, title: p.textEdition.title, edition: p.textEdition.edition, href: `/sources#${p.textEdition.slug}` } : null,
          note: blocksToPlainText(p.editorialNote) || null,
          related: p.links.map((l) => ({
            kind: l.target.kind, slug: l.target.ref.slug, href: linkHref(l), title: l.label ?? targetTitle(l.target),
            relation: RELATION_LABEL[l.relationType], startSeconds: l.startSeconds,
          })),
          sources: p.sources.map((s) => ({ slug: s.slug, title: s.title, href: `/sources#${s.slug}` })),
        });
      }
      case "source": {
        const s = (await listSources()).find((x) => x.slug === slug);
        if (!s) break;
        return json({ kind, slug, href: `/sources#${s.slug}`, title: s.title, author: s.author, edition: s.edition, publisher: s.publisher, year: s.year, url: s.url });
      }
      case "audio": {
        const a = await getAudio(slug);
        if (!a) break;
        return json({ kind, slug, href: `/audio/${a.slug}`, title: a.title, src: a.file?.url ?? null, durationSeconds: a.durationSeconds, chapters: a.chapters });
      }
      case "video": {
        const v = await getVideo(slug);
        if (!v) break;
        return json({ kind, slug, href: `/videos/${v.slug}`, title: v.title, youtubeId: v.youtubeId, chapters: v.chapters, summary: v.summary });
      }
      case "name": {
        const n = await getName(slug);
        if (!n || !n.approved) break;
        return json({ kind, slug, href: `/asma-allah/${n.slug}`, title: n.arabic, summary: n.quickAnswer });
      }
      case "article": {
        const a = await getArticleProjection(slug);
        if (!a || !a.approved) break;
        return json({ kind, slug, href: `/article/${a.slug}`, title: a.title, summary: a.excerpt });
      }
      case "journey": {
        const j = await getJourney(slug);
        if (!j) break;
        return json({ kind, slug, href: `/journeys/${j.slug}`, title: j.title, summary: j.intro });
      }
    }
    return json({ error: "not_found" }, 404);
  } catch (err) {
    if (err instanceof CmsUnavailableError) return json({ error: "unavailable" }, 503);
    throw err;
  }
}
