import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/lib/api";
import { getSectionPresenceStrict as getSectionPresence, listNames, listPublicSlugs, TAGS } from "@/lib/content/queries";
import { nameListed, namesScope } from "@/lib/content/policy";
import { getSiteUrl } from "@/lib/seo/site";

const SITE_URL = getSiteUrl();
const RESERVED_ARTICLE_SLUGS = new Set(["article", "preview", "test", "undefined", "null"]);

// ISR: if any CMS call throws, Next keeps serving the last good sitemap
// instead of replacing it with an empty or partial one.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hub = process.env.QURAN_HUB === "on";
  const [slugs, names, presence, passages, videos, audio, journeys] = await Promise.all([
    getAllSlugs({ strict: true }),
    listNames(),
    getSectionPresence(),
    listPublicSlugs("/quran-passages", TAGS.passages),
    listPublicSlugs("/videos", TAGS.videos),
    listPublicSlugs("/audio-recordings", TAGS.audio),
    listPublicSlugs("/journeys", TAGS.journeys),
  ]);
  const scope = namesScope();
  const listedNames = names.filter((n) => nameListed(n, scope));

  const latestArticle = latest(Object.values(slugs.articleDates));
  const latestName = latest(listedNames.map((n) => n.updatedAt));
  const hubs: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: latest([latestArticle, latestName]) },
    { url: `${SITE_URL}/blog`, lastModified: latestArticle },
    ...(listedNames.length ? [{ url: `${SITE_URL}/asma-allah`, lastModified: latestName }] : []),
    ...(hub && passages.length ? [{ url: `${SITE_URL}/quran`, lastModified: latest(passages.map((p) => p.updatedAt)) }] : []),
    ...(videos.length || audio.length ? [{ url: `${SITE_URL}/media`, lastModified: latest([...videos, ...audio].map((m) => m.updatedAt)) }] : []),
    ...(videos.length ? [{ url: `${SITE_URL}/videos`, lastModified: latest(videos.map((m) => m.updatedAt)) }] : []),
    ...(audio.length ? [{ url: `${SITE_URL}/audio`, lastModified: latest(audio.map((m) => m.updatedAt)) }] : []),
    ...(journeys.length ? [{ url: `${SITE_URL}/journeys`, lastModified: latest(journeys.map((j) => j.updatedAt)) }] : []),
    ...(presence.sources ? [{ url: `${SITE_URL}/sources` }] : []),
    ...["sibaq", "sibaq-al-firdaws", "saghir-scientist", "sabab"].map((slug) => ({ url: `${SITE_URL}/apps/${slug}`, lastModified: latestArticle })),
  ];

  const entries = (prefix: string, list: { slug: string; updatedAt: string | null }[]) =>
    list.map((e) => ({ url: `${SITE_URL}${prefix}/${e.slug}`, lastModified: e.updatedAt ?? undefined }));

  return [
    ...hubs,
    ...slugs.pages.filter((s) => s !== "home").map((s) => ({ url: `${SITE_URL}/${s}`, lastModified: slugs.pageDates[s] })),
    // Preserved legacy URLs stay listed (no mass removal); Name slugs under
    // /article redirect to /asma-allah and are excluded here.
    ...slugs.articles
      .filter((s) => !/^name-\d+-/.test(s) && !RESERVED_ARTICLE_SLUGS.has(s))
      .map((s) => ({ url: `${SITE_URL}/article/${s}`, lastModified: slugs.articleDates[s] })),
    ...slugs.categories.map((s) => ({ url: `${SITE_URL}/category/${s}`, lastModified: slugs.categoryDates[s] })),
    ...entries("/asma-allah", listedNames),
    ...entries("/quran", passages),
    ...entries("/videos", videos),
    ...entries("/audio", audio),
    ...entries("/journeys", journeys),
  ];
}

// A type that does not exist yet in the CMS answers 404 → empty list (not an outage).
function latest(dates: (string | null | undefined)[]): string | undefined {
  return dates.reduce<string | undefined>((max, d) => (d && (!max || d > max) ? d : max), undefined);
}
